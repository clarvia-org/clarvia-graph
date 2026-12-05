import { NextRequest, NextResponse } from "next/server";
import { parseAskLocale } from "@/lib/ask-entry";
import { signPayload } from "@/lib/donation-engine/internal-auth";
import { isPlausibleEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { withNoStoreHeaders } from "@/lib/security-headers";

export const CONSENT_TEXT_VERSION = "ask-consent-v1";
export const MIN_QUESTION_CHARS = 20;
export const MAX_QUESTION_CHARS = 100_000;

const limiter = rateLimit("ask", 10, 60 * 60 * 1000);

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

async function googleIdentityToken(audience: string): Promise<string | undefined> {
  const explicit = process.env.LEX_ASK_ID_TOKEN;
  if (explicit) return explicit;
  try {
    const res = await fetch(
      `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(audience)}`,
      {
        headers: { "Metadata-Flavor": "Google" },
        signal: AbortSignal.timeout(2000),
      }
    );
    if (res.status === 200) {
      const token = (await res.text()).trim();
      return token || undefined;
    }
  } catch {
    /* Local runs and hosts without the GCE metadata server. */
  }
  return undefined;
}

export async function POST(req: NextRequest) {
  const turnstileSecret = process.env.TURNSTILE_SECRET || "";
  const lexAskUrl = process.env.LEX_ASK_URL || "";
  const websiteHmacSecret = process.env.LEX_WEBSITE_HMAC_SECRET || "";

  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";

  if (!lexAskUrl || !websiteHmacSecret) {
    console.error("Ask ingest is not configured (LEX_ASK_URL / LEX_WEBSITE_HMAC_SECRET).");
    return NextResponse.json(
      { error: "We're temporarily unable to take questions. Please try again shortly." },
      { status: 503, headers: withNoStoreHeaders() }
    );
  }

  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const consent = body.consent === true;
    const turnstileToken = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
    const locale = parseAskLocale(typeof body.locale === "string" ? body.locale : "") ?? "en";

    if (!consent) {
      return NextResponse.json(
        { error: "Consent is required." },
        { status: 400, headers: withNoStoreHeaders() }
      );
    }
    if (!isPlausibleEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400, headers: withNoStoreHeaders() }
      );
    }
    if (question.length < MIN_QUESTION_CHARS) {
      return NextResponse.json(
        { error: "Please describe your situation in at least a sentence or two." },
        { status: 400, headers: withNoStoreHeaders() }
      );
    }
    if (question.length > MAX_QUESTION_CHARS) {
      return NextResponse.json(
        { error: "Please shorten your question a little." },
        { status: 400, headers: withNoStoreHeaders() }
      );
    }
    if (turnstileSecret && !turnstileToken) {
      return NextResponse.json(
        { error: "Bot check failed" },
        { status: 400, headers: withNoStoreHeaders() }
      );
    }
    if (turnstileSecret) {
      const ok = await verifyTurnstile(turnstileSecret, turnstileToken);
      if (!ok) {
        return NextResponse.json(
          { error: "Bot check failed" },
          { status: 403, headers: withNoStoreHeaders() }
        );
      }
    }

    const { allowed, retryAfterMs } = limiter(ip);
    if (!allowed) {
      return NextResponse.json(
        { error: "Please wait a bit before asking again." },
        {
          status: 429,
          headers: withNoStoreHeaders(
            retryAfterMs ? { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } : undefined
          ),
        }
      );
    }

    // Accept only the coarse source enum; never forward click IDs or URL data.
    const source = body.source === "google_ads" ? "google_ads" : "unknown";
    const payload = JSON.stringify({
      email,
      question,
      consent: true,
      consent_version: CONSENT_TEXT_VERSION,
      locale,
      source,
    });
    const timestamp = new Date().toISOString();
    const signature = signPayload(websiteHmacSecret, timestamp, payload);
    const audience = new URL(lexAskUrl).origin;
    const identityToken = await googleIdentityToken(audience);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Lex-Timestamp": timestamp,
      "X-Lex-Signature": signature,
    };
    if (identityToken) {
      headers.Authorization = `Bearer ${identityToken}`;
    }

    const lexRes = await fetch(lexAskUrl, {
      method: "POST",
      headers,
      body: payload,
    });

    if (lexRes.status === 202) {
      return NextResponse.json({ ok: true }, { headers: withNoStoreHeaders() });
    }

    if (lexRes.status === 503) {
      return NextResponse.json(
        { error: "We're temporarily unable to take questions. Please try again shortly." },
        { status: 503, headers: withNoStoreHeaders() }
      );
    }

    if (lexRes.status === 400) {
      let code = "";
      try {
        const lexBody = await lexRes.json();
        code = typeof lexBody.code === "string" ? lexBody.code : "";
      } catch {
        /* ignore */
      }
      if (code === "consent_required") {
        return NextResponse.json(
          { error: "Consent is required." },
          { status: 400, headers: withNoStoreHeaders() }
        );
      }
      return NextResponse.json(
        { error: "Please check your question and email, then try again." },
        { status: 400, headers: withNoStoreHeaders() }
      );
    }

    console.error("Lex ask ingest failed", { status: lexRes.status });
    return NextResponse.json(
      { error: "We're temporarily unable to take questions. Please try again shortly." },
      { status: 503, headers: withNoStoreHeaders() }
    );
  } catch (err: unknown) {
    console.error("Ask error:", err);
    return NextResponse.json(
      { error: "We're temporarily unable to take questions. Please try again shortly." },
      { status: 500, headers: withNoStoreHeaders() }
    );
  }
}
