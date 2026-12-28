import { randomBytes, randomUUID } from "node:crypto";
import path from "node:path";
import type Stripe from "stripe";
import {
  CARE_PROGRAM_ID,
  formatCalendarQuarter,
  type CareSituationType,
} from "@/lib/care";
import { PRIVACY_POLICY_VERSION } from "@/lib/consent";
import {
  appendJsonArrayEntry,
  buildMultipartEmailMime,
  buildPlainTextMime,
  createInitialNotificationState,
  formatAddressHeader,
  getGmailNotifyConfig,
  isSafeMimeHeaderEmail,
  sendViaGmailApi,
  triggerNotificationDrain,
  type ContactEntry,
  type GmailNotifyConfig,
} from "@/lib/notify";

const DEFAULT_CARE_EMAIL = "care@clarvia.org";
const CARE_SEND_TIMEOUT_MS = 8_000;
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";
const CARE_SIGNATURE =
  "Clarvia Care\r\nWe have your back. For as long as it takes.";
const URL_LINKIFY_RE = /(https:\/\/[^\s<>()"'\[\]]+)/g;
const BODY_LINK_STYLE =
  "color:#1155cc;overflow-wrap:anywhere;word-break:break-word";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isTrustedClarviaUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "clarvia.org" &&
      !parsed.username &&
      !parsed.password &&
      !parsed.port
    );
  } catch {
    return false;
  }
}

function renderInlineHtml(
  rawLine: string,
  allowedPortalUrl: string | null,
): string {
  let out = "";
  let pos = 0;
  for (const match of rawLine.matchAll(URL_LINKIFY_RE)) {
    const start = match.index ?? 0;
    if (start > pos) {
      out += escapeHtml(rawLine.slice(pos, start));
    }
    const rawToken = match[0];
    let url = rawToken;
    let trailing = "";

    // Match the exact configured Stripe billing portal URL verbatim before
    // stripping trailing punctuation so body and footer hrefs stay identical.
    if (allowedPortalUrl && rawToken === allowedPortalUrl) {
      const safeUrl = escapeHtml(url);
      out += `<a href="${safeUrl}" style="${BODY_LINK_STYLE}">${safeUrl}</a>`;
      pos = start + rawToken.length;
      continue;
    }

    while (url.length > 0 && ".,;:!?)".includes(url[url.length - 1])) {
      trailing = url[url.length - 1] + trailing;
      url = url.slice(0, -1);
      if (allowedPortalUrl && url === allowedPortalUrl) {
        break;
      }
    }

    const isAllowed =
      (allowedPortalUrl !== null && url === allowedPortalUrl) ||
      isTrustedClarviaUrl(url);

    if (isAllowed) {
      const safeUrl = escapeHtml(url);
      out += `<a href="${safeUrl}" style="${BODY_LINK_STYLE}">${safeUrl}</a>${escapeHtml(trailing)}`;
    } else {
      out += escapeHtml(rawToken);
    }
    pos = start + rawToken.length;
  }
  if (pos < rawLine.length) {
    out += escapeHtml(rawLine.slice(pos));
  }
  return out;
}

function buildCareEmailFooterText(env?: NodeJS.ProcessEnv): string {
  const portalUrl = getCarePortalLoginUrl(env);
  return [
    "---",
    "Clarvia Care | Clarvia ASBL",
    "46, Rue de la Lavande, L-1923 Luxembourg",
    "R.C.S. Luxembourg F15680",
    "",
    "Best-effort administrative research and factual drafting only (not legal, tax, financial, or medical advice). Please verify all details and drafts before sending.",
    "",
    "Please do not send medical records, diagnoses, passwords, or payment details. We reply to the sender only (never Reply All); feel free to forward to family. This email and any attachments are confidential and intended solely for the recipient.",
    "",
    "Terms: https://clarvia.org/en/care/terms",
    "Privacy: https://clarvia.org/en/privacy",
    ...(portalUrl ? [`Billing / cancel: ${portalUrl}`] : []),
    "EU withdrawal: https://clarvia.org/en/care/withdraw",
  ].join("\r\n");
}

function buildCareEmailFooterHtml(env?: NodeJS.ProcessEnv): string {
  const portalUrl = getCarePortalLoginUrl(env);
  const links = [
    '<a href="https://clarvia.org/en/care/terms" style="color:#666666">Terms</a>',
    '<a href="https://clarvia.org/en/privacy" style="color:#666666">Privacy</a>',
    ...(portalUrl
      ? [
          `<a href="${escapeHtml(portalUrl)}" style="color:#666666">Billing / cancel</a>`,
        ]
      : []),
    '<a href="https://clarvia.org/en/care/withdraw" style="color:#666666">EU withdrawal</a>',
  ].join(" &middot; ");

  return (
    '<div dir="ltr" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;' +
    'line-height:1.5;color:#666666;border-top:1px solid #dddddd;padding-top:10px;' +
    'margin-top:20px;max-width:560px">' +
    '<p style="margin:0 0 8px 0;color:#444444">' +
    "<b>Clarvia Care</b> &middot; Clarvia ASBL<br>" +
    "46, Rue de la Lavande, L-1923 Luxembourg<br>" +
    "R.C.S. Luxembourg F15680" +
    "</p>" +
    '<p style="margin:0 0 8px 0">Best-effort administrative research and factual ' +
    "drafting only (not legal, tax, financial, or medical advice). " +
    "Please verify all details and drafts before sending.</p>" +
    '<p style="margin:0 0 8px 0">Please do not send medical records, diagnoses, ' +
    "passwords, or payment details. We reply to the sender only (never Reply All); " +
    "feel free to forward to family. This email and any attachments are confidential " +
    "and intended solely for the recipient.</p>" +
    `<p style="margin:0">${links}</p>` +
    "</div>"
  );
}

function renderCareBodyHtml(
  bodyLines: readonly string[],
  env?: NodeJS.ProcessEnv,
): string {
  const allowedPortalUrl = getCarePortalLoginUrl(env);
  const normalized = bodyLines
    .join("\n")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
  const blocks = normalized.split(/\n{2,}/);
  const htmlBlocks = blocks.map((block) => {
    const lines = block.split("\n").map((line) => line.trimEnd());
    if (lines.every((line) => line.startsWith("- "))) {
      const items = lines
        .map(
          (line) =>
            `<li style="margin:0 0 6px 0">${renderInlineHtml(line.slice(2), allowedPortalUrl)}</li>`,
        )
        .join("");
      return `<ul style="margin:0 0 14px 0;padding-left:20px">${items}</ul>`;
    }
    const inner = lines
      .map((line) => renderInlineHtml(line, allowedPortalUrl))
      .join("<br>");
    return `<p style="margin:0 0 14px 0">${inner}</p>`;
  });

  return (
    '<div dir="ltr" style="font-family:Arial,Helvetica,sans-serif;font-size:14px;' +
    'line-height:1.55;color:#222222;max-width:560px">' +
    htmlBlocks.join("") +
    "</div>" +
    buildCareEmailFooterHtml(env)
  );
}

function buildCareCustomerMime(params: {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  messageId: string;
  bodyLines: readonly string[];
  env?: NodeJS.ProcessEnv;
}): string {
  const textBody = [
    ...params.bodyLines,
    "",
    buildCareEmailFooterText(params.env),
  ].join("\r\n");
  const htmlBody = renderCareBodyHtml(params.bodyLines, params.env);
  return buildMultipartEmailMime({
    from: params.from,
    to: params.to,
    replyTo: params.replyTo,
    subject: params.subject,
    messageId: params.messageId,
    textBody,
    htmlBody,
  });
}

function stripControlChars(value: string): string {
  return value.replace(/[\r\n\0-\x1f\x7f]+/g, " ").trim();
}

function normalizeCrlf(value: string): string {
  return value.replace(/\r?\n/g, "\r\n");
}

function normalizePrivateKey(raw: string): string {
  return raw.includes("\\n") ? raw.replace(/\\n/g, "\n") : raw;
}

export function generateCareCaseRef(now = new Date()): string {
  const year = now.getUTCFullYear();
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `CC-${year}-${suffix}`;
}

function parseCareSaJsonB64(
  encoded: string | undefined,
): { clientEmail: string; privateKey: string; tokenUri: string } | null {
  const raw = encoded?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64").toString("utf-8")) as {
      client_email?: unknown;
      private_key?: unknown;
      token_uri?: unknown;
    };
    return {
      clientEmail:
        typeof parsed.client_email === "string"
          ? parsed.client_email.trim()
          : "",
      privateKey:
        typeof parsed.private_key === "string" ? parsed.private_key.trim() : "",
      tokenUri:
        typeof parsed.token_uri === "string" && parsed.token_uri.trim()
          ? parsed.token_uri.trim()
          : DEFAULT_TOKEN_URI,
    };
  } catch {
    console.error("[care-email] Invalid CARE_GMAIL_SA_JSON_B64 payload");
    return null;
  }
}

/**
 * Resolve Gmail API credentials for the dedicated Clarvia Care mailbox
 * (`care@clarvia.org`), reusing Clarvia's Google Workspace domain-wide
 * delegation credentials unless overridden via CARE_GMAIL_*.
 */
export function getCareGmailConfig(
  env: NodeJS.ProcessEnv = process.env,
): GmailNotifyConfig | null {
  const careSender = (
    env.CARE_GMAIL_SENDER?.trim() || DEFAULT_CARE_EMAIL
  ).toLowerCase();
  if (!isSafeMimeHeaderEmail(careSender)) {
    console.error("[care-email] Invalid CARE_GMAIL_SENDER address");
    return null;
  }

  const fromSa = parseCareSaJsonB64(env.CARE_GMAIL_SA_JSON_B64);
  if (env.CARE_GMAIL_SA_JSON_B64?.trim() && !fromSa) {
    return null;
  }

  const clientEmail =
    env.CARE_GMAIL_CLIENT_EMAIL?.trim() || fromSa?.clientEmail || "";
  const privateKey =
    env.CARE_GMAIL_PRIVATE_KEY?.trim() || fromSa?.privateKey || "";
  const tokenUri =
    env.CARE_GMAIL_TOKEN_URI?.trim() || fromSa?.tokenUri || DEFAULT_TOKEN_URI;

  if (clientEmail && privateKey) {
    return {
      clientEmail,
      privateKey: normalizePrivateKey(privateKey),
      senderEmail: careSender,
      toEmails: [careSender],
      tokenUri,
    };
  }

  const shared = getGmailNotifyConfig(env);
  if (!shared) return null;

  return {
    clientEmail: shared.clientEmail,
    privateKey: shared.privateKey,
    senderEmail: careSender,
    toEmails: [careSender],
    tokenUri: shared.tokenUri,
  };
}

export function getCarePortalLoginUrl(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  const raw = env.STRIPE_CARE_PORTAL_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function requireCareGmailConfig(env?: NodeJS.ProcessEnv): GmailNotifyConfig {
  const config = getCareGmailConfig(env);
  if (!config) {
    throw new Error("Clarvia Care mailbox delivery is not configured.");
  }
  return config;
}

function requireRecipientEmail(raw: string): string {
  const recipient = raw.trim().toLowerCase();
  if (!isSafeMimeHeaderEmail(recipient)) {
    throw new Error("Invalid recipient email for Clarvia Care delivery.");
  }
  return recipient;
}

async function sendCareMessageWithRetry(
  config: GmailNotifyConfig,
  rawMime: string,
  timeoutMs = CARE_SEND_TIMEOUT_MS,
): Promise<{ messageId: string }> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      return await sendViaGmailApi(config, rawMime, timeoutMs);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/**
 * Enqueue a strictly non-sensitive operational heads-up to `contact@clarvia.org`
 * via Clarvia's existing durable notification pipeline (`notify.ts`).
 * Never include user email addresses, names, or free-text case content here.
 */
export async function enqueueCareOpsAlert(params: {
  subject: string;
  lines: readonly string[];
  dataDir?: string;
  env?: NodeJS.ProcessEnv;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  const dataDir = params.dataDir ?? path.join(process.cwd(), ".data");
  const contactFile = path.join(dataDir, "contact.json");

  const entry: ContactEntry = {
    id: randomUUID(),
    name: "Clarvia Care System",
    email: "noreply@clarvia.invalid",
    subject: stripControlChars(params.subject).slice(0, 140),
    message: params.lines.join("\n"),
    locale: "en",
    inquiryType: "care_ops_alert",
    legalBasis: "art_6_1_b_precontractual",
    privacyPolicyVersion: PRIVACY_POLICY_VERSION,
    date: nowIso,
    notification: createInitialNotificationState(true, nowIso),
  };

  await appendJsonArrayEntry(contactFile, entry);
  await triggerNotificationDrain({
    dataDir,
    env: params.env,
  });
}

/**
 * Deliver a Free Evaluation intake directly into `care@clarvia.org` with zero
 * local disk persistence of sensitive case content.
 */
export async function sendCareEvaluationEmail(params: {
  caseRef: string;
  email: string;
  countries: string;
  situationType: CareSituationType;
  situation: string;
  sourceSlug: string;
  currency: string;
  termsVersion: string;
  aiConsentVersion: string;
  submittedAtIso: string;
  env?: NodeJS.ProcessEnv;
}): Promise<{ messageId: string }> {
  const config = requireCareGmailConfig(params.env);
  const cleanCountries = stripControlChars(params.countries).slice(0, 120);
  const cleanSlug = stripControlChars(params.sourceSlug).slice(0, 100);
  const subject = `[Care Eval | ${cleanCountries || "General"} | ${params.caseRef}] Free evaluation request`;
  const safeReplyTo = isSafeMimeHeaderEmail(params.email)
    ? params.email.trim().toLowerCase()
    : undefined;

  const body = [
    "New Clarvia Care free evaluation request from clarvia.org",
    "",
    `Case Ref: ${params.caseRef}`,
    `User Email: ${stripControlChars(params.email)}`,
    `Countries involved: ${cleanCountries || "(not specified)"}`,
    `Situation type: ${params.situationType}`,
    `Currency context: ${params.currency.toUpperCase()}`,
    ...(cleanSlug ? [`Source guide: ${cleanSlug}`] : []),
    `Submitted (UTC): ${params.submittedAtIso}`,
    `Consents: ${params.termsVersion} + ${params.aiConsentVersion} (accepted)`,
    "",
    "--- User's situation ---",
    normalizeCrlf(params.situation),
    "",
    "---",
    "Reply directly to the sender only (never Reply All).",
  ].join("\r\n");

  const rawMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Care Intake", config.senderEmail),
    to: config.senderEmail,
    replyTo: safeReplyTo,
    subject,
    messageId: `<clarvia-care-eval-${params.caseRef.toLowerCase()}-${Date.now()}@clarvia.org>`,
    body,
  });

  return sendCareMessageWithRetry(config, rawMime);
}

/**
 * Send internal withdrawal notice to `care@clarvia.org` FIRST, then deliver
 * the immediate UTC-timestamped durable acknowledgment email to the consumer
 * (EU Directive 2023/2673 Art. 11a). Sending ops first prevents split-brain
 * where a consumer holds a withdrawal receipt while ops has no record.
 */
export async function sendCareWithdrawalEmails(params: {
  withdrawalRef: string;
  email: string;
  customerReference: string;
  reason: string;
  submittedAtIso: string;
  env?: NodeJS.ProcessEnv;
}): Promise<void> {
  const config = requireCareGmailConfig(params.env);
  const recipient = requireRecipientEmail(params.email);
  const safeWithdrawalRefId = stripControlChars(params.withdrawalRef)
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");

  const internalMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Care System", config.senderEmail),
    to: config.senderEmail,
    replyTo: recipient,
    subject: `[Care Withdrawal | ${params.withdrawalRef}] Immediate cancellation requested`,
    messageId: `<clarvia-care-withdraw-ops-${safeWithdrawalRefId}@clarvia.org>`,
    body: [
      "Clarvia Care online withdrawal form submitted on clarvia.org.",
      "",
      `Withdrawal Ref: ${params.withdrawalRef}`,
      `Submitted (UTC): ${params.submittedAtIso}`,
      `User Email: ${recipient}`,
      ...(params.customerReference
        ? [`Provided Reference / Name: ${stripControlChars(params.customerReference)}`]
        : []),
      ...(params.reason
        ? ["", "--- Optional note ---", normalizeCrlf(params.reason)]
        : []),
      "",
      "Action: locate matching Stripe subscription, cancel immediately, and issue applicable refund.",
    ].join("\r\n"),
  });

  await sendCareMessageWithRetry(config, internalMime);

  const userMime = buildCareCustomerMime({
    from: formatAddressHeader("Clarvia Care", config.senderEmail),
    to: recipient,
    replyTo: config.senderEmail,
    subject: `Clarvia Care — Withdrawal request received (${params.withdrawalRef})`,
    messageId: `<clarvia-care-withdraw-user-${safeWithdrawalRefId}@clarvia.org>`,
    bodyLines: [
      "We have received your request to withdraw from your Clarvia Care contract.",
      "",
      `Withdrawal reference: ${params.withdrawalRef}`,
      `Received at (UTC): ${params.submittedAtIso}`,
      ...(params.customerReference
        ? [`Provided reference: ${stripControlChars(params.customerReference)}`]
        : []),
      "",
      "Our team will process your cancellation promptly and confirm any applicable refund by email. No further subscription renewals will be charged.",
      "",
      "If you also want any case emails deleted immediately rather than during our standard next-quarter cleanup, simply reply to this email and let us know.",
      "",
      CARE_SIGNATURE,
    ],
    env: params.env,
  });

  await sendCareMessageWithRetry({ ...config, toEmails: [recipient] }, userMime);
}

async function sendCareWelcomeEmails(params: {
  subscriberEmail: string;
  subscriberName: string | null;
  currency: string;
  amountMajor: string;
  subscriptionId: string;
  sessionId: string;
  env?: NodeJS.ProcessEnv;
  dataDir?: string;
}): Promise<void> {
  const config = requireCareGmailConfig(params.env);
  const recipient = requireRecipientEmail(params.subscriberEmail);
  const portalUrl = getCarePortalLoginUrl(params.env);
  const greeting = params.subscriberName
    ? `Hello ${stripControlChars(params.subscriberName)},`
    : "Hello,";

  const manageLines = portalUrl
    ? [
        "Manage billing or cancel anytime online (no phone calls or emails required):",
        portalUrl,
      ]
    : [
        "You can cancel anytime online or request withdrawal at:",
        "https://clarvia.org/en/care/withdraw",
      ];

  const userMime = buildCareCustomerMime({
    from: formatAddressHeader("Clarvia Care", config.senderEmail),
    to: recipient,
    replyTo: config.senderEmail,
    subject: "Welcome to Clarvia Care — reply here whenever you're ready",
    messageId: `<clarvia-care-welcome-${stripControlChars(params.sessionId).replace(/[^a-zA-Z0-9._-]/g, "")}@clarvia.org>`,
    bodyLines: [
      greeting,
      "",
      "Thank you for trusting Clarvia Care. Your monthly subscription is active, and we are ready to help with your administrative research and factual drafting.",
      "",
      "How to get started right now:",
      "1. Hit Reply to this email and tell us what administrative paperwork is on your plate (or forward any confusing letters, routine forms, or agency emails you need help unpacking).",
      "2. Include the countries and institutions involved so we can verify the exact requirements, deadlines, and filing destinations.",
      "",
      "A few helpful reminders:",
      "",
      "- One subscription covers one person's affairs. For your privacy, we reply strictly to you (never Reply All) — you are welcome to forward our emails and drafts to any family members you wish.",
      "- We work through your situation in order of urgency and importance, agreeing priorities with you when several items need attention.",
      "- We aim to respond within 2 business days (and within 5 business days during busy periods or for more complex items).",
      "- Please do not send medical records, clinical diagnoses, passwords, PINs, or payment card numbers.",
      "- Clarvia Care provides best-effort administrative research and factual drafting only (not legal, tax, financial, or medical advice); you remain responsible for verifying requirements and deciding whether to sign or send any draft.",
      "",
      ...manageLines,
      "",
      "Service terms: https://clarvia.org/en/care/terms",
      "",
      CARE_SIGNATURE,
    ],
    env: params.env,
  });

  await sendCareMessageWithRetry({ ...config, toEmails: [recipient] }, userMime);

  const internalMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Care System", config.senderEmail),
    to: config.senderEmail,
    replyTo: recipient,
    subject: `[Care Active | ${params.currency.toUpperCase()} ${params.amountMajor}] New paid subscriber`,
    messageId: `<clarvia-care-newsub-${stripControlChars(params.subscriptionId || params.sessionId).replace(/[^a-zA-Z0-9._-]/g, "")}@clarvia.org>`,
    body: [
      "New paid Clarvia Care subscription confirmed (payment verified).",
      "",
      `Subscriber Email: ${recipient}`,
      ...(params.subscriberName
        ? [`Subscriber Name: ${stripControlChars(params.subscriberName)}`]
        : []),
      `Plan: ${params.currency.toUpperCase()} ${params.amountMajor}/month`,
      `Stripe Subscription ID: ${params.subscriptionId || "(pending)"}`,
      `Stripe Session ID: ${params.sessionId}`,
      "",
      "Welcome email has been sent from care@clarvia.org.",
    ].join("\r\n"),
  });

  await sendCareMessageWithRetry(config, internalMime);

  await enqueueCareOpsAlert({
    subject: `New Subscriber (${params.currency.toUpperCase()} ${params.amountMajor}/mo)`,
    lines: [
      "A new paid Clarvia Care subscription is active.",
      `Plan: ${params.currency.toUpperCase()} ${params.amountMajor}/month`,
      `Stripe Subscription ID: ${params.subscriptionId || "(pending)"}`,
      "",
      "Open care@clarvia.org for subscriber correspondence.",
    ],
    dataDir: params.dataDir,
    env: params.env,
  }).catch((err) => {
    console.error(
      "[care-email] Failed to enqueue contact@ payment alert:",
      err instanceof Error ? err.name : "unknown",
    );
  });
}

async function sendCareCancellationScheduledEmails(params: {
  subscriberEmail: string;
  subscriptionId: string;
  periodEndDate: string | null;
  env?: NodeJS.ProcessEnv;
}): Promise<void> {
  const config = requireCareGmailConfig(params.env);
  const recipient = requireRecipientEmail(params.subscriberEmail);
  const periodLine = params.periodEndDate
    ? `Your current paid period continues through ${params.periodEndDate}, and you can keep writing to us until then.`
    : "Your current paid period will continue until its scheduled end date.";

  const userMime = buildCareCustomerMime({
    from: formatAddressHeader("Clarvia Care", config.senderEmail),
    to: recipient,
    replyTo: config.senderEmail,
    subject: "Clarvia Care — Cancellation confirmed",
    messageId: `<clarvia-care-cancel-sched-${stripControlChars(params.subscriptionId).replace(/[^a-zA-Z0-9._-]/g, "")}-${Date.now()}@clarvia.org>`,
    bodyLines: [
      "Hello,",
      "",
      "We are writing to confirm that your Clarvia Care subscription has been scheduled to cancel, and you will not be charged again.",
      "",
      periodLine,
      "",
      "Once your period ends, we will delete your case emails during the following calendar quarter (or sooner if you reply asking us to delete them immediately).",
      "",
      "Remember that Clarvia's free guides and Ask Clarvia remain available whenever you need them.",
      "",
      CARE_SIGNATURE,
    ],
    env: params.env,
  });

  await sendCareMessageWithRetry({ ...config, toEmails: [recipient] }, userMime);

  const opsMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Care System", config.senderEmail),
    to: config.senderEmail,
    subject: `[Care Ending | ${params.subscriptionId}] Cancellation scheduled`,
    messageId: `<clarvia-care-cancel-ops-${stripControlChars(params.subscriptionId).replace(/[^a-zA-Z0-9._-]/g, "")}-${Date.now()}@clarvia.org>`,
    body: [
      "Clarvia Care subscription scheduled to cancel at period end.",
      "",
      `Subscriber Email: ${recipient}`,
      `Stripe Subscription ID: ${params.subscriptionId}`,
      `Period ends: ${params.periodEndDate ?? "(unknown)"}`,
      "Action: set local case index state to SUBSCRIPTION_ENDING.",
    ].join("\r\n"),
  });

  await sendCareMessageWithRetry(config, opsMime);
}

async function sendCareSubscriptionEndedEmails(params: {
  subscriberEmail: string;
  subscriptionId: string;
  closeQuarter: string;
  env?: NodeJS.ProcessEnv;
}): Promise<void> {
  const config = requireCareGmailConfig(params.env);
  const recipient = requireRecipientEmail(params.subscriberEmail);

  const userMime = buildCareCustomerMime({
    from: formatAddressHeader("Clarvia Care", config.senderEmail),
    to: recipient,
    replyTo: config.senderEmail,
    subject: "Clarvia Care — Your subscription has ended",
    messageId: `<clarvia-care-ended-${stripControlChars(params.subscriptionId).replace(/[^a-zA-Z0-9._-]/g, "")}@clarvia.org>`,
    bodyLines: [
      "Hello,",
      "",
      "Your Clarvia Care subscription period has now ended and no further charges will be made.",
      "",
      "Per our privacy policy, we will delete your case emails during the following calendar quarter. If you would like any files deleted sooner, simply reply to let us know.",
      "",
      "If you ever need us again in the future, you can restart anytime at https://clarvia.org/en/care — and our public guides and Ask Clarvia remain free for everyone.",
      "",
      CARE_SIGNATURE,
    ],
    env: params.env,
  });

  await sendCareMessageWithRetry({ ...config, toEmails: [recipient] }, userMime);

  const opsMime = buildPlainTextMime({
    from: formatAddressHeader("Clarvia Care System", config.senderEmail),
    to: config.senderEmail,
    subject: `[Care Closed | ${params.closeQuarter} | ${params.subscriptionId}] Subscription ended`,
    messageId: `<clarvia-care-closed-ops-${stripControlChars(params.subscriptionId).replace(/[^a-zA-Z0-9._-]/g, "")}@clarvia.org>`,
    body: [
      "Clarvia Care subscription has ended.",
      "",
      `Subscriber Email: ${recipient}`,
      `Stripe Subscription ID: ${params.subscriptionId}`,
      `Close Quarter: ${params.closeQuarter}`,
      "Action: set local case index state to CLOSED_SCHEDULED_FOR_DELETION and purge during next calendar quarter.",
    ].join("\r\n"),
  });

  await sendCareMessageWithRetry(config, opsMime);
}

async function resolveStripeCustomerEmail(
  stripe: Stripe,
  customer: string | Stripe.Customer | Stripe.DeletedCustomer,
): Promise<string | null> {
  if (typeof customer !== "string") {
    return "deleted" in customer && customer.deleted
      ? null
      : (customer.email ?? null);
  }
  const fetched = await stripe.customers.retrieve(customer);
  return "deleted" in fetched && fetched.deleted ? null : (fetched.email ?? null);
}

function formatSubscriptionPeriodEnd(
  subscription: Stripe.Subscription,
): string | null {
  const itemEnd = subscription.items?.data?.[0]?.current_period_end;
  const legacyEnd = (subscription as { current_period_end?: number })
    .current_period_end;
  const ts = itemEnd ?? legacyEnd;
  return typeof ts === "number" && Number.isFinite(ts)
    ? new Date(ts * 1000).toISOString().slice(0, 10)
    : null;
}

async function handleCareCheckoutEvent(
  event: Stripe.Event,
  opts?: { env?: NodeJS.ProcessEnv; dataDir?: string },
): Promise<{ handled: boolean; action: string }> {
  const session = event.data.object as Stripe.Checkout.Session;
  if (session.metadata?.program !== CARE_PROGRAM_ID) {
    return { handled: false, action: "not_care_program" };
  }
  if (
    event.type === "checkout.session.completed" &&
    session.payment_status !== "paid"
  ) {
    return { handled: false, action: "awaiting_async_payment" };
  }
  const email = session.customer_details?.email ?? session.customer_email ?? null;
  if (!email) {
    throw new Error("Clarvia Care paid checkout missing subscriber email.");
  }
  const subscriptionId =
    typeof session.subscription === "string"
      ? session.subscription
      : session.subscription?.id ?? "";
  const currency = (session.currency || "eur").toUpperCase();
  const amountMajor =
    typeof session.amount_total === "number"
      ? String(Math.round(session.amount_total / 100))
      : "149";

  await sendCareWelcomeEmails({
    subscriberEmail: email,
    subscriberName: session.customer_details?.name ?? null,
    currency,
    amountMajor,
    subscriptionId,
    sessionId: session.id,
    env: opts?.env,
    dataDir: opts?.dataDir,
  });
  return { handled: true, action: "welcome_sent" };
}

async function handleCareSubscriptionUpdated(
  event: Stripe.Event,
  stripe: Stripe,
  opts?: { env?: NodeJS.ProcessEnv },
): Promise<{ handled: boolean; action: string }> {
  const subscription = event.data.object as Stripe.Subscription;
  if (subscription.metadata?.program !== CARE_PROGRAM_ID) {
    return { handled: false, action: "not_care_program" };
  }
  const prev = (
    event.data.previous_attributes as { cancel_at_period_end?: boolean } | undefined
  )?.cancel_at_period_end;

  if (prev === false && subscription.cancel_at_period_end === true) {
    const email = await resolveStripeCustomerEmail(stripe, subscription.customer);
    if (!email) throw new Error("Clarvia Care cancel missing customer email.");
    await sendCareCancellationScheduledEmails({
      subscriberEmail: email,
      subscriptionId: subscription.id,
      periodEndDate: formatSubscriptionPeriodEnd(subscription),
      env: opts?.env,
    });
    return { handled: true, action: "cancellation_scheduled_sent" };
  }

  if (prev === true && subscription.cancel_at_period_end === false) {
    const config = requireCareGmailConfig(opts?.env);
    const email = await resolveStripeCustomerEmail(stripe, subscription.customer);
    const opsMime = buildPlainTextMime({
      from: formatAddressHeader("Clarvia Care System", config.senderEmail),
      to: config.senderEmail,
      subject: `[Care Resumed | ${subscription.id}] Scheduled cancellation removed`,
      messageId: `<clarvia-care-resumed-${stripControlChars(subscription.id).replace(/[^a-zA-Z0-9._-]/g, "")}-${Date.now()}@clarvia.org>`,
      body: [
        "Subscriber undid scheduled cancellation before period end.",
        "",
        `Subscriber Email: ${email ?? "(unknown)"}`,
        `Stripe Subscription ID: ${subscription.id}`,
        "Action: restore local case index state to ACTIVE_CLARVIA_ACTION or ACTIVE_AWAITING_FAMILY.",
      ].join("\r\n"),
    });
    await sendCareMessageWithRetry(config, opsMime);
    return { handled: true, action: "cancellation_undone_noted" };
  }

  return { handled: false, action: "no_cancellation_transition" };
}

async function handleCareSubscriptionDeleted(
  event: Stripe.Event,
  stripe: Stripe,
  opts?: { env?: NodeJS.ProcessEnv },
): Promise<{ handled: boolean; action: string }> {
  const subscription = event.data.object as Stripe.Subscription;
  if (subscription.metadata?.program !== CARE_PROGRAM_ID) {
    return { handled: false, action: "not_care_program" };
  }
  if (subscription.status === "incomplete_expired") {
    return { handled: false, action: "incomplete_expired_ignored" };
  }
  const email = await resolveStripeCustomerEmail(stripe, subscription.customer);
  if (!email) throw new Error("Clarvia Care deleted subscription missing email.");

  const endedAt =
    typeof subscription.ended_at === "number"
      ? new Date(subscription.ended_at * 1000)
      : new Date();
  await sendCareSubscriptionEndedEmails({
    subscriberEmail: email,
    subscriptionId: subscription.id,
    closeQuarter: formatCalendarQuarter(endedAt),
    env: opts?.env,
  });
  return { handled: true, action: "subscription_ended_sent" };
}

function careStripeFallbackSummary(event: Stripe.Event): {
  isCare: boolean;
  objectId: string;
} {
  const obj = event.data.object as {
    id?: string;
    metadata?: Record<string, string>;
  };
  return {
    isCare: obj?.metadata?.program === CARE_PROGRAM_ID,
    objectId: typeof obj?.id === "string" ? obj.id : "(unknown)",
  };
}

/**
 * Dispatch Clarvia Care transactional emails for verified, non-duplicate Stripe
 * webhook events. On transient Gmail delivery failure, persists a durable
 * non-PII `care_ops_alert` so ops never silently misses a subscriber event.
 */
export async function dispatchCareStripeNotification(
  event: Stripe.Event,
  stripe: Stripe,
  opts?: { env?: NodeJS.ProcessEnv; dataDir?: string },
): Promise<{ handled: boolean; action: string }> {
  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      return await handleCareCheckoutEvent(event, opts);
    }
    if (event.type === "customer.subscription.updated") {
      return await handleCareSubscriptionUpdated(event, stripe, opts);
    }
    if (event.type === "customer.subscription.deleted") {
      return await handleCareSubscriptionDeleted(event, stripe, opts);
    }
    return { handled: false, action: "ignored_event_type" };
  } catch (err) {
    const summary = careStripeFallbackSummary(event);
    const errName = err instanceof Error ? err.name : "unknown";
    console.error(
      `[care-email] Stripe notification failed event=${event.type} id=${event.id} err=${errName}`,
    );
    if (summary.isCare) {
      await enqueueCareOpsAlert({
        subject: `Action Needed — Stripe ${event.type} (${summary.objectId})`,
        lines: [
          "Clarvia Care automated email delivery failed for a verified Stripe event.",
          `Stripe Event Type: ${event.type}`,
          `Stripe Event ID: ${event.id}`,
          `Stripe Object ID: ${summary.objectId}`,
          `Error: ${errName}`,
          "",
          "Check Stripe Dashboard and follow up manually from care@clarvia.org.",
        ],
        dataDir: opts?.dataDir,
        env: opts?.env,
      }).catch(() => undefined);
    }
    return { handled: false, action: "delivery_failed_alert_enqueued" };
  }
}
