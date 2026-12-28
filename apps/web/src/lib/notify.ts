import { createSign, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { type Lang } from "@/lib/i18n";

export type NotificationStatus = "pending" | "sent" | "failed" | "skipped";

export interface NotificationState {
  status: NotificationStatus;
  attempts: number;
  nextAttemptAt: string | null;
  lastAttemptAt: string | null;
  sentAt: string | null;
  providerMessageId: string | null;
  lastError: string | null;
}

export type ContactInquiryType =
  | "general"
  | "nonprofit_services"
  | "care_ops_alert";

export interface ContactEntry {
  id?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  locale: Lang;
  inquiryType?: ContactInquiryType;
  legalBasis: "art_6_1_f_inquiry" | "art_6_1_b_precontractual";
  privacyPolicyVersion: string;
  date: string;
  notification?: NotificationState;
}

export interface FeedbackEntry {
  id?: string;
  hardest: string;
  wishExisted: string;
  email: string;
  locale: Lang;
  legalBasis: "art_6_1_f_inquiry";
  privacyPolicyVersion: string;
  date: string;
  notification?: NotificationState;
}

export interface GmailNotifyConfig {
  clientEmail: string;
  privateKey: string;
  senderEmail: string;
  toEmails: string[];
  tokenUri: string;
}

export interface DrainSummary {
  configured: boolean;
  attempted: number;
  sent: number;
  failed: number;
}

interface NotifyRuntimeState {
  writeChains: Map<string, Promise<void>>;
  cachedToken: {
    cacheKey: string;
    accessToken: string;
    expiresAtMs: number;
  } | null;
  modifyScopeUnavailableUntilMs: Map<string, number>;
  activeDrainByDir: Map<
    string,
    { base: Promise<DrainSummary>; promise: Promise<DrainSummary> }
  >;
  queuedDrainByDir: Map<string, Promise<DrainSummary>>;
  sweeperStarted: boolean;
}

const NOTIFY_STATE_SYMBOL = Symbol.for("clarvia.notify.state");
const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const GMAIL_MODIFY_SCOPE = "https://www.googleapis.com/auth/gmail.modify";
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";
const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me";
const DEFAULT_RECIPIENT = "contact@clarvia.org";
const DEFAULT_TIMEOUT_MS = 8_000;
const DEFAULT_HTTP_WAIT_BUDGET_MS = 2_500;
const MODIFY_SCOPE_COOLDOWN_MS = 60 * 60_000;
const MAX_ATTEMPTS = 10;
const SWEEP_INTERVAL_MS = 5 * 60_000;

/** Strict ASCII RFC 5322 addr-spec check (linear time, rejects specials/spaces/non-ASCII). */
const SAFE_MIME_EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

/**
 * Exponential retry schedule across ~4.7 days so transient Gmail outages or
 * credential rotations recover automatically without losing submissions.
 */
const TRANSIENT_BACKOFF_MS = [
  60_000, // 1m
  5 * 60_000, // 5m
  15 * 60_000, // 15m
  60 * 60_000, // 1h
  4 * 60 * 60_000, // 4h
  12 * 60 * 60_000, // 12h
  24 * 60 * 60_000, // 24h
] as const;

const AUTH_BACKOFF_MS = [
  60 * 60_000, // 1h
  6 * 60 * 60_000, // 6h
  12 * 60 * 60_000, // 12h
  24 * 60 * 60_000, // 24h
] as const;

/**
 * Anchor shared process state on globalThis so Next.js 16 Turbopack server chunks
 * (instrumentation.js vs API route bundles) share the exact same file write queues,
 * single-flight drain maps, and token cache within the Node process.
 */
function getNotifyRuntimeState(): NotifyRuntimeState {
  const g = globalThis as Record<symbol, NotifyRuntimeState | undefined>;
  let state = g[NOTIFY_STATE_SYMBOL];
  if (!state) {
    state = {
      writeChains: new Map<string, Promise<void>>(),
      cachedToken: null,
      modifyScopeUnavailableUntilMs: new Map<string, number>(),
      activeDrainByDir: new Map<
        string,
        { base: Promise<DrainSummary>; promise: Promise<DrainSummary> }
      >(),
      queuedDrainByDir: new Map<string, Promise<DrainSummary>>(),
      sweeperStarted: false,
    };
    g[NOTIFY_STATE_SYMBOL] = state;
  }
  return state;
}

export function resetNotifyInternalStateForTests(): void {
  const state = getNotifyRuntimeState();
  state.writeChains.clear();
  state.cachedToken = null;
  state.modifyScopeUnavailableUntilMs.clear();
  state.activeDrainByDir.clear();
  state.queuedDrainByDir.clear();
  state.sweeperStarted = false;
}

export function createInitialNotificationState(
  shouldNotify: boolean,
  nowIso: string,
): NotificationState {
  if (!shouldNotify) {
    return {
      status: "skipped",
      attempts: 0,
      nextAttemptAt: null,
      lastAttemptAt: null,
      sentAt: null,
      providerMessageId: null,
      lastError: null,
    };
  }
  return {
    status: "pending",
    attempts: 0,
    nextAttemptAt: nowIso,
    lastAttemptAt: null,
    sentAt: null,
    providerMessageId: null,
    lastError: null,
  };
}

export function enqueueFileWrite<T>(
  filePath: string,
  fn: () => Promise<T>,
): Promise<T> {
  const { writeChains } = getNotifyRuntimeState();
  const key = path.resolve(filePath);
  const prev = writeChains.get(key) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  const tail = next.then(
    () => undefined,
    () => undefined,
  );
  writeChains.set(key, tail);
  void tail.finally(() => {
    if (writeChains.get(key) === tail) {
      writeChains.delete(key);
    }
  });
  return next;
}

export async function readJsonArrayFile<T>(filePath: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (err: unknown) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code?: string }).code === "ENOENT"
    ) {
      return [];
    }
    throw err;
  }
}

export async function writeJsonArrayAtomic<T>(
  filePath: string,
  entries: readonly T[],
): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpFile = `${filePath}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  const serialized = JSON.stringify(entries, null, 2);
  try {
    await fs.writeFile(tmpFile, serialized, "utf-8");
    await fs.rename(tmpFile, filePath);
  } catch (err) {
    await fs.unlink(tmpFile).catch(() => undefined);
    throw err;
  }
}

export async function appendJsonArrayEntry<T>(
  filePath: string,
  entry: T,
): Promise<void> {
  await enqueueFileWrite(filePath, async () => {
    const entries = await readJsonArrayFile<T>(filePath);
    entries.push(entry);
    await writeJsonArrayAtomic(filePath, entries);
  });
}

function stripHeaderControlChars(value: string): string {
  return value.replace(/[\r\n\0-\x1f\x7f]+/g, " ").trim();
}

export function isSafeMimeHeaderEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 254) return false;
  if (/[\r\n\0-\x1f\x7f]/.test(trimmed)) return false;
  if (!SAFE_MIME_EMAIL_RE.test(trimmed)) return false;
  const atIdx = trimmed.indexOf("@");
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  if (local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return false;
  }
  if (domain.startsWith("-") || domain.endsWith("-") || domain.includes("..")) {
    return false;
  }
  return true;
}

export function encodeMimeHeaderWord(value: string): string {
  const clean = stripHeaderControlChars(value);
  if (!clean) return "";
  if (/^[\x20-\x7e]+$/.test(clean)) {
    return clean;
  }
  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;
  for (const ch of clean) {
    const chBytes = Buffer.byteLength(ch, "utf-8");
    if (current && currentBytes + chBytes > 42) {
      chunks.push(`=?UTF-8?B?${Buffer.from(current, "utf-8").toString("base64")}?=`);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current) {
    chunks.push(`=?UTF-8?B?${Buffer.from(current, "utf-8").toString("base64")}?=`);
  }
  return chunks.join("\r\n ");
}

export function formatAddressHeader(displayName: string, email: string): string {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = stripHeaderControlChars(displayName)
    .replace(/["\\<>]/g, "")
    .slice(0, 100)
    .trim();
  if (!cleanName) return cleanEmail;
  if (/^[\x20-\x7e]+$/.test(cleanName)) {
    return `"${cleanName}" <${cleanEmail}>`;
  }
  return `${encodeMimeHeaderWord(cleanName)} <${cleanEmail}>`;
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function normalizePrivateKey(raw: string): string {
  return raw.includes("\\n") ? raw.replace(/\\n/g, "\n") : raw;
}

function parseRecipients(raw: string | undefined): string[] {
  const source = raw?.trim() || DEFAULT_RECIPIENT;
  return source
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((addr) => isSafeMimeHeaderEmail(addr));
}

export function getGmailNotifyConfig(
  env: NodeJS.ProcessEnv = process.env,
): GmailNotifyConfig | null {
  let clientEmail = env.NOTIFY_GMAIL_CLIENT_EMAIL?.trim() || "";
  let privateKey = env.NOTIFY_GMAIL_PRIVATE_KEY?.trim() || "";
  const explicitTokenUri = env.NOTIFY_GMAIL_TOKEN_URI?.trim() || "";
  let tokenUri = explicitTokenUri || DEFAULT_TOKEN_URI;

  const saJsonB64 = env.NOTIFY_GMAIL_SA_JSON_B64?.trim();
  if (saJsonB64 && (!clientEmail || !privateKey)) {
    try {
      const decoded = Buffer.from(saJsonB64, "base64").toString("utf-8");
      const parsed = JSON.parse(decoded) as {
        client_email?: unknown;
        private_key?: unknown;
        token_uri?: unknown;
      };
      if (!clientEmail && typeof parsed.client_email === "string") {
        clientEmail = parsed.client_email.trim();
      }
      if (!privateKey && typeof parsed.private_key === "string") {
        privateKey = parsed.private_key.trim();
      }
      if (!explicitTokenUri && typeof parsed.token_uri === "string" && parsed.token_uri.trim()) {
        tokenUri = parsed.token_uri.trim();
      }
    } catch {
      console.error("[notify] Invalid NOTIFY_GMAIL_SA_JSON_B64 payload");
      return null;
    }
  }

  if (!clientEmail || !privateKey) {
    return null;
  }

  const toEmails = parseRecipients(env.NOTIFY_TO_EMAIL);
  if (toEmails.length === 0) {
    console.error("[notify] No valid recipient configured in NOTIFY_TO_EMAIL");
    return null;
  }

  const senderEmail = (env.NOTIFY_GMAIL_SENDER?.trim() || toEmails[0]).toLowerCase();
  if (!isSafeMimeHeaderEmail(senderEmail)) {
    console.error("[notify] Invalid NOTIFY_GMAIL_SENDER address");
    return null;
  }

  return {
    clientEmail,
    privateKey: normalizePrivateKey(privateKey),
    senderEmail,
    toEmails,
    tokenUri,
  };
}

function normalizeBodyText(text: string): string {
  return text.replace(/\r?\n/g, "\r\n");
}

function buildCareOpsAlertEmail(
  entry: ContactEntry,
  config: Pick<GmailNotifyConfig, "senderEmail" | "toEmails">,
): { subject: string; rawMime: string } {
  const cleanSubject = stripHeaderControlChars(entry.subject).slice(0, 140);
  const subject = `[Clarvia Care Alert] ${cleanSubject || "Clarvia Care operational notice"}`;
  const bodyLines = [
    "Operational alert from clarvia.org (no sensitive case content included).",
    "",
    `Submitted (UTC): ${entry.date}`,
    ...(entry.id ? [`Alert ID: ${entry.id}`] : []),
    "",
    normalizeBodyText(entry.message),
  ];
  const rawMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Website", config.senderEmail),
    to: config.toEmails.join(", "),
    subject,
    messageId: `<clarvia-contact-${stripHeaderControlChars(entry.id || String(Date.now())).replace(/[^a-zA-Z0-9._-]/g, "")}@clarvia.org>`,
    body: bodyLines.join("\r\n"),
  });
  return { subject, rawMime };
}

export function buildContactEmail(
  entry: ContactEntry,
  config: Pick<GmailNotifyConfig, "senderEmail" | "toEmails">,
): { subject: string; rawMime: string } {
  if (entry.inquiryType === "care_ops_alert") {
    return buildCareOpsAlertEmail(entry, config);
  }
  const isServices = entry.inquiryType === "nonprofit_services";
  const tag = isServices ? "[Clarvia Services]" : "[Clarvia Contact]";
  const cleanSubject = stripHeaderControlChars(entry.subject).slice(0, 140);
  const cleanName = stripHeaderControlChars(entry.name).slice(0, 80);
  const fallbackTopic = isServices ? "Nonprofit services inquiry" : "Website contact";
  const subject = `${tag} ${cleanSubject || fallbackTopic}${cleanName ? ` - ${cleanName}` : ""}`;
  const hasSafeReplyTo = isSafeMimeHeaderEmail(entry.email);

  const bodyLines = [
    isServices
      ? "New nonprofit services inquiry from clarvia.org"
      : "New contact message from clarvia.org",
    "",
    `From: ${stripHeaderControlChars(entry.name)} <${stripHeaderControlChars(entry.email)}>`,
    `Inquiry type: ${entry.inquiryType ?? "general"}`,
    `Locale: ${entry.locale}`,
    `Submitted (UTC): ${entry.date}`,
    ...(cleanSubject ? [`Subject: ${cleanSubject}`] : []),
    ...(entry.id ? [`Reference ID: ${entry.id}`] : []),
    "",
    "--- Message ---",
    normalizeBodyText(entry.message),
    "",
    "---",
    hasSafeReplyTo
      ? "Reply directly to this email to answer the sender (Reply-To is set to their address)."
      : "Reply-To was omitted because the submitted email address contained non-standard characters; see the From line above.",
  ];

  const rawMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Website", config.senderEmail),
    to: config.toEmails.join(", "),
    replyTo: hasSafeReplyTo ? formatAddressHeader(entry.name, entry.email) : undefined,
    subject,
    messageId: `<clarvia-contact-${stripHeaderControlChars(entry.id || String(Date.now())).replace(/[^a-zA-Z0-9._-]/g, "")}@clarvia.org>`,
    body: bodyLines.join("\r\n"),
  });

  return { subject, rawMime };
}

export function buildFeedbackEmail(
  entry: FeedbackEntry,
  config: Pick<GmailNotifyConfig, "senderEmail" | "toEmails">,
): { subject: string; rawMime: string } {
  const subject = `[Clarvia Feedback] Experience feedback (${entry.locale})`;
  const displayEmail = stripHeaderControlChars(entry.email);
  const hasSafeReplyTo = isSafeMimeHeaderEmail(entry.email);

  const bodyLines = [
    "New experience feedback from clarvia.org",
    "",
    `Email: ${displayEmail || "(not provided)"}`,
    `Locale: ${entry.locale}`,
    `Submitted (UTC): ${entry.date}`,
    ...(entry.id ? [`Reference ID: ${entry.id}`] : []),
    "",
    "--- What was the most difficult part? ---",
    normalizeBodyText(entry.hardest || "(blank)"),
    "",
    "--- What would have helped most? ---",
    normalizeBodyText(entry.wishExisted || "(blank)"),
    "",
    "---",
    hasSafeReplyTo
      ? "Reply directly to this email to answer the sender (Reply-To is set to their address)."
      : displayEmail
        ? "Reply-To was omitted because the submitted email address contained non-standard characters; see the Email line above."
        : "No sender email was provided.",
  ];

  const rawMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Website", config.senderEmail),
    to: config.toEmails.join(", "),
    replyTo: hasSafeReplyTo ? entry.email.trim().toLowerCase() : undefined,
    subject,
    messageId: `<clarvia-feedback-${stripHeaderControlChars(entry.id || String(Date.now())).replace(/[^a-zA-Z0-9._-]/g, "")}@clarvia.org>`,
    body: bodyLines.join("\r\n"),
  });

  return { subject, rawMime };
}

function encodeBase64MimeBody(body: string): string {
  return Buffer.from(body, "utf-8")
    .toString("base64")
    .replace(/.{1,76}/g, "$&\r\n")
    .trimEnd();
}

function sanitizeFoldableHeader(value: string): string {
  // Preserve valid RFC 5322 CRLF+WSP folding (e.g. from encodeMimeHeaderWord)
  // while neutralizing any unfolded CR/LF header injection or control chars.
  return value
    .split(/\r\n(?=[ \t])/)
    .map((segment, index) => {
      const cleaned = segment.replace(/[\r\n\0-\x1f\x7f]+/g, " ");
      return index === 0 ? cleaned.trimStart() : cleaned;
    })
    .join("\r\n")
    .trimEnd();
}

export function buildPlainTextMime(params: {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  messageId: string;
  body: string;
}): string {
  const safeReplyTo = params.replyTo
    ? sanitizeFoldableHeader(params.replyTo)
    : "";
  const headers = [
    `From: ${sanitizeFoldableHeader(params.from)}`,
    `To: ${stripHeaderControlChars(params.to)}`,
    ...(safeReplyTo ? [`Reply-To: ${safeReplyTo}`] : []),
    `Subject: ${encodeMimeHeaderWord(params.subject)}`,
    `Message-ID: ${stripHeaderControlChars(params.messageId)}`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Auto-Submitted: auto-generated",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
  ];
  return `${headers.join("\r\n")}\r\n\r\n${encodeBase64MimeBody(params.body)}\r\n`;
}

export function buildMultipartEmailMime(params: {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  messageId: string;
  textBody: string;
  htmlBody: string;
}): string {
  const boundary = `clarvia-alt-${randomBytes(12).toString("hex")}`;
  const safeReplyTo = params.replyTo
    ? sanitizeFoldableHeader(params.replyTo)
    : "";
  const headers = [
    `From: ${sanitizeFoldableHeader(params.from)}`,
    `To: ${stripHeaderControlChars(params.to)}`,
    ...(safeReplyTo ? [`Reply-To: ${safeReplyTo}`] : []),
    `Subject: ${encodeMimeHeaderWord(params.subject)}`,
    `Message-ID: ${stripHeaderControlChars(params.messageId)}`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Auto-Submitted: auto-generated",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const parts = [
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    encodeBase64MimeBody(params.textBody),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    encodeBase64MimeBody(params.htmlBody),
    `--${boundary}--`,
  ];
  return `${headers.join("\r\n")}\r\n\r\n${parts.join("\r\n")}\r\n`;
}

class GmailHttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function cancelBodyQuietly(res: Response): Promise<void> {
  try {
    await res.body?.cancel();
  } catch {
    /* ignore */
  }
}

function createServiceAccountJwt(
  config: GmailNotifyConfig,
  scopes: readonly string[],
  nowSec: number,
): string {
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = toBase64Url(
    JSON.stringify({
      iss: config.clientEmail,
      sub: config.senderEmail,
      scope: scopes.join(" "),
      aud: config.tokenUri,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );
  const unsigned = `${header}.${claimSet}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = toBase64Url(signer.sign(config.privateKey));
  return `${unsigned}.${signature}`;
}

async function getAccessToken(
  config: GmailNotifyConfig,
  includeModifyScope: boolean,
  timeoutMs: number,
): Promise<string> {
  const state = getNotifyRuntimeState();
  const scopes = includeModifyScope
    ? [GMAIL_SEND_SCOPE, GMAIL_MODIFY_SCOPE]
    : [GMAIL_SEND_SCOPE];
  const cacheKey = `${config.clientEmail}|${config.senderEmail}|${scopes.join(",")}`;
  const nowMs = Date.now();
  if (
    state.cachedToken &&
    state.cachedToken.cacheKey === cacheKey &&
    state.cachedToken.expiresAtMs - 5 * 60_000 > nowMs
  ) {
    return state.cachedToken.accessToken;
  }

  const assertion = createServiceAccountJwt(
    config,
    scopes,
    Math.floor(nowMs / 1000),
  );
  const res = await fetch(config.tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    await cancelBodyQuietly(res);
    throw new GmailHttpError(
      res.status,
      `oauth_${res.status}`,
      `OAuth token exchange failed with HTTP ${res.status}`,
    );
  }

  const data = (await res.json()) as {
    access_token?: unknown;
    expires_in?: unknown;
  };
  if (typeof data.access_token !== "string" || !data.access_token) {
    throw new GmailHttpError(502, "oauth_empty_token", "OAuth response missing access_token");
  }
  const expiresInSec =
    typeof data.expires_in === "number" && Number.isFinite(data.expires_in)
      ? data.expires_in
      : 3600;
  state.cachedToken = {
    cacheKey,
    accessToken: data.access_token,
    expiresAtMs: nowMs + expiresInSec * 1000,
  };
  return data.access_token;
}

async function acquireSendToken(
  config: GmailNotifyConfig,
  isSelfSend: boolean,
  timeoutMs: number,
): Promise<{ accessToken: string; hasModifyScope: boolean }> {
  const state = getNotifyRuntimeState();
  const ownerKey = `${config.clientEmail}|${config.senderEmail}`;
  const nowMs = Date.now();
  const modifyInCooldown =
    (state.modifyScopeUnavailableUntilMs.get(ownerKey) ?? 0) > nowMs;

  if (!isSelfSend || modifyInCooldown) {
    const accessToken = await getAccessToken(config, false, timeoutMs);
    return { accessToken, hasModifyScope: false };
  }

  try {
    const accessToken = await getAccessToken(config, true, timeoutMs);
    return { accessToken, hasModifyScope: true };
  } catch (err) {
    if (
      err instanceof GmailHttpError &&
      (err.status === 400 || err.status === 401 || err.status === 403)
    ) {
      // Cache fallback to gmail.send-only scope so subsequent sends don't re-hit doomed OAuth calls.
      state.modifyScopeUnavailableUntilMs.set(ownerKey, nowMs + MODIFY_SCOPE_COOLDOWN_MS);
      const accessToken = await getAccessToken(config, false, timeoutMs);
      return { accessToken, hasModifyScope: false };
    }
    throw err;
  }
}

export async function sendViaGmailApi(
  config: GmailNotifyConfig,
  rawMime: string,
  timeoutMs: number,
): Promise<{ messageId: string }> {
  const state = getNotifyRuntimeState();
  const isSelfSend = config.toEmails.includes(config.senderEmail);
  const rawEncoded = toBase64Url(rawMime);
  let { accessToken, hasModifyScope } = await acquireSendToken(
    config,
    isSelfSend,
    timeoutMs,
  );

  let sendRes = await fetch(`${GMAIL_API_BASE}/messages/send`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: rawEncoded }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (sendRes.status === 401) {
    await cancelBodyQuietly(sendRes);
    state.cachedToken = null;
    ({ accessToken, hasModifyScope } = await acquireSendToken(
      config,
      isSelfSend,
      timeoutMs,
    ));
    sendRes = await fetch(`${GMAIL_API_BASE}/messages/send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: rawEncoded }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  }

  if (!sendRes.ok) {
    if (sendRes.status === 401) {
      state.cachedToken = null;
    }
    await cancelBodyQuietly(sendRes);
    throw new GmailHttpError(
      sendRes.status,
      `gmail_send_${sendRes.status}`,
      `Gmail send failed with HTTP ${sendRes.status}`,
    );
  }

  const sent = (await sendRes.json()) as { id?: unknown; labelIds?: unknown };
  const messageId = typeof sent.id === "string" ? sent.id : "";

  if (isSelfSend && hasModifyScope && messageId) {
    const labels = Array.isArray(sent.labelIds)
      ? sent.labelIds.filter((l): l is string => typeof l === "string")
      : [];
    if (!labels.includes("INBOX") || !labels.includes("UNREAD")) {
      try {
        const modifyRes = await fetch(
          `${GMAIL_API_BASE}/messages/${encodeURIComponent(messageId)}/modify`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ addLabelIds: ["INBOX", "UNREAD"] }),
            signal: AbortSignal.timeout(Math.min(timeoutMs, 4_000)),
          },
        );
        if (!modifyRes.ok) {
          console.warn(
            `[notify] unread_label_failed status=${modifyRes.status}`,
          );
        }
        await cancelBodyQuietly(modifyRes);
      } catch (modifyErr: unknown) {
        console.warn(
          `[notify] unread_label_failed err=${modifyErr instanceof Error ? modifyErr.name : "unknown"}`,
        );
      }
    }
  }

  return { messageId };
}

function computeNextBackoffMs(attempts: number, isAuthOrClientError: boolean): number {
  const table = isAuthOrClientError ? AUTH_BACKOFF_MS : TRANSIENT_BACKOFF_MS;
  const idx = Math.min(Math.max(attempts - 1, 0), table.length - 1);
  return table[idx];
}

function isDueForAttempt(state: NotificationState | undefined, nowMs: number): boolean {
  if (!state || state.status !== "pending") return false;
  if (!state.nextAttemptAt) return true;
  const dueMs = Date.parse(state.nextAttemptAt);
  return Number.isNaN(dueMs) || dueMs <= nowMs;
}

function shouldShortCircuitPass(err: unknown): boolean {
  if (err instanceof GmailHttpError) {
    // OAuth outage, auth failure, rate limit, or 5xx affects every queued entry.
    return (
      err.code.startsWith("oauth_") ||
      err.status === 401 ||
      err.status === 403 ||
      err.status === 429 ||
      err.status >= 500
    );
  }
  // Network/timeout/crypto-key errors affect all entries in this pass.
  return true;
}

async function drainStoreFile<T extends { id?: string; notification?: NotificationState }>(params: {
  kind: "contact" | "feedback";
  filePath: string;
  config: GmailNotifyConfig;
  buildMime: (entry: T) => string;
  timeoutMs: number;
}): Promise<{ attempted: number; sent: number; failed: number; shortCircuited: boolean }> {
  const entries = await readJsonArrayFile<T>(params.filePath);
  const nowMs = Date.now();
  const dueIndices: number[] = [];
  for (let i = 0; i < entries.length; i += 1) {
    if (isDueForAttempt(entries[i].notification, nowMs)) {
      dueIndices.push(i);
    }
  }

  let attempted = 0;
  let sent = 0;
  let failed = 0;
  let shortCircuited = false;

  for (const idx of dueIndices) {
    const entry = entries[idx];
    const current = entry.notification;
    if (!current || current.status !== "pending") continue;

    attempted += 1;
    const attemptNum = current.attempts + 1;
    const attemptIso = new Date().toISOString();

    try {
      const rawMime = params.buildMime(entry);
      const { messageId } = await sendViaGmailApi(
        params.config,
        rawMime,
        params.timeoutMs,
      );
      const nextState: NotificationState = {
        status: "sent",
        attempts: attemptNum,
        nextAttemptAt: null,
        lastAttemptAt: attemptIso,
        sentAt: attemptIso,
        providerMessageId: messageId || null,
        lastError: null,
      };
      await updateNotificationState<T>(params.filePath, entry.id, idx, nextState);
      sent += 1;
      console.info(
        `[notify] sent kind=${params.kind} id=${entry.id ?? idx} attempt=${attemptNum}`,
      );
    } catch (err: unknown) {
      const isAuthOrClient =
        err instanceof GmailHttpError &&
        err.status >= 400 &&
        err.status < 500 &&
        err.status !== 429;
      const errCode =
        err instanceof GmailHttpError
          ? err.code
          : err instanceof Error
            ? err.name
            : "unknown_error";
      const exhausted = attemptNum >= MAX_ATTEMPTS;
      const nextAttemptAt = exhausted
        ? null
        : new Date(Date.now() + computeNextBackoffMs(attemptNum, isAuthOrClient)).toISOString();
      const nextState: NotificationState = {
        status: exhausted ? "failed" : "pending",
        attempts: attemptNum,
        nextAttemptAt,
        lastAttemptAt: attemptIso,
        sentAt: null,
        providerMessageId: null,
        lastError: errCode.slice(0, 120),
      };
      await updateNotificationState<T>(params.filePath, entry.id, idx, nextState);
      failed += 1;
      console.error(
        `[notify] ${exhausted ? "permanently_failed" : "retry_scheduled"} kind=${params.kind} id=${entry.id ?? idx} attempt=${attemptNum} err=${errCode}`,
      );
      if (shouldShortCircuitPass(err)) {
        shortCircuited = true;
        break;
      }
    }
  }

  return { attempted, sent, failed, shortCircuited };
}

async function updateNotificationState<
  T extends { id?: string; notification?: NotificationState },
>(
  filePath: string,
  entryId: string | undefined,
  fallbackIndex: number,
  nextState: NotificationState,
): Promise<void> {
  await enqueueFileWrite(filePath, async () => {
    const currentEntries = await readJsonArrayFile<T>(filePath);
    const targetIdx = entryId
      ? currentEntries.findIndex((item) => item.id === entryId)
      : fallbackIndex;
    if (targetIdx < 0 || targetIdx >= currentEntries.length) return;
    currentEntries[targetIdx] = {
      ...currentEntries[targetIdx],
      notification: nextState,
    };
    await writeJsonArrayAtomic(filePath, currentEntries);
  });
}

async function runSingleDrainPass(
  resolvedDataDir: string,
  timeoutMs: number,
  env?: NodeJS.ProcessEnv,
): Promise<DrainSummary> {
  const config = getGmailNotifyConfig(env);
  if (!config) {
    return { configured: false, attempted: 0, sent: 0, failed: 0 };
  }

  let attempted = 0;
  let sent = 0;
  let failed = 0;
  let shortCircuited = false;

  try {
    const contactRes = await drainStoreFile<ContactEntry>({
      kind: "contact",
      filePath: path.join(resolvedDataDir, "contact.json"),
      config,
      buildMime: (entry) => buildContactEmail(entry, config).rawMime,
      timeoutMs,
    });
    attempted += contactRes.attempted;
    sent += contactRes.sent;
    failed += contactRes.failed;
    shortCircuited = contactRes.shortCircuited;
  } catch (err: unknown) {
    console.error(
      `[notify] contact_store_error err=${err instanceof Error ? err.name : "unknown"}`,
    );
  }

  if (!shortCircuited) {
    try {
      const feedbackRes = await drainStoreFile<FeedbackEntry>({
        kind: "feedback",
        filePath: path.join(resolvedDataDir, "feedback.json"),
        config,
        buildMime: (entry) => buildFeedbackEmail(entry, config).rawMime,
        timeoutMs,
      });
      attempted += feedbackRes.attempted;
      sent += feedbackRes.sent;
      failed += feedbackRes.failed;
    } catch (err: unknown) {
      console.error(
        `[notify] feedback_store_error err=${err instanceof Error ? err.name : "unknown"}`,
      );
    }
  }

  return { configured: true, attempted, sent, failed };
}

export function drainPendingNotifications(options?: {
  dataDir?: string;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv;
}): Promise<DrainSummary> {
  const state = getNotifyRuntimeState();
  const resolvedDir = path.resolve(
    /*turbopackIgnore: true*/ options?.dataDir ?? path.join(process.cwd(), ".data"),
  );
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const active = state.activeDrainByDir.get(resolvedDir);
  if (active) {
    // Queue at most one follow-up pass so newly persisted entries are never missed,
    // without blocking the earlier caller's active pass promise.
    const existingQueued = state.queuedDrainByDir.get(resolvedDir);
    if (existingQueued) {
      return existingQueued;
    }
    const queued = active.promise
      .catch(() => undefined)
      .then(() => {
        state.queuedDrainByDir.delete(resolvedDir);
        return drainPendingNotifications({
          dataDir: resolvedDir,
          timeoutMs,
          env: options?.env,
        });
      });
    state.queuedDrainByDir.set(resolvedDir, queued);
    return queued;
  }

  const base = runSingleDrainPass(resolvedDir, timeoutMs, options?.env);
  const run = base.finally(() => {
    if (state.activeDrainByDir.get(resolvedDir)?.base === base) {
      state.activeDrainByDir.delete(resolvedDir);
    }
  });
  state.activeDrainByDir.set(resolvedDir, { base, promise: run });
  return run;
}

/**
 * Best-effort bounded wait for HTTP handlers so fast Gmail deliveries complete
 * before returning 200 OK while outages never stall or time out the visitor's request.
 */
export async function triggerNotificationDrain(options?: {
  dataDir?: string;
  waitBudgetMs?: number;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv;
}): Promise<void> {
  const waitBudgetMs = options?.waitBudgetMs ?? DEFAULT_HTTP_WAIT_BUDGET_MS;
  const drainPromise = drainPendingNotifications({
    dataDir: options?.dataDir,
    timeoutMs: options?.timeoutMs,
    env: options?.env,
  }).catch((err: unknown) => {
    console.error(
      `[notify] drain_error err=${err instanceof Error ? err.name : "unknown"}`,
    );
  });

  if (waitBudgetMs <= 0) {
    return;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      drainPromise,
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, waitBudgetMs);
        timer.unref();
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

export function startNotificationSweeper(): void {
  const state = getNotifyRuntimeState();
  if (state.sweeperStarted) return;
  state.sweeperStarted = true;

  const config = getGmailNotifyConfig();
  if (!config) {
    console.info("[notify] Gmail notifications not configured (missing NOTIFY_GMAIL_* env vars)");
    return;
  }

  console.info(
    `[notify] Gmail notifications enabled (sender=${config.senderEmail}, recipients=${config.toEmails.length})`,
  );

  const bootTimer = setTimeout(() => {
    void drainPendingNotifications().catch((err: unknown) => {
      console.error("[notify] Startup drain error:", err instanceof Error ? err.name : "unknown");
    });
  }, 5_000);
  bootTimer.unref();

  const interval = setInterval(() => {
    void drainPendingNotifications().catch((err: unknown) => {
      console.error("[notify] Periodic drain error:", err instanceof Error ? err.name : "unknown");
    });
  }, SWEEP_INTERVAL_MS);
  interval.unref();
}
