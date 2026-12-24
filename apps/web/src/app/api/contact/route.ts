import { randomUUID } from "node:crypto";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PRIVACY_POLICY_VERSION } from "@/lib/consent";
import { isPlausibleEmail } from "@/lib/email";
import { LANGUAGES } from "@/lib/i18n";
import {
  appendJsonArrayEntry,
  createInitialNotificationState,
  drainPendingNotifications,
  type ContactEntry,
} from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { withNoStoreHeaders } from "@/lib/security-headers";

const limiter = rateLimit("contact", 5, 60_000);

const contactSchema = z.object({
  name: z.string().trim().min(1, "Name, email, and message are required").max(120),
  email: z
    .string()
    .trim()
    .min(1, "Name, email, and message are required")
    .max(254)
    .refine((val) => isPlausibleEmail(val.toLowerCase()), "Valid email required"),
  subject: z.string().trim().max(200).optional().default(""),
  message: z.string().trim().min(1, "Name, email, and message are required").max(10_000),
  locale: z.enum(LANGUAGES).optional().default("en"),
  inquiryType: z
    .enum(["general", "paid_support_interest", "nonprofit_services"])
    .optional()
    .default("general"),
  turnstileToken: z.string().max(4096).optional().default(""),
});

async function verifyTurnstile(secret: string, token: string): Promise<boolean> {
  if (!secret) return true;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret, response: token }),
  });
  const data = await res.json();
  return data.success === true;
}

export async function POST(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const { allowed, retryAfterMs } = limiter(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: withNoStoreHeaders(
          retryAfterMs ? { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } : undefined,
        ),
      },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const parsed = contactSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid contact submission";
    return NextResponse.json(
      { error: firstIssue },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const { name, email, subject, message, locale, inquiryType, turnstileToken } = parsed.data;
  const turnstileSecret = process.env.TURNSTILE_SECRET || "";
  const dataDir = path.join(process.cwd(), ".data");
  const contactFile = path.join(dataDir, "contact.json");

  try {
    if (turnstileSecret && !turnstileToken) {
      return NextResponse.json(
        { error: "Bot check failed" },
        { status: 400, headers: withNoStoreHeaders() },
      );
    }

    if (turnstileSecret) {
      const ok = await verifyTurnstile(turnstileSecret, turnstileToken);
      if (!ok) {
        return NextResponse.json(
          { error: "Bot check failed" },
          { status: 403, headers: withNoStoreHeaders() },
        );
      }
    }

    const nowIso = new Date().toISOString();
    const shouldNotify = inquiryType !== "paid_support_interest";

    const entry: ContactEntry = {
      id: randomUUID(),
      name,
      email: email.toLowerCase(),
      subject,
      message,
      locale,
      inquiryType,
      legalBasis:
        inquiryType === "paid_support_interest" || inquiryType === "nonprofit_services"
          ? "art_6_1_b_precontractual"
          : "art_6_1_f_inquiry",
      privacyPolicyVersion: PRIVACY_POLICY_VERSION,
      date: nowIso,
      notification: createInitialNotificationState(shouldNotify, nowIso),
    };

    await appendJsonArrayEntry(contactFile, entry);

    if (shouldNotify) {
      await drainPendingNotifications({ dataDir }).catch((notifyErr: unknown) => {
        console.error(
          "[notify] Contact drain error:",
          notifyErr instanceof Error ? notifyErr.name : "unknown",
        );
      });
    }

    return NextResponse.json({ ok: true }, { headers: withNoStoreHeaders() });
  } catch (err: unknown) {
    console.error("Contact error:", err);
    return NextResponse.json(
      { error: "Server error" },
      { status: 500, headers: withNoStoreHeaders() },
    );
  }
}
