import { NextRequest, NextResponse } from "next/server";
import { withNoStoreHeaders } from "@/lib/security-headers";

export function extractCareClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

export function rateLimitExceededResponse(
  retryAfterMs?: number,
): NextResponse {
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

/**
 * Validate Cloudflare Turnstile when TURNSTILE_SECRET is configured.
 * Returns null when valid (or Turnstile disabled), otherwise a ready NextResponse.
 */
export async function checkCareTurnstile(
  token: string,
): Promise<NextResponse | null> {
  const secret = process.env.TURNSTILE_SECRET || "";
  if (!secret) return null;
  if (!token) {
    return NextResponse.json(
      { error: "Bot check failed. Please try again." },
      { status: 400, headers: withNoStoreHeaders() },
    );
  }
  try {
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
    if (data.success !== true) {
      return NextResponse.json(
        { error: "Bot check failed. Please try again." },
        { status: 403, headers: withNoStoreHeaders() },
      );
    }
    return null;
  } catch {
    return NextResponse.json(
      { error: "Bot check timed out. Please try again." },
      { status: 503, headers: withNoStoreHeaders() },
    );
  }
}
