import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";
import { POST as askPost } from "@/app/api/ask/route";
import { POST as contactPost } from "@/app/api/contact/route";
import { POST as demandPollPost } from "@/app/api/demand-poll/route";
import { POST as feedbackPost } from "@/app/api/feedback/route";
import { POST as internalStripePost } from "@/app/api/internal/automation/stripe/process/route";
import LegalNoticePage from "@/app/[lang]/legal/page";
import AccessibilityStatementPage from "@/app/[lang]/accessibility/page";
import AboutPage from "@/app/[lang]/about/page";
import HowItWorksPage from "@/app/[lang]/how-it-works/page";
import HomeMissionSection from "@/app/[lang]/sections/HomeMissionSection";
import LangLayout from "@/app/[lang]/layout";
import OrgSupportSection from "@/app/[lang]/sections/OrgSupportSection";
import TrustSection from "@/app/[lang]/sections/TrustSection";
import LatestUpdatesSection from "@/app/[lang]/sections/LatestUpdatesSection";
import UpdatesPage from "@/app/[lang]/updates/page";
import { UPDATES } from "@/app/[lang]/updates/updates-data";
import { HIGHLIGHT_UPDATE_DATES } from "@/content/featured-updates";
import { privacyCookiePolicy } from "@/app/[lang]/privacy/privacy-data";
import FooterSection from "@/app/[lang]/sections/FooterSection";
import FormsSection, { resolveServicesSubject } from "@/app/[lang]/sections/FormsSection";
import { SERVICES_SUBJECT_BY_LANG } from "@/app/[lang]/services/services-data";
import AskForm from "@/components/AskForm";
import { switchLangPath } from "@/components/Header";
import { ASK_SUBMITTED_STORAGE_KEY, GA_MEASUREMENT_ID } from "@/lib/analytics";
import {
  ASK_LOCALE_STORAGE_KEY,
  ASK_MARKET_STORAGE_KEY,
  ASK_REF_STORAGE_KEY,
} from "@/lib/ask-entry";
import { askFormCopy } from "@/lib/ask-entry-copy";
import { PATRON_PENDING_NAME_STORAGE_KEY } from "@/content/associate-members";
import { CONSENT_STORAGE_KEY } from "@/lib/consent";
import { LANGUAGES } from "@/lib/i18n";
import {
  API_NO_STORE_HEADERS,
  CONTENT_SECURITY_POLICY,
  STATIC_CDN_CACHE_SOURCE,
} from "@/lib/security-headers";

vi.mock("next/script", () => ({
  default: () => null,
}));

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "--font-inter" }),
  Playfair_Display: () => ({ variable: "--font-playfair" }),
}));

vi.mock("@/app/globals.css", () => ({}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/en",
  useParams: () => ({ lang: "lu" }),
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const WEB_ROOT = path.resolve(__dirname, "..");

function walkFiles(dir: string, exts: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

describe("Security headers, CSP, and CDN cache exclusions", () => {
  it("ships hardened CSP, COOP, HSTS, Referrer-Policy, Permissions-Policy, and API no-store rules", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const globalRule = rules.find((r) => r.source === "/(.*)");
    expect(globalRule).toBeDefined();

    const headerMap = Object.fromEntries(
      (globalRule?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]),
    );

    expect(headerMap["x-content-type-options"]).toBe("nosniff");
    expect(headerMap["strict-transport-security"]).toContain("max-age=31536000");
    expect(headerMap["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headerMap["permissions-policy"]).toContain("camera=()");
    expect(headerMap["cross-origin-opener-policy"]).toBe("same-origin-allow-popups");

    const csp = headerMap["content-security-policy"];
    expect(csp).toBe(CONTENT_SECURITY_POLICY);
    for (const directive of [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "https://www.google.com",
      "https://pagead2.googlesyndication.com",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self'",
      "img-src 'self' data:",
      "https://google.com",
      "https://*.doubleclick.net",
      "https://*.googlesyndication.com",
      "connect-src 'self'",
      "frame-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'self' https://*.google.com https://*.googleusercontent.com",
      "upgrade-insecure-requests",
    ]) {
      expect(csp).toContain(directive);
    }

    // Verify Consent Mode v2 & Google Ads conversion endpoints are explicitly permitted per directive
    const directives = Object.fromEntries(
      csp.split(";").map((part) => {
        const trimmed = part.trim();
        const [name, ...rest] = trimmed.split(/\s+/);
        return [name, rest.join(" ")];
      }),
    );
    expect(directives["script-src"]).toContain("https://www.google.com");
    expect(directives["script-src"]).toContain("https://pagead2.googlesyndication.com");
    expect(directives["script-src"]).toContain("https://static.cloudflareinsights.com");
    expect(directives["img-src"]).toContain("https://google.com");
    expect(directives["img-src"]).toContain("https://*.doubleclick.net");
    expect(directives["img-src"]).toContain("https://*.googlesyndication.com");
    expect(directives["connect-src"]).toContain("https://*.doubleclick.net");
    expect(directives["connect-src"]).toContain("https://*.googlesyndication.com");
    expect(directives["connect-src"]).toContain("https://cloudflareinsights.com");
    expect(directives["frame-src"]).toContain("https://*.doubleclick.net");
    expect(directives["frame-src"]).toContain("https://*.googlesyndication.com");

    const apiRule = rules.find((r) => r.source === "/api/:path*");
    expect(apiRule).toBeDefined();
    const apiHeaderMap = Object.fromEntries(
      (apiRule?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]),
    );
    expect(apiHeaderMap["cache-control"]).toBe(API_NO_STORE_HEADERS["Cache-Control"]);
    expect(apiHeaderMap["cdn-cache-control"]).toBe(API_NO_STORE_HEADERS["CDN-Cache-Control"]);
  });

  it("excludes localized form, dynamic, API, and well-known routes from 7-day CDN-Cache-Control", () => {
    const matcher = new RegExp(`^${STATIC_CDN_CACHE_SOURCE}$`);

    // Must NOT receive 7-day CDN cache
    for (const excluded of [
      "/api/contact",
      "/api/demand-poll",
      "/api/ask",
      "/api/donate",
      "/api/care/evaluate",
      "/api/care/checkout",
      "/api/care/withdraw",
      "/ask",
      "/ask/sent",
      "/en/ask",
      "/fr/ask/sent",
      "/care",
      "/en/care",
      "/en/care/terms",
      "/en/care/withdraw",
      "/en/checklist",
      "/de/checklist",
      "/contact",
      "/en/contact",
      "/fr/contact",
      "/de/contact",
      "/lu/contact",
      "/contribute",
      "/en/contribute",
      "/fr/contribute",
      "/.well-known/security.txt",
      "/.well-known/funding-manifest-urls",
      "/_next/static/chunks/main.js",
      "/_next/image",
    ]) {
      expect(matcher.test(excluded), `${excluded} should bypass 7d CDN cache`).toBe(false);
    }

    // SEO & Ad Grants static landing pages MUST keep 7-day CDN cache
    for (const cached of [
      "/en",
      "/fr",
      "/de/guidance",
      "/en/guide/us-bereavement-checklist",
      "/en/guide/luxembourg-bereavement-checklist",
      "/ar/guide/egypt-bereavement-checklist",
      "/en/support",
      "/en/membership",
      "/en/services",
      "/de/services",
      "/en/legal",
      "/en/privacy",
      "/en/accessibility",
      "/en/research",
    ]) {
      expect(matcher.test(cached), `${cached} should keep 7d CDN cache`).toBe(true);
    }
  });
});

describe("RFC 9116 security.txt", () => {
  it("exists, is well-formed, uses approved contact channels, and is not expired", () => {
    const filePath = path.join(WEB_ROOT, "public", ".well-known", "security.txt");
    const text = fs.readFileSync(filePath, "utf8");

    expect(text).toContain(
      "Contact: https://github.com/clarvia-org/clarvia-graph/security/advisories/new",
    );
    expect(text).toContain("Contact: https://clarvia.org/en/contact");
    expect(text).not.toMatch(/mailto:/i);
    expect(text).toContain("Canonical: https://clarvia.org/.well-known/security.txt");
    expect(text).toContain("Preferred-Languages:");
    expect(text).toContain("Policy:");

    const match = text.match(/^Expires:\s*(\S+)$/m);
    expect(match).not.toBeNull();
    const expiresMs = Date.parse(match![1]);
    expect(Number.isNaN(expiresMs)).toBe(false);
    expect(expiresMs).toBeGreaterThan(Date.now());
  });
});

describe("Code-to-privacy-policy parity and consent consistency", () => {
  it("documents every actual browser storage key, cookie, regional Consent Mode default, and GDPR basis in EN, FR, and DE", () => {
    const requiredTokens = [
      CONSENT_STORAGE_KEY,
      ASK_LOCALE_STORAGE_KEY,
      ASK_SUBMITTED_STORAGE_KEY,
      ASK_REF_STORAGE_KEY,
      ASK_MARKET_STORAGE_KEY,
      "clarvia-donation-tracked-*",
      "clarvia-care-tracked-*",
      PATRON_PENDING_NAME_STORAGE_KEY,
      GA_MEASUREMENT_ID,
      "_ga",
      "_ga_K67M5B4932",
      "_gcl_au",
      "_gcl_aw",
      "Cloudflare",
      "Cloudflare Web Analytics",
      "F15680",
      "46, Rue de la Lavande",
      "ad_personalization",
    ];

    for (const lang of ["en", "fr", "de"] as const) {
      const policy = privacyCookiePolicy[lang];
      const serialized = JSON.stringify(policy);

      for (const token of requiredTokens) {
        expect(serialized, `${lang} privacy policy missing ${token}`).toContain(token);
      }

      // Section 5 lawful-basis parity across all full locales (Art. 6(1)(a), 9(2)(a), 6(1)(b), and 6(1)(f))
      const section5 = JSON.stringify(policy.sections[4]);
      expect(section5, `${lang} sec. 5 missing Art. 6(1)(a)`).toMatch(
        /6\(1\)\(a\)|6 Absatz 1 Buchstabe a/,
      );
      expect(section5, `${lang} sec. 5 missing Art. 9(2)(a)`).toMatch(
        /9\(2\)\(a\)|9 Absatz 2 Buchstabe a/,
      );
      expect(section5, `${lang} sec. 5 missing Art. 6(1)(b)`).toMatch(
        /6\(1\)\(b\)|6 Absatz 1 Buchstabe b/,
      );
      expect(section5, `${lang} sec. 5 missing Art. 6(1)(f)`).toMatch(
        /6\(1\)\(f\)|6 Absatz 1 Buchstabe f/,
      );
      expect(section5, `${lang} sec. 5 missing nonprofit services disclosure`).toMatch(
        /peer-nonprofit services|services payants de Clarvia destinés aux associations|kostenpflichtigen Angeboten für Non-Profits/,
      );
      expect(section5, `${lang} sec. 5 missing Clarvia Care disclosure`).toContain(
        "Clarvia Care",
      );

      // Section 6 includes Art. 20 data portability
      const section6 = JSON.stringify(policy.sections[5]);
      expect(section6, `${lang} sec. 6 missing Art. 20 portability`).toMatch(
        /Article 20|article 20|Artikel 20/,
      );

      // No direct email published in privacy policy (contact form channel only)
      expect(serialized, `${lang} privacy policy should not publish direct email`).not.toMatch(
        /@clarvia\./i,
      );
    }
  });

  it("keeps CookieConsent copy aligned across EN, FR, DE, and LU and exposes CookieSettingsTrigger on /ask", () => {
    const cookieConsentSrc = fs.readFileSync(
      path.join(WEB_ROOT, "src", "components", "CookieConsent.tsx"),
      "utf8",
    );
    expect(cookieConsentSrc.match(/Google Ads/g)?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(cookieConsentSrc.match(/remarketing/gi)?.length ?? 0).toBeGreaterThanOrEqual(4);

    const askClientSrc = fs.readFileSync(
      path.join(WEB_ROOT, "src", "app", "ask", "AskEntryClient.tsx"),
      "utf8",
    );
    expect(askClientSrc).toContain("CookieSettingsTrigger");
    expect(askClientSrc).toContain("/legal");
    expect(askClientSrc).toContain("/accessibility");
  });
});

describe("Legal, accessibility, privacy pages, and form ARIA", () => {
  it("renders /legal and /accessibility across all 4 locales with statutory and EAA disclosures", async () => {
    for (const lang of LANGUAGES) {
      const legalEl = await LegalNoticePage({ params: Promise.resolve({ lang }) });
      const legalHtml = renderToStaticMarkup(legalEl);
      expect(legalHtml, `/${lang}/legal`).toContain("F15680");
      expect(legalHtml, `/${lang}/legal`).toContain("46, Rue de la Lavande");
      expect(legalHtml, `/${lang}/legal`).toContain("2024/1689");
      expect(legalHtml, `/${lang}/legal`).toContain("Clarvia Care");
      expect(legalHtml, `/${lang}/legal`).toContain('dir="ltr"');
      expect(legalHtml, `/${lang}/legal`).toContain(`/${lang}/privacy`);
      expect(legalHtml, `/${lang}/legal`).toContain(`/${lang}/accessibility`);
      expect(legalHtml, `/${lang}/legal`).not.toMatch(/mailto:/i);

      const a11yEl = await AccessibilityStatementPage({ params: Promise.resolve({ lang }) });
      const a11yHtml = renderToStaticMarkup(a11yEl);
      expect(a11yHtml, `/${lang}/accessibility`).toContain("WCAG");
      expect(a11yHtml, `/${lang}/accessibility`).toContain("2019/882");
      expect(a11yHtml, `/${lang}/accessibility`).toContain("OSAPS");
      expect(a11yHtml, `/${lang}/accessibility`).not.toContain("osaps.public.lu");
      expect(a11yHtml, `/${lang}/accessibility`).toMatch(
        /accessibilite-produits-services\.public\.lu\/(en|fr|de)\.html|https:\/\/www\.osaps\.lu/,
      );
      expect(a11yHtml, `/${lang}/accessibility`).toContain('dir="ltr"');
      expect(a11yHtml, `/${lang}/accessibility`).toContain(`/${lang}/legal`);
    }
  });

  it("isolates French governing policy with a Luxembourgish summary on /lu/privacy", async () => {
    const { default: PrivacyPage } = await import("@/app/[lang]/privacy/PrivacyPage");
    const html = renderToStaticMarkup(createElement(PrivacyPage));
    expect(html).toContain('lang="lb"');
    expect(html).toContain('lang="fr" dir="ltr"');
    expect(html).toContain("/lu/legal");
    expect(html).toContain("/lu/accessibility");
  });

  it("links /legal, /privacy, /accessibility, and /services in FooterSection for all 4 locales", () => {
    for (const lang of LANGUAGES) {
      const html = renderToStaticMarkup(createElement(FooterSection, { lang }));
      expect(html, `footer ${lang}`).toContain(`href="/${lang}/legal"`);
      expect(html, `footer ${lang}`).toContain(`href="/${lang}/privacy"`);
      expect(html, `footer ${lang}`).toContain(`href="/${lang}/accessibility"`);
      expect(html, `footer ${lang}`).toContain(`href="/${lang}/services"`);
      if (lang === "en") {
        expect(html, "footer en care link").toContain('href="/en/care"');
        expect(html, "footer en withdraw link").toContain('href="/en/care/withdraw"');
      }
    }
  });

  it("initializes AskForm and FormsSection controls with aria-invalid=false, maxLength bounds, and safe error handling", () => {
    const html = renderToStaticMarkup(
      createElement(AskForm, {
        copy: askFormCopy("en"),
        onSuccess: () => {},
        locale: "en",
      }),
    );
    expect(html).toContain('aria-live="polite"');
    expect(html.match(/aria-invalid="false"/g)?.length).toBe(3);
    expect(html).not.toContain('aria-invalid="true"');
    expect(html).not.toContain("aria-describedby=");

    const formsHtml = renderToStaticMarkup(
      createElement(FormsSection, { lang: "en", showFeedback: true, showContact: true }),
    );
    expect(formsHtml).toContain('aria-live="polite"');
    // 3 feedback fields (hardest, wish, email) + 3 required contact fields (name, email, message)
    expect(formsHtml.match(/aria-invalid="false"/g)?.length).toBe(6);
    expect(formsHtml).not.toContain('aria-invalid="true"');
    expect(formsHtml).not.toContain("aria-describedby=");
    expect(formsHtml).toContain('maxLength="10000"');
    expect(formsHtml).toContain('maxLength="254"');
    expect(formsHtml).toContain('href="/en/privacy"');

    const useFormSrc = fs.readFileSync(path.join(WEB_ROOT, "src", "lib", "useForm.ts"), "utf8");
    expect(useFormSrc).toContain("res.json().catch");
    expect(useFormSrc).toContain("onError");

    const formsSrc = fs.readFileSync(
      path.join(WEB_ROOT, "src", "app", "[lang]", "sections", "FormsSection.tsx"),
      "utf8",
    );
    expect(formsSrc).toContain("feedbackTurnstileKey");
    expect(formsSrc).toContain("contactTurnstileKey");

    const askFormSrc = fs.readFileSync(
      path.join(WEB_ROOT, "src", "components", "AskForm.tsx"),
      "utf8",
    );
    expect(askFormSrc).toContain("handleTurnstileVerify");
    expect(askFormSrc).toContain("errorIsBotCheckRef");
    expect(askFormSrc).toContain("token === null");
  });
});

describe("API validation and no-store cache headers", () => {
  it("enforces Zod validation and no-store headers on /api/contact and /api/feedback", async () => {
    const badContact = await contactPost(
      new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.1" },
        body: JSON.stringify({ name: 12345, email: "bad-email", message: "" }),
      }),
    );
    expect(badContact.status).toBe(400);
    expect(badContact.headers.get("cache-control")).toBe("private, no-store");
    expect(badContact.headers.get("cdn-cache-control")).toBe("no-store");

    const badFeedback = await feedbackPost(
      new NextRequest("http://localhost:3000/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.2" },
        body: JSON.stringify({ hardest: "   ", wishExisted: "", email: "not-an-email" }),
      }),
    );
    expect(badFeedback.status).toBe(400);
    expect(badFeedback.headers.get("cache-control")).toBe("private, no-store");
    expect(badFeedback.headers.get("cdn-cache-control")).toBe("no-store");
  });

  it("emits no-store headers on /api/ask and /api/internal/automation/stripe/process error responses", async () => {
    const askRes = await askPost(
      new NextRequest("http://localhost:3000/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.3" },
        body: JSON.stringify({ email: "a@b.com", question: "too short", consent: false }),
      }),
    );
    expect([400, 503]).toContain(askRes.status);
    expect(askRes.headers.get("cache-control")).toBe("private, no-store");
    expect(askRes.headers.get("cdn-cache-control")).toBe("no-store");

    const internalRes = await internalStripePost(
      new NextRequest("http://localhost:3000/api/internal/automation/stripe/process", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: "11111111-1111-4111-8111-111111111111", worker: "test" }),
      }),
    );
    expect(internalRes.status).toBe(401);
    expect(internalRes.headers.get("cache-control")).toBe("private, no-store");
    expect(internalRes.headers.get("cdn-cache-control")).toBe("no-store");
  });

  it("validates /api/demand-poll payloads, updates tasks by voteId, and emits no-store headers", async () => {
    const badSlug = await demandPollPost(
      new NextRequest("http://localhost:3000/api/demand-poll", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.10" },
        body: JSON.stringify({
          action: "vote",
          slug: "canada-bereavement-checklist",
          locale: "en",
          choice: "yes",
          offerVersion: "admin-help-500-v1",
        }),
      }),
    );
    expect(badSlug.status).toBe(400);
    expect(badSlug.headers.get("cache-control")).toBe("private, no-store");
    expect(badSlug.headers.get("cdn-cache-control")).toBe("no-store");

    const badChoice = await demandPollPost(
      new NextRequest("http://localhost:3000/api/demand-poll", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.11" },
        body: JSON.stringify({
          action: "vote",
          slug: "us-bereavement-checklist",
          locale: "en",
          choice: "maybe",
          offerVersion: "admin-help-500-v1",
        }),
      }),
    );
    expect(badChoice.status).toBe(400);
    expect(badChoice.headers.get("cache-control")).toBe("private, no-store");
    expect(badChoice.headers.get("cdn-cache-control")).toBe("no-store");

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-poll-"));
    const cwdSpy = vi.spyOn(process, "cwd").mockReturnValue(tmpDir);
    try {
      const voteRes = await demandPollPost(
        new NextRequest("http://localhost:3000/api/demand-poll", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.12" },
          body: JSON.stringify({
            action: "vote",
            slug: "us-bereavement-checklist",
            locale: "en",
            choice: "yes",
            offerVersion: "admin-help-500-v1",
          }),
        }),
      );
      expect(voteRes.status).toBe(200);
      expect(voteRes.headers.get("cache-control")).toBe("private, no-store");
      expect(voteRes.headers.get("cdn-cache-control")).toBe("no-store");
      const voteJson = (await voteRes.json()) as { ok: boolean; voteId: string };
      expect(voteJson.ok).toBe(true);
      expect(voteJson.voteId).toMatch(/^[0-9a-f-]{36}$/i);

      const tasksRes = await demandPollPost(
        new NextRequest("http://localhost:3000/api/demand-poll", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.13" },
          body: JSON.stringify({
            action: "tasks",
            voteId: voteJson.voteId,
            tasks: ["contact_agencies", "prefill_forms", "contact_agencies"],
          }),
        }),
      );
      expect(tasksRes.status).toBe(200);
      expect(tasksRes.headers.get("cache-control")).toBe("private, no-store");
      expect(tasksRes.headers.get("cdn-cache-control")).toBe("no-store");

      const saved = JSON.parse(
        fs.readFileSync(path.join(tmpDir, ".data", "demand-poll.json"), "utf-8"),
      ) as Array<{ id: string; choice: string; tasks: string[] }>;
      expect(saved).toHaveLength(1);
      expect(saved[0].id).toBe(voteJson.voteId);
      expect(saved[0].choice).toBe("yes");
      expect(saved[0].tasks).toEqual(["contact_agencies", "prefill_forms"]);

      const missingRes = await demandPollPost(
        new NextRequest("http://localhost:3000/api/demand-poll", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.14" },
          body: JSON.stringify({
            action: "tasks",
            voteId: "11111111-1111-4111-8111-111111111111",
            tasks: ["map_steps"],
          }),
        }),
      );
      expect(missingRes.status).toBe(404);
      expect(missingRes.headers.get("cache-control")).toBe("private, no-store");
      expect(missingRes.headers.get("cdn-cache-control")).toBe("no-store");
    } finally {
      cwdSpy.mockRestore();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("persists Art. 6(1)(b) legalBasis for paid_support_interest and nonprofit_services inquiries and Art. 6(1)(f) for general contact", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-contact-"));
    const cwdSpy = vi.spyOn(process, "cwd").mockReturnValue(tmpDir);
    vi.stubEnv("TURNSTILE_SECRET", "");
    try {
      const paidRes = await contactPost(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.21" },
          body: JSON.stringify({
            name: "Guide demand poll respondent",
            email: "interest@example.com",
            subject: "Paid admin support interest ($500 pilot): us-bereavement-checklist",
            message: "Offer version: admin-help-500-v1",
            locale: "en",
            inquiryType: "paid_support_interest",
          }),
        }),
      );
      expect(paidRes.status).toBe(200);

      const servicesRes = await contactPost(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.23" },
          body: JSON.stringify({
            name: "Hospice director",
            email: "director@hospice.example",
            subject: "Nonprofit services inquiry",
            message: "Interested in an AI discovery workshop for our staff.",
            locale: "en",
            inquiryType: "nonprofit_services",
          }),
        }),
      );
      expect(servicesRes.status).toBe(200);

      const generalRes = await contactPost(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.22" },
          body: JSON.stringify({
            name: "General inquirer",
            email: "general@example.com",
            subject: "Partnership",
            message: "Hello Clarvia",
            locale: "en",
          }),
        }),
      );
      expect(generalRes.status).toBe(200);

      const saved = JSON.parse(
        fs.readFileSync(path.join(tmpDir, ".data", "contact.json"), "utf-8"),
      ) as Array<{ email: string; legalBasis: string }>;
      expect(saved).toHaveLength(3);
      expect(saved[0]).toMatchObject({
        email: "interest@example.com",
        legalBasis: "art_6_1_b_precontractual",
      });
      expect(saved[1]).toMatchObject({
        email: "director@hospice.example",
        legalBasis: "art_6_1_b_precontractual",
      });
      expect(saved[2]).toMatchObject({
        email: "general@example.com",
        legalBasis: "art_6_1_f_inquiry",
      });
    } finally {
      vi.unstubAllEnvs();
      cwdSpy.mockRestore();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("preserves safe query params on locale switches and updates services prefill without clobbering custom input", () => {
    expect(
      switchLangPath("/en/contact", "fr", new URLSearchParams("topic=services&utm_source=ignored")),
    ).toBe("/fr/contact?topic=services");
    expect(
      switchLangPath("/en/membership", "de", new URLSearchParams("type=org&billing=annual&foo=bar")),
    ).toBe("/de/membership?type=org&billing=annual");
    expect(
      switchLangPath("/en/guide/us-bereavement-checklist", "fr", new URLSearchParams("topic=services")),
    ).toBe("/fr/guidance");
    expect(switchLangPath("/en/care", "fr")).toBe("/fr/guidance");
    expect(switchLangPath("/en/care/terms", "de")).toBe("/de/guidance");

    for (const lang of LANGUAGES) {
      expect(resolveServicesSubject("", lang, true)).toBe(SERVICES_SUBJECT_BY_LANG[lang]);
    }
    expect(resolveServicesSubject(SERVICES_SUBJECT_BY_LANG.en, "fr", true)).toBe(
      SERVICES_SUBJECT_BY_LANG.fr,
    );
    expect(resolveServicesSubject(SERVICES_SUBJECT_BY_LANG.fr, "fr", false)).toBe("");
    expect(resolveServicesSubject("Custom hospice subject", "de", true)).toBe(
      "Custom hospice subject",
    );
    expect(resolveServicesSubject("Custom hospice subject", "de", false)).toBe(
      "Custom hospice subject",
    );
  });

  it("keeps AboutPage and HomeMissionSection free-access copy scoped to family guidance across all locales", async () => {
    for (const lang of LANGUAGES) {
      const aboutHtml = renderToStaticMarkup(
        await AboutPage({ params: Promise.resolve({ lang }) }),
      );
      const missionHtml = renderToStaticMarkup(createElement(HomeMissionSection, { lang }));

      for (const [label, html] of [
        [`AboutPage (${lang})`, aboutHtml],
        [`HomeMissionSection (${lang})`, missionHtml],
      ] as const) {
        expect(html, label).not.toContain("We do not charge fees");
        expect(html, label).not.toContain("All of our services are free");
        expect(html, label).not.toContain("All services are free for every family");
        expect(html, label).not.toContain("Nous ne facturons aucun frais,");
        expect(html, label).not.toContain("Tous nos services sont gratuits");
        expect(html, label).not.toContain("Wir erheben keine Gebühren,");
        expect(html, label).not.toContain("Alle unsere Angebote sind kostenlos");
        expect(html, label).not.toContain("Mir froe keng Fraisen,");
        expect(html, label).not.toContain("All eis Servicer si gratis");
      }
    }
  });
});

describe("Corpus, static brochures, and research dataset compliance", () => {
  it("contains zero external Google Fonts links in brochures or src/", () => {
    const brochures = fs
      .readdirSync(path.join(WEB_ROOT, "public"))
      .filter((name) => /^brochure.*\.html$/.test(name));
    expect(brochures.length).toBeGreaterThanOrEqual(5);

    for (const file of brochures) {
      const content = fs.readFileSync(path.join(WEB_ROOT, "public", file), "utf8");
      expect(content, file).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/i);
    }

    for (const file of walkFiles(path.join(WEB_ROOT, "src"), new Set([".ts", ".tsx", ".css"]))) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, file).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/i);
    }
  });

  it("blocks discontinued EU ODR links and unsubstantiated accuracy absolutes across all src/ and public/ content", () => {
    const bannedPatterns: Array<{ label: string; regex: RegExp }> = [
      { label: "discontinued EU ODR URL", regex: /ec\.europa\.eu\/consumers\/odr/i },
      { label: "zero-hallucination absolute claim", regex: /\bzero[- ]hallucination\b/i },
      { label: "100% accurate absolute claim", regex: /\b100%\s+accura/i },
      { label: "never hallucinates absolute claim", regex: /\bnever\s+hallucinat/i },
      { label: "informal anti-slop label", regex: /\banti[- ]slop\b/i },
    ];

    const files = [
      ...walkFiles(path.join(WEB_ROOT, "src"), new Set([".ts", ".tsx", ".json"])),
      ...walkFiles(path.join(WEB_ROOT, "public"), new Set([".json", ".txt", ".html"])),
    ];
    expect(files.length).toBeGreaterThan(600);

    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      for (const { label, regex } of bannedPatterns) {
        expect(
          regex.test(text),
          `Found ${label} in ${path.relative(WEB_ROOT, file)}`,
        ).toBe(false);
      }
    }
  });

  it("includes publisher, license, and informational disclaimer in all research JSON exports", () => {
    const researchDir = path.join(WEB_ROOT, "public", "data", "research");
    const jsonFiles = fs
      .readdirSync(researchDir)
      .filter((name) => name.endsWith(".json"));
    expect(jsonFiles).toHaveLength(3);

    for (const file of jsonFiles) {
      const parsed = JSON.parse(
        fs.readFileSync(path.join(researchDir, file), "utf8"),
      ) as Record<string, unknown>;
      expect(parsed.publisher, file).toBe("Clarvia ASBL (RCS Luxembourg F15680)");
      expect(parsed.license, file).toBe("CC-BY-4.0");
      expect(typeof parsed.disclaimer, file).toBe("string");
      expect(String(parsed.disclaimer).length, file).toBeGreaterThan(40);
    }
  });

  it("renders all updates without hiding same-date entries and emits unique DOM ids", async () => {
    for (const date of HIGHLIGHT_UPDATE_DATES) {
      expect(UPDATES.some((entry) => entry.date === date)).toBe(true);
    }

    for (const entry of UPDATES.slice(0, 4)) {
      for (const locale of LANGUAGES) {
        const headline = entry.headline[locale];
        expect(headline, `${entry.date} ${locale}`).toBeTruthy();
        expect(headline, `${entry.date} ${locale} dash check`).not.toMatch(/[–—]/);
      }
    }

    const html = renderToStaticMarkup(
      await UpdatesPage({ params: Promise.resolve({ lang: "en" }) }),
    );
    expect(html).toContain("Clarvia launches Associate Membership");
    expect(html).toContain("downloadable PDF working papers with CERN Zenodo DOIs");
    expect(html).toContain("Visitors in 150+ countries");
    expect(html).toContain("WCAG 2.1 AA accessibility pages");

    const latestEnHtml = renderToStaticMarkup(
      createElement(LatestUpdatesSection, { lang: "en" }),
    );
    expect(latestEnHtml).toContain("Clarvia launches Associate Membership");
    expect(latestEnHtml).not.toContain("downloadable PDF working papers");

    const latestFrHtml = renderToStaticMarkup(
      createElement(LatestUpdatesSection, { lang: "fr" }),
    );
    expect(latestFrHtml).toContain("utilisent les checklists et guides gratuits de Clarvia");
    expect(latestFrHtml).not.toContain("demandent un accompagnement");

    const ids = Array.from(html.matchAll(/id="(update-[^"]+)"/g), (match) => match[1]);
    expect(ids.length).toBe(UPDATES.length - HIGHLIGHT_UPDATE_DATES.length);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("emits Organization and Founder JSON-LD with LinkedIn, data.public.lu, Open Collective, logo, and RCS identifier", async () => {
    const html = renderToStaticMarkup(
      await LangLayout({
        params: Promise.resolve({ lang: "en" }),
        children: createElement("div", null, "ok"),
      }),
    );
    expect(html).toContain('<html lang="en"');
    const match = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    );
    expect(match).not.toBeNull();
    const parsed = JSON.parse(match![1]) as {
      "@graph": Array<Record<string, unknown>>;
    };
    const website = parsed["@graph"].find(
      (node) => node["@id"] === "https://clarvia.org/#website",
    );
    expect(website?.inLanguage).toEqual([
      "en",
      "fr",
      "de",
      "lb",
      "es",
      "ar",
      "pt",
      "it",
      "nl",
      "pl",
      "ro",
      "tr",
      "uk",
      "ru",
    ]);
    expect(website?.inLanguage).not.toContain("lu");

    for (const [routeLang, expectedAttr] of [
      ["de", 'lang="de"'],
      ["lu", 'lang="lb"'],
      ["ar", 'lang="ar" dir="rtl"'],
      ["unknown-lang", 'lang="en"'],
    ] as const) {
      const langHtml = renderToStaticMarkup(
        await LangLayout({
          params: Promise.resolve({ lang: routeLang }),
          children: createElement("div", null, "ok"),
        }),
      );
      expect(langHtml, routeLang).toContain(`<html ${expectedAttr}`);
    }
    const org = parsed["@graph"].find(
      (node) => node["@id"] === "https://clarvia.org/#organization",
    );
    expect(org).toBeDefined();
    expect(org?.alternateName).toBe("Clarvia ASBL");
    expect(org?.logo).toEqual({
      "@type": "ImageObject",
      url: "https://clarvia.org/icon-512.png",
      width: 512,
      height: 512,
    });
    expect(org?.identifier).toEqual({
      "@type": "PropertyValue",
      propertyID: "RCS Luxembourg",
      value: "F15680",
    });
    expect(org?.sameAs).toEqual(
      expect.arrayContaining([
        "https://www.linkedin.com/company/clarvia-org",
        "https://data.public.lu/en/organizations/clarvia-asbl/",
        "https://opencollective.com/clarvia-org",
        "https://github.com/clarvia-org",
      ]),
    );
    expect(org?.founder).toEqual([
      { "@id": "https://clarvia.org/#gunther-schriver" },
      { "@id": "https://clarvia.org/#tommi-lindfors" },
    ]);

    const gunther = parsed["@graph"].find(
      (node) => node["@id"] === "https://clarvia.org/#gunther-schriver",
    );
    expect(gunther?.sameAs).toContain(
      "https://www.linkedin.com/in/g%C3%BCnther-schriver-2b148713b/",
    );
    const tommi = parsed["@graph"].find(
      (node) => node["@id"] === "https://clarvia.org/#tommi-lindfors",
    );
    expect(tommi?.sameAs).toEqual(
      expect.arrayContaining([
        "https://orcid.org/0009-0002-2467-4045",
        "https://www.linkedin.com/in/tommilindfors/",
      ]),
    );
  });

  it("renders Bifin® supporter card, logo asset, and followed editorial backlinks without a fabricated quote", async () => {
    const logoPath = path.join(WEB_ROOT, "public", "bifin-logo.webp");
    expect(fs.existsSync(logoPath)).toBe(true);
    expect(fs.statSync(logoPath).size).toBeGreaterThan(0);

    const orgHtml = renderToStaticMarkup(createElement(OrgSupportSection, { lang: "en" }));
    const trustHtml = renderToStaticMarkup(createElement(TrustSection, { lang: "en" }));
    const aboutHtml = renderToStaticMarkup(
      await AboutPage({ params: Promise.resolve({ lang: "en" }) }),
    );
    const howHtml = renderToStaticMarkup(
      await HowItWorksPage({ params: Promise.resolve({ lang: "en" }) }),
    );

    for (const [label, html] of [
      ["OrgSupportSection", orgHtml],
      ["TrustSection", trustHtml],
      ["AboutPage", aboutHtml],
      ["HowItWorksPage", howHtml],
    ] as const) {
      expect(html, label).toContain('href="https://bifin.com/"');
      expect(html, label).toContain("Bifin®");
      const bifinAnchors = Array.from(
        html.matchAll(/<a\b[^>]*href="https:\/\/bifin\.com\/"[^>]*>/g),
        (m) => m[0],
      );
      expect(bifinAnchors.length, label).toBeGreaterThan(0);
      for (const anchor of bifinAnchors) {
        expect(anchor, label).toContain('rel="noopener noreferrer"');
        expect(anchor, label).not.toMatch(/nofollow|sponsored/i);
      }
    }

    expect(trustHtml).toContain("Bifin Sàrl</a>");
    // Only the 2 existing supporters have quotes; Bifin® must not have a fabricated quote block.
    expect(trustHtml.match(/<blockquote\b/g)?.length).toBe(2);
  });
});
