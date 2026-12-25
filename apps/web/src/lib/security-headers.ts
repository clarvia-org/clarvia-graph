export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://pagead2.googlesyndication.com https://challenges.cloudflare.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://google.com https://*.google.com https://*.doubleclick.net https://*.googleadservices.com https://*.googlesyndication.com",
  "font-src 'self'",
  "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://google.com https://*.google.com https://*.doubleclick.net https://*.googleadservices.com https://*.googlesyndication.com https://challenges.cloudflare.com https://cloudflareinsights.com",
  "frame-src 'self' https://challenges.cloudflare.com https://www.youtube-nocookie.com https://www.googletagmanager.com https://*.doubleclick.net https://*.googlesyndication.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self' https://*.google.com https://*.googleusercontent.com",
  "upgrade-insecure-requests",
].join("; ");

export const SECURITY_HEADERS = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin-allow-popups",
  },
  {
    key: "Content-Security-Policy",
    value: CONTENT_SECURITY_POLICY,
  },
] as const;

export const STATIC_CDN_CACHE_SOURCE =
  "/((?!api(?:/|$)|ask(?:/|$)|(?:[a-z]{2}/)?ask(?:/|$)|(?:[a-z]{2}/)?care(?:/|$)|(?:[a-z]{2}/)?checklist(?:/|$)|(?:[a-z]{2}/)?contact(?:/|$)|(?:[a-z]{2}/)?contribute(?:/|$)|\\.well-known(?:/|$)|_next/static|_next/image).*)";

export const STATIC_CDN_CACHE_HEADER = {
  key: "CDN-Cache-Control",
  value: "public, s-maxage=604800, stale-while-revalidate=2592000",
} as const;

export const API_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
  "CDN-Cache-Control": "no-store",
} as const;

export const API_NO_STORE_HEADER_LIST = [
  { key: "Cache-Control", value: API_NO_STORE_HEADERS["Cache-Control"] },
  { key: "CDN-Cache-Control", value: API_NO_STORE_HEADERS["CDN-Cache-Control"] },
] as const;

export function withNoStoreHeaders(
  extra?: Record<string, string>,
): Record<string, string> {
  return extra ? { ...API_NO_STORE_HEADERS, ...extra } : { ...API_NO_STORE_HEADERS };
}
