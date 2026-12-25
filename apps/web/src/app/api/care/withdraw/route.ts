import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  checkCareTurnstile,
  extractCareClientIp,
  rateLimitExceededResponse,
} from "@/lib/care-api";
import {
  enqueueCareOpsAlert,
  sendCareWithdrawalEmails,
} from "@/lib/care-email";
import { isPlausibleEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { withNoStoreHeaders } from "@/lib/security-headers";

const limiter = rateLimit("care-withdraw", 5, 10 * 60_000);

const withdrawSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter the email address used for your subscription.")
    .max(254)
    .refine(
      (val) => isPlausibleEmail(val.toLowerCase()),
      "Please enter a valid email address.",
    ),
  customerReference: z.string().trim().max(120).optional().default(""),
  reason: z.string().trim().max(2_000).optional().default(""),
  confirmed: z.literal(true, {
    error: "Please confirm your withdrawal request.",
  }),
  turnstileToken: z.string().max(4096).optional().default(""),
});

/**
 * POST /api/care/withdraw
 *
 * Implements the EU Directive (EU) 2023/2673 Art. 11a online withdrawal
 * confirmation step, notifying ops first and sending an immediate
 * UTC-timestamped durable receipt email to the consumer.
 */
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

  const parsed = withdrawSchema.safeParse(rawBody);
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
  const withdrawalRef = `CW-${now.getUTCFullYear()}-${randomBytes(2).toString("hex").toUpperCase()}`;

  try {
    await sendCareWithdrawalEmails({
      withdrawalRef,
      email: data.email.toLowerCase(),
      customerReference: data.customerReference,
      reason: data.reason,
      submittedAtIso,
    });
  } catch (err) {
    console.error(
      "[care-withdraw] Failed to send withdrawal receipt:",
      err instanceof Error ? err.name : "unknown",
    );
    return NextResponse.json(
      {
        error:
          "We are temporarily unable to deliver your withdrawal confirmation. Please try again shortly or use our Contact form.",
      },
      { status: 503, headers: withNoStoreHeaders() },
    );
  }

  await enqueueCareOpsAlert({
    subject: `Withdrawal Request (${withdrawalRef})`,
    lines: [
      "An online Clarvia Care contract withdrawal request was submitted.",
      `Withdrawal Ref: ${withdrawalRef}`,
      `Submitted (UTC): ${submittedAtIso}`,
      "",
      "Open care@clarvia.org immediately to cancel in Stripe and process any refund.",
    ],
  }).catch((err) => {
    console.error(
      "[care-withdraw] Failed to enqueue contact@ alert:",
      err instanceof Error ? err.name : "unknown",
    );
  });

  return NextResponse.json(
    { ok: true, withdrawalRef, receivedAtUtc: submittedAtIso },
    { headers: withNoStoreHeaders() },
  );
}
