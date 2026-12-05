import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import { PRIVACY_POLICY_VERSION } from "@/lib/consent";
import { isPlausibleEmail } from "@/lib/email";
import { LANGUAGES, type Lang } from "@/lib/i18n";
import { rateLimit } from "@/lib/rate-limit";
import { withNoStoreHeaders } from "@/lib/security-headers";

const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET || "";
const DATA_DIR = path.join(process.cwd(), ".data");
const FEEDBACK_FILE = path.join(DATA_DIR, "feedback.json");

const limiter = rateLimit("feedback", 5, 60_000);

const feedbackSchema = z
  .object({
    hardest: z.string().trim().max(10_000).optional().default(""),
    wishExisted: z.string().trim().max(10_000).optional().default(""),
    email: z
      .string()
      .trim()
      .max(254)
      .optional()
      .default("")
      .refine((val) => val === "" || isPlausibleEmail(val.toLowerCase()), "Valid email required"),
    locale: z.enum(LANGUAGES).optional().default("en"),
    turnstileToken: z.string().max(4096).optional().default(""),
  })
  .refine((data) => data.hardest.length > 0 || data.wishExisted.length > 0, {
    message: "Please share your experience",
  });

async function verifyTurnstile(token: string): Promise<boolean> {
  if (!TURNSTILE_SECRET) return true;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret: TURNSTILE_SECRET, response: token }),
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

  const parsed = feedbackSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid feedback submission";
    return NextResponse.json(
      { error: firstIssue },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }

  const { hardest, wishExisted, email, locale, turnstileToken } = parsed.data;

  try {
    if (TURNSTILE_SECRET && !turnstileToken) {
      return NextResponse.json(
        { error: "Bot check failed" },
        { status: 400, headers: withNoStoreHeaders() },
      );
    }

    if (TURNSTILE_SECRET) {
      const ok = await verifyTurnstile(turnstileToken);
      if (!ok) {
        return NextResponse.json(
          { error: "Bot check failed" },
          { status: 403, headers: withNoStoreHeaders() },
        );
      }
    }

    interface FeedbackEntry {
      hardest: string;
      wishExisted: string;
      email: string;
      locale: Lang;
      legalBasis: "art_6_1_f_inquiry";
      privacyPolicyVersion: string;
      date: string;
    }

    await fs.mkdir(DATA_DIR, { recursive: true });

    let entries: FeedbackEntry[] = [];
    try {
      const raw = await fs.readFile(FEEDBACK_FILE, "utf-8");
      entries = JSON.parse(raw);
    } catch {
      /* file doesn't exist yet */
    }

    entries.push({
      hardest,
      wishExisted,
      email: email.toLowerCase(),
      locale,
      legalBasis: "art_6_1_f_inquiry",
      privacyPolicyVersion: PRIVACY_POLICY_VERSION,
      date: new Date().toISOString(),
    });

    await fs.writeFile(FEEDBACK_FILE, JSON.stringify(entries, null, 2));

    return NextResponse.json({ ok: true }, { headers: withNoStoreHeaders() });
  } catch (err: unknown) {
    console.error("Feedback error:", err);
    return NextResponse.json(
      { error: "Server error" },
      { status: 500, headers: withNoStoreHeaders() },
    );
  }
}
