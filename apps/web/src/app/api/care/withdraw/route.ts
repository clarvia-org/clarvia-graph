import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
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

async function verifyTurnstile(secret: string, token: string): Promise<boolean> {
  if (!secret) return true;
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5_000),
    },
  );
  const data = (await res.json()) as { success?: unknown };
  return data.success === true;
}

/**
 * POST /api/care/withdraw
 *
 * Implements the EU Directive (EU) 2023/2673 Art. 11a online withdrawal
 * confirmation step, sending an immediate UTC-timestamped receipt email.
 */
export async function POST(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const { allowed, retryAfterMs } = limiter(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a few minutes and try again." },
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
    const firstIssue =
      parsed.error.issues[0]?.message || "Please check the required fields.";
    return NextResponse.json(
      { error: firstIssue },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const data = parsed.data;
  const turnstileSecret = process.env.TURNSTILE_SECRET || "";
  if (turnstileSecret && !data.turnstileToken) {
    return NextResponse.json(
      { error: "Bot check failed. Please try again." },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }
  if (turnstileSecret) {
    try {
      const ok = await verifyTurnstile(turnstileSecret, data.turnstileToken);
      if (!ok) {
        return NextResponse.json(
          { error: "Bot check failed. Please try again." },
          { status: 403, headers: withNoStoreHeaders() },
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Bot check timed out. Please try again." },
        { status: 503, headers: withNoStoreHeaders() },
      );
    }
  }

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
