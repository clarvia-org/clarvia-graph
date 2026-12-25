import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  CARE_AI_CONSENT_VERSION,
  CARE_MAX_SITUATION_CHARS,
  CARE_MIN_SITUATION_CHARS,
  CARE_SITUATION_VALUES,
  CARE_TERMS_VERSION,
  parseCareCurrency,
  sanitizeCareSlugParam,
} from "@/lib/care";
import {
  checkCareTurnstile,
  extractCareClientIp,
  rateLimitExceededResponse,
} from "@/lib/care-api";
import {
  enqueueCareOpsAlert,
  generateCareCaseRef,
  sendCareEvaluationEmail,
} from "@/lib/care-email";
import { isPlausibleEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { withNoStoreHeaders } from "@/lib/security-headers";

const limiter = rateLimit("care-evaluate", 5, 10 * 60_000);

const evaluateSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter a valid email address.")
    .max(254)
    .refine(
      (val) => isPlausibleEmail(val.toLowerCase()),
      "Please enter a valid email address.",
    ),
  countries: z.string().trim().max(120).optional().default(""),
  situationType: z.enum(CARE_SITUATION_VALUES).default("after_death"),
  situation: z
    .string()
    .trim()
    .min(
      CARE_MIN_SITUATION_CHARS,
      "Please share at least a sentence or two about your situation.",
    )
    .max(
      CARE_MAX_SITUATION_CHARS,
      "Please keep your summary under 10,000 characters.",
    ),
  currency: z.string().trim().max(12).optional().default("eur"),
  sourceSlug: z.string().trim().max(100).optional().default(""),
  termsAccepted: z.literal(true, {
    error: "Please accept the Clarvia Care Terms and Privacy Policy.",
  }),
  aiDraftingApproved: z.literal(true, {
    error:
      "Please confirm approval for third-party AI-assisted research and drafting.",
  }),
  turnstileToken: z.string().max(4096).optional().default(""),
});

export async function POST(req: NextRequest) {
  const { allowed, retryAfterMs } = limiter(extractCareClientIp(req));
  if (!allowed) return rateLimitExceededResponse(retryAfterMs);

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const parsed = evaluateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Please check the required fields.",
      },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const data = parsed.data;
  const botError = await checkCareTurnstile(data.turnstileToken);
  if (botError) return botError;

  const now = new Date();
  const submittedAtIso = now.toISOString();
  const caseRef = generateCareCaseRef(now);
  const currency = parseCareCurrency(data.currency);
  const sourceSlug = sanitizeCareSlugParam(data.sourceSlug);

  try {
    await sendCareEvaluationEmail({
      caseRef,
      email: data.email.toLowerCase(),
      countries: data.countries,
      situationType: data.situationType,
      situation: data.situation,
      sourceSlug,
      currency,
      termsVersion: CARE_TERMS_VERSION,
      aiConsentVersion: CARE_AI_CONSENT_VERSION,
      submittedAtIso,
    });
  } catch (err) {
    console.error(
      "[care-evaluate] Failed to deliver evaluation to care mailbox:",
      err instanceof Error ? err.name : "unknown",
    );
    return NextResponse.json(
      {
        error:
          "We are temporarily unable to deliver your request. Please try again shortly.",
      },
      { status: 503, headers: withNoStoreHeaders() },
    );
  }

  await enqueueCareOpsAlert({
    subject: `Free Eval (${currency.toUpperCase()} · ${caseRef})`,
    lines: [
      "A new Clarvia Care free evaluation request arrived in care@clarvia.org.",
      `Case Ref: ${caseRef}`,
      `Situation type: ${data.situationType}`,
      `Currency context: ${currency.toUpperCase()}`,
      ...(sourceSlug ? [`Source guide: ${sourceSlug}`] : []),
      "",
      "Open care@clarvia.org to review and reply.",
    ],
  }).catch((err) => {
    console.error(
      "[care-evaluate] Failed to enqueue contact@ operational alert:",
      err instanceof Error ? err.name : "unknown",
    );
  });

  return NextResponse.json(
    { ok: true, caseRef },
    { headers: withNoStoreHeaders() },
  );
}
