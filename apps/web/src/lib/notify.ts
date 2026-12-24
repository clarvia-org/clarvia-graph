import { createSign, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isPlausibleEmail } from "@/lib/email";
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
  | "paid_support_interest"
  | "nonprofit_services";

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

const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const GMAIL_MODIFY_SCOPE = "https://www.googleapis.com/auth/gmail.modify";
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";
const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me";
const DEFAULT_RECIPIENT = "contact@clarvia.org";
const DEFAULT_TIMEOUT_MS = 8_000;
const MAX_ATTEMPTS = 10;
const SWEEP_INTERVAL_MS = 5 * 60_000;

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

const writeChains = new Map<string, Promise<void>>();
let cachedToken: {
  cacheKey: string;
  accessToken: string;
  expiresAtMs: number;
} | null = null;
let drainInFlight: Promise<DrainSummary> | null = null;
let drainNeedsAnotherPass = false;
let sweeperStarted = false;

export function resetNotifyInternalStateForTests(): void {
  cachedToken = null;
  drainInFlight = null;
  drainNeedsAnotherPass = false;
  sweeperStarted = false;
  writeChains.clear();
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
  await fs.writeFile(tmpFile, serialized, "utf-8");
  try {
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

function formatAddressHeader(displayName: string, email: string): string {
  const cleanEmail = stripHeaderControlChars(email).toLowerCase();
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
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function normalizePrivateKey(raw: string): string {
  return raw.includes("\\n") ? raw.replace(/\\n/g, "\n") : raw;
}

function parseRecipients(raw: string | undefined): string[] {
  const source = raw?.trim() || DEFAULT_RECIPIENT;
  return source
    .split(",")
    .map((part) => stripHeaderControlChars(part).toLowerCase())
    .filter((addr) => isPlausibleEmail(addr));
}

export function getGmailNotifyConfig(
  env: NodeJS.ProcessEnv = process.env,
): GmailNotifyConfig | null {
  let clientEmail = env.NOTIFY_GMAIL_CLIENT_EMAIL?.trim() || "";
  let privateKey = env.NOTIFY_GMAIL_PRIVATE_KEY?.trim() || "";
  let tokenUri = env.NOTIFY_GMAIL_TOKEN_URI?.trim() || DEFAULT_TOKEN_URI;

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
      if (typeof parsed.token_uri === "string" && parsed.token_uri.trim()) {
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

  const senderEmail = stripHeaderControlChars(
    env.NOTIFY_GMAIL_SENDER?.trim() || toEmails[0],
  ).toLowerCase();
  if (!isPlausibleEmail(senderEmail)) {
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

export function buildContactEmail(
  entry: ContactEntry,
  config: Pick<GmailNotifyConfig, "senderEmail" | "toEmails">,
): { subject: string; rawMime: string } {
  const isServices = entry.inquiryType === "nonprofit_services";
  const tag = isServices ? "[Clarvia Services]" : "[Clarvia Contact]";
  const cleanSubject = stripHeaderControlChars(entry.subject).slice(0, 140);
  const cleanName = stripHeaderControlChars(entry.name).slice(0, 80);
  const fallbackTopic = isServices ? "Nonprofit services inquiry" : "Website contact";
  const subject = `${tag} ${cleanSubject || fallbackTopic}${cleanName ? ` - ${cleanName}` : ""}`;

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
    entry.message.replace(/\r\n/g, "\n"),
    "",
    "---",
    "Reply directly to this email to answer the sender (Reply-To is set to their address).",
  ];

  const rawMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Website", config.senderEmail),
    to: config.toEmails.join(", "),
    replyTo: isPlausibleEmail(entry.email)
      ? formatAddressHeader(entry.name, entry.email)
      : undefined,
    subject,
    messageId: `<clarvia-contact-${stripHeaderControlChars(entry.id || String(Date.now()))}@clarvia.org>`,
    body: bodyLines.join("\r\n"),
  });

  return { subject, rawMime };
}

export function buildFeedbackEmail(
  entry: FeedbackEntry,
  config: Pick<GmailNotifyConfig, "senderEmail" | "toEmails">,
): { subject: string; rawMime: string } {
  const subject = `[Clarvia Feedback] Experience feedback (${entry.locale})`;
  const cleanEmail = stripHeaderControlChars(entry.email).toLowerCase();

  const bodyLines = [
    "New experience feedback from clarvia.org",
    "",
    `Email: ${cleanEmail || "(not provided)"}`,
    `Locale: ${entry.locale}`,
    `Submitted (UTC): ${entry.date}`,
    ...(entry.id ? [`Reference ID: ${entry.id}`] : []),
    "",
    "--- What was the most difficult part? ---",
    (entry.hardest || "(blank)").replace(/\r\n/g, "\n"),
    "",
    "--- What would have helped most? ---",
    (entry.wishExisted || "(blank)").replace(/\r\n/g, "\n"),
    "",
    "---",
    cleanEmail
      ? "Reply directly to this email to answer the sender (Reply-To is set to their address)."
      : "No sender email was provided.",
  ];

  const rawMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Website", config.senderEmail),
    to: config.toEmails.join(", "),
    replyTo: cleanEmail && isPlausibleEmail(cleanEmail) ? cleanEmail : undefined,
    subject,
    messageId: `<clarvia-feedback-${stripHeaderControlChars(entry.id || String(Date.now()))}@clarvia.org>`,
    body: bodyLines.join("\r\n"),
  });

  return { subject, rawMime };
}

function buildPlainTextMime(params: {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  messageId: string;
  body: string;
}): string {
  const headers = [
    `From: ${params.from}`,
    `To: ${params.to}`,
    ...(params.replyTo ? [`Reply-To: ${params.replyTo}`] : []),
    `Subject: ${encodeMimeHeaderWord(params.subject)}`,
    `Message-ID: ${params.messageId}`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Auto-Submitted: auto-generated",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
  ];
  const base64Body = Buffer.from(params.body, "utf-8")
    .toString("base64")
    .replace(/.{1,76}/g, "$&\r\n")
    .trimEnd();
  return `${headers.join("\r\n")}\r\n\r\n${base64Body}\r\n`;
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
  const scopes = includeModifyScope
    ? [GMAIL_SEND_SCOPE, GMAIL_MODIFY_SCOPE]
    : [GMAIL_SEND_SCOPE];
  const cacheKey = `${config.clientEmail}|${config.senderEmail}|${scopes.join(",")}`;
  const nowMs = Date.now();
  if (
    cachedToken &&
    cachedToken.cacheKey === cacheKey &&
    cachedToken.expiresAtMs - 5 * 60_000 > nowMs
  ) {
    return cachedToken.accessToken;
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
  cachedToken = {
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
): Promise<string> {
  try {
    return await getAccessToken(config, isSelfSend, timeoutMs);
  } catch (err) {
    if (
      isSelfSend &&
      err instanceof GmailHttpError &&
      (err.status === 400 || err.status === 401 || err.status === 403)
    ) {
      // Fallback to gmail.send-only scope if DWD does not include gmail.modify.
      return await getAccessToken(config, false, timeoutMs);
    }
    throw err;
  }
}

async function sendViaGmailApi(
  config: GmailNotifyConfig,
  rawMime: string,
  timeoutMs: number,
): Promise<{ messageId: string }> {
  const isSelfSend = config.toEmails.includes(config.senderEmail);
  const rawEncoded = toBase64Url(rawMime);
  let token = await acquireSendToken(config, isSelfSend, timeoutMs);

  let sendRes = await fetch(`${GMAIL_API_BASE}/messages/send`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: rawEncoded }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (sendRes.status === 401) {
    cachedToken = null;
    token = await acquireSendToken(config, isSelfSend, timeoutMs);
    sendRes = await fetch(`${GMAIL_API_BASE}/messages/send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: rawEncoded }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  }

  if (!sendRes.ok) {
    if (sendRes.status === 401) {
      cachedToken = null;
    }
    throw new GmailHttpError(
      sendRes.status,
      `gmail_send_${sendRes.status}`,
      `Gmail send failed with HTTP ${sendRes.status}`,
    );
  }

  const sent = (await sendRes.json()) as { id?: unknown; labelIds?: unknown };
  const messageId = typeof sent.id === "string" ? sent.id : "";

  if (isSelfSend && messageId) {
    const labels = Array.isArray(sent.labelIds)
      ? sent.labelIds.filter((l): l is string => typeof l === "string")
      : [];
    if (!labels.includes("INBOX") || !labels.includes("UNREAD")) {
      try {
        await fetch(
          `${GMAIL_API_BASE}/messages/${encodeURIComponent(messageId)}/modify`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ addLabelIds: ["INBOX", "UNREAD"] }),
            signal: AbortSignal.timeout(Math.min(timeoutMs, 4_000)),
          },
        );
      } catch {
        // Best-effort unread labeling; message is already delivered.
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

export interface DrainSummary {
  configured: boolean;
  attempted: number;
  sent: number;
  failed: number;
}

async function drainStoreFile<T extends { id?: string; notification?: NotificationState }>(params: {
  kind: "contact" | "feedback";
  filePath: string;
  config: GmailNotifyConfig;
  buildMime: (entry: T) => string;
  timeoutMs: number;
}): Promise<{ attempted: number; sent: number; failed: number }> {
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
    }
  }

  return { attempted, sent, failed };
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

export function drainPendingNotifications(options?: {
  dataDir?: string;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv;
}): Promise<DrainSummary> {
  if (drainInFlight) {
    drainNeedsAnotherPass = true;
    return drainInFlight;
  }

  const run = (async (): Promise<DrainSummary> => {
    const config = getGmailNotifyConfig(options?.env);
    if (!config) {
      return { configured: false, attempted: 0, sent: 0, failed: 0 };
    }

    const dataDir = options?.dataDir ?? path.join(process.cwd(), ".data");
    const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    let totalAttempted = 0;
    let totalSent = 0;
    let totalFailed = 0;
    let passes = 0;

    do {
      drainNeedsAnotherPass = false;
      passes += 1;
      const contactRes = await drainStoreFile<ContactEntry>({
        kind: "contact",
        filePath: path.join(dataDir, "contact.json"),
        config,
        buildMime: (entry) => buildContactEmail(entry, config).rawMime,
        timeoutMs,
      });
      const feedbackRes = await drainStoreFile<FeedbackEntry>({
        kind: "feedback",
        filePath: path.join(dataDir, "feedback.json"),
        config,
        buildMime: (entry) => buildFeedbackEmail(entry, config).rawMime,
        timeoutMs,
      });
      totalAttempted += contactRes.attempted + feedbackRes.attempted;
      totalSent += contactRes.sent + feedbackRes.sent;
      totalFailed += contactRes.failed + feedbackRes.failed;
    } while (drainNeedsAnotherPass && passes < 5);

    return {
      configured: true,
      attempted: totalAttempted,
      sent: totalSent,
      failed: totalFailed,
    };
  })();

  drainInFlight = run;
  void run.finally(() => {
    if (drainInFlight === run) {
      drainInFlight = null;
    }
  });
  return run;
}

export function startNotificationSweeper(): void {
  if (sweeperStarted) return;
  sweeperStarted = true;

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
