import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { z } from "zod";
import {
  CARE_ACCOUNTING_CODE,
  CARE_AI_CONSENT_VERSION,
  CARE_CURRENCY_CODES,
  CARE_PRICING,
  CARE_PROGRAM_ID,
  CARE_TERMS_VERSION,
  CARE_WITHDRAWAL_VERSION,
  sanitizeCareSlugParam,
} from "@/lib/care";
import { getCarePortalLoginUrl } from "@/lib/care-email";
import { rateLimit } from "@/lib/rate-limit";
import { withNoStoreHeaders } from "@/lib/security-headers";
import { getStripe } from "@/lib/stripe";

const checkoutLimiter = rateLimit("care-checkout", 10, 60_000);
const verifyLimiter = rateLimit("care-checkout-verify", 30, 60_000);

const checkoutSchema = z.object({
  currency: z.enum(CARE_CURRENCY_CODES).default("eur"),
  entryPath: z.enum(["direct", "evaluation"]).optional().default("direct"),
  sourceSlug: z.string().trim().max(100).optional().default(""),
  termsAndWithdrawalAccepted: z.literal(true, {
    error:
      "Please accept the Clarvia Care Terms, Privacy Policy, and immediate-start withdrawal acknowledgement.",
  }),
  aiDraftingApproved: z.literal(true, {
    error:
      "Please confirm approval for third-party AI-assisted research and drafting.",
  }),
});

function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

function buildLineItem(
  currency: keyof typeof CARE_PRICING,
): Stripe.Checkout.SessionCreateParams.LineItem {
  const spec = CARE_PRICING[currency];
  const configuredPriceId = process.env[spec.stripePriceEnvKey]?.trim();
  if (configuredPriceId && configuredPriceId.startsWith("price_")) {
    return { price: configuredPriceId, quantity: 1 };
  }
  return {
    price_data: {
      currency: spec.code,
      recurring: { interval: "month" },
      product_data: {
        name: "Clarvia Care",
        description: `${spec.formattedMonthly} · Hands-on administrative support (Clarvia ASBL, cancel anytime online)`,
      },
      unit_amount: spec.unitAmountMinor,
    },
    quantity: 1,
  };
}

/**
 * POST /api/care/checkout
 *
 * Creates a non-VAT Stripe Subscription Checkout Session for Clarvia Care
 * (Account 7050) in the selected fixed local currency.
 */
export async function POST(req: NextRequest) {
  const ip = extractClientIp(req);
  const { allowed, retryAfterMs } = checkoutLimiter(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: withNoStoreHeaders(
          retryAfterMs
            ? { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) }
            : undefined,
        ),
      },
    );
  }

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      {
        error:
          "Online checkout is temporarily unavailable. Please request a free evaluation above and we will follow up by email.",
      },
      { status: 503, headers: withNoStoreHeaders() },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const parsed = checkoutSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message || "Please confirm the required boxes.";
    return NextResponse.json(
      { error: firstIssue },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const { currency, entryPath, sourceSlug } = parsed.data;
  const cleanSlug = sanitizeCareSlugParam(sourceSlug);
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://clarvia.org";
  const acceptedAtIso = new Date().toISOString();

  const metadata: Record<string, string> = {
    program: CARE_PROGRAM_ID,
    accounting_code: CARE_ACCOUNTING_CODE,
    locale: "en",
    currency: currency.toUpperCase(),
    entry_path: entryPath,
    terms_version: CARE_TERMS_VERSION,
    ai_consent_version: CARE_AI_CONSENT_VERSION,
    withdrawal_version: CARE_WITHDRAWAL_VERSION,
    consent_text_version: `${CARE_TERMS_VERSION}+${CARE_AI_CONSENT_VERSION}`,
    immediate_start_requested: "true",
    consent_accepted_at: acceptedAtIso,
    landing_variant: "care",
  };
  if (cleanSlug) {
    metadata.source_slug = cleanSlug;
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      billing_address_collection: "auto",
      metadata,
      subscription_data: {
        metadata,
      },
      line_items: [buildLineItem(currency)],
      success_url: `${baseUrl}/en/care?subscribed=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/en/care?currency=${currency}#subscribe`,
      locale: "en",
    });

    if (!session.url) {
      console.error("[care-checkout] Stripe session returned null URL.");
      return NextResponse.json(
        { error: "Could not start checkout. Please try again shortly." },
        { status: 500, headers: withNoStoreHeaders() },
      );
    }

    return NextResponse.json(
      { url: session.url },
      { headers: withNoStoreHeaders() },
    );
  } catch (err) {
    console.error(
      "[care-checkout] Stripe session creation failed:",
      err instanceof Error ? err.name : "unknown",
    );
    return NextResponse.json(
      { error: "Could not start checkout. Please try again shortly." },
      { status: 500, headers: withNoStoreHeaders() },
    );
  }
}

/**
 * GET /api/care/checkout?session_id=cs_...
 *
 * Returns non-PII status details for the post-checkout confirmation banner.
 */
export async function GET(req: NextRequest) {
  const ip = extractClientIp(req);
  const { allowed, retryAfterMs } = verifyLimiter(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: withNoStoreHeaders(
          retryAfterMs
            ? { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) }
            : undefined,
        ),
      },
    );
  }

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      { error: "Checkout verification unavailable." },
      { status: 503, headers: withNoStoreHeaders() },
    );
  }

  const sessionId = req.nextUrl.searchParams.get("session_id")?.trim() || "";
  if (!sessionId.startsWith("cs_") || sessionId.length > 200) {
    return NextResponse.json(
      { error: "Invalid session_id." },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.program !== CARE_PROGRAM_ID) {
      return NextResponse.json(
        { error: "Session not found for Clarvia Care." },
        { status: 404, headers: withNoStoreHeaders() },
      );
    }

    return NextResponse.json(
      {
        payment_status: session.payment_status,
        status: session.status,
        amount:
          typeof session.amount_total === "number"
            ? session.amount_total / 100
            : null,
        currency: session.currency?.toUpperCase() ?? "EUR",
        portal_url: getCarePortalLoginUrl(),
      },
      { headers: withNoStoreHeaders() },
    );
  } catch (err) {
    console.error(
      "[care-checkout] Failed to retrieve session:",
      err instanceof Error ? err.name : "unknown",
    );
    return NextResponse.json(
      { error: "Invalid or expired session ID." },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }
}
