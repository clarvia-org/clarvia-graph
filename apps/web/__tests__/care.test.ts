import { generateKeyPairSync } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import type Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CarePage, {
  generateMetadata as generateCareMetadata,
} from "@/app/[lang]/care/page";
import CarePageClient from "@/app/[lang]/care/CarePageClient";
import { resolveBannerCopy } from "@/app/[lang]/care/CareSuccessBanner";
import CareTermsPage, {
  generateMetadata as generateCareTermsMetadata,
} from "@/app/[lang]/care/terms/page";
import CareWithdrawPage, {
  generateMetadata as generateWithdrawMetadata,
} from "@/app/[lang]/care/withdraw/page";
import WithdrawClient from "@/app/[lang]/care/withdraw/WithdrawClient";
import { privacyCookiePolicy } from "@/app/[lang]/privacy/privacy-data";
import {
  GET as careCheckoutGet,
  POST as careCheckoutPost,
} from "@/app/api/care/checkout/route";
import { POST as careEvaluatePost } from "@/app/api/care/evaluate/route";
import { POST as careWithdrawPost } from "@/app/api/care/withdraw/route";
import GuideCareCard from "@/components/GuideCareCard";
import Header from "@/components/Header";
import {
  sanitizeAnalyticsLocation,
  sanitizeAnalyticsPath,
  trackCareCardClick,
  trackCareCheckoutStart,
  trackCareEvalSubmit,
  trackCareSubscribed,
  trackPageView,
} from "@/lib/analytics";
import {
  CARE_ACCOUNTING_CODE,
  CARE_INVOICE_FOOTER,
  CARE_PRICING,
  CARE_PROGRAM_ID,
  CARE_TERMS_VERSION,
  careCurrencyForGuide,
  careHrefForGuide,
  countryLabelFromGuideSlug,
  formatCalendarQuarter,
  isCareEnrollmentPaused,
  isCarePilotGuide,
  parseCareCurrency,
} from "@/lib/care";
import { dispatchCareStripeNotification } from "@/lib/care-email";
import { resetNotifyInternalStateForTests } from "@/lib/notify";
import * as stripeModule from "@/lib/stripe";

vi.mock("next/navigation", () => ({
  usePathname: () => "/en/care",
  useParams: () => ({ lang: "en" }),
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("from=us-bereavement-checklist&currency=usd"),
}));

const TEST_RSA_PRIVATE_KEY = generateKeyPairSync("rsa", {
  modulusLength: 2048,
}).privateKey.export({ type: "pkcs8", format: "pem" }) as string;

function decodeGmailRawBody(rawB64Url: string): string {
  const padded = rawB64Url.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64").toString("utf-8");
}

function decodeMimeParts(rawMime: string): { text: string; html: string } {
  const splitIdx = rawMime.indexOf("\r\n\r\n");
  if (splitIdx === -1) return { text: rawMime, html: "" };
  const headers = rawMime.slice(0, splitIdx);
  const body = rawMime.slice(splitIdx + 4);
  const boundaryMatch = headers.match(
    /Content-Type:\s*multipart\/alternative;\s*boundary="([^"]+)"/i,
  );
  if (boundaryMatch) {
    const boundary = boundaryMatch[1];
    let text = "";
    let html = "";
    for (const chunk of body.split(`--${boundary}`)) {
      const trimmed = chunk.trim();
      if (!trimmed || trimmed === "--") continue;
      const partSplit = trimmed.indexOf("\r\n\r\n");
      if (partSplit === -1) continue;
      const partHeaders = trimmed.slice(0, partSplit);
      const partBody = trimmed.slice(partSplit + 4);
      const decoded = /Content-Transfer-Encoding:\s*base64/i.test(partHeaders)
        ? Buffer.from(partBody.replace(/\s+/g, ""), "base64").toString("utf-8")
        : partBody;
      if (/Content-Type:\s*text\/plain/i.test(partHeaders)) text = decoded;
      if (/Content-Type:\s*text\/html/i.test(partHeaders)) html = decoded;
    }
    return { text, html };
  }
  const decoded = /Content-Transfer-Encoding:\s*base64/i.test(headers)
    ? Buffer.from(body.replace(/\s+/g, ""), "base64").toString("utf-8")
    : body;
  return { text: decoded, html: "" };
}

function mockGmailFetch() {
  const sentRawMessages: string[] = [];
  const fetchSpy = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(
          JSON.stringify({ access_token: "test-token", expires_in: 3600 }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("/messages/send")) {
        const parsed = JSON.parse(String(init?.body || "{}")) as { raw?: string };
        if (parsed.raw) sentRawMessages.push(decodeGmailRawBody(parsed.raw));
        return new Response(
          JSON.stringify({ id: `msg-${sentRawMessages.length}`, labelIds: ["SENT"] }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("/modify")) {
        return new Response(JSON.stringify({ id: "msg-1" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("not mocked", { status: 404 });
    });
  return { fetchSpy, sentRawMessages };
}

describe("Clarvia Care domain rules", () => {
  it("promotes Care strictly on Wave 1 English high-WTP guides (US/GB/CA/AU/IE) and excludes Luxembourg and non-EN locales", () => {
    expect(
      isCarePilotGuide(
        { countryOfDeathCode: "US", citizenshipCountryCode: "US" },
        "en",
      ),
    ).toBe(true);
    expect(
      isCarePilotGuide(
        { countryOfDeathCode: "ES", citizenshipCountryCode: "GB" },
        "en",
      ),
    ).toBe(true);
    expect(
      isCarePilotGuide(
        { countryOfDeathCode: "IE", citizenshipCountryCode: "IE" },
        "en",
      ),
    ).toBe(true);

    // Excluded from Wave 1 promotion
    expect(
      isCarePilotGuide(
        { countryOfDeathCode: "LU", citizenshipCountryCode: "LU" },
        "en",
      ),
    ).toBe(false);
    expect(
      isCarePilotGuide(
        { countryOfDeathCode: "TR", citizenshipCountryCode: "TR" },
        "tr",
      ),
    ).toBe(false);
    expect(
      isCarePilotGuide(
        { countryOfDeathCode: "US", citizenshipCountryCode: "US" },
        "es",
      ),
    ).toBe(false);
    expect(
      isCarePilotGuide(
        { countryOfDeathCode: "FR", citizenshipCountryCode: "FR" },
        "en",
      ),
    ).toBe(false);
  });

  it("maps local currencies deterministically and formats calendar quarters", () => {
    expect(
      careCurrencyForGuide({ countryOfDeathCode: "US", citizenshipCountryCode: "US" }),
    ).toBe("usd");
    expect(
      careCurrencyForGuide({ countryOfDeathCode: "ES", citizenshipCountryCode: "GB" }),
    ).toBe("gbp");
    expect(
      careCurrencyForGuide({ countryOfDeathCode: "CH", citizenshipCountryCode: "US" }),
    ).toBe("chf");
    expect(
      careCurrencyForGuide({ countryOfDeathCode: "IE", citizenshipCountryCode: "IE" }),
    ).toBe("eur");
    expect(parseCareCurrency("AUD")).toBe("aud");
    expect(parseCareCurrency("xyz")).toBe("eur");
    expect(
      careHrefForGuide({
        slug: "us-bereavement-checklist",
        countryOfDeathCode: "US",
        citizenshipCountryCode: "US",
      }),
    ).toBe("/en/care?from=us-bereavement-checklist&currency=usd");
    expect(countryLabelFromGuideSlug("spain-uk-bereavement-checklist")).toBe(
      "Spain / United Kingdom",
    );
    expect(
      countryLabelFromGuideSlug("australia-uk-terminal-illness-checklist"),
    ).toBe("Australia / United Kingdom");
    expect(countryLabelFromGuideSlug("new-york-bereavement-checklist")).toBe(
      "New York, United States",
    );
    expect(
      countryLabelFromGuideSlug("south-africa-uk-bereavement-checklist"),
    ).toBe("South Africa / United Kingdom");
    expect(
      countryLabelFromGuideSlug("dominican-republic-us-bereavement-checklist"),
    ).toBe("Dominican Republic / United States");
    expect(countryLabelFromGuideSlug("uae-us-bereavement-checklist")).toBe(
      "United Arab Emirates / United States",
    );
    expect(countryLabelFromGuideSlug("lex")).toBe("");
    expect(countryLabelFromGuideSlug("footer")).toBe("");
    expect(formatCalendarQuarter(new Date("2026-12-25T00:00:00Z"))).toBe("2026-Q4");
    expect(formatCalendarQuarter(new Date("2027-01-15T00:00:00Z"))).toBe("2027-Q1");
    expect(CARE_PRICING.eur.amountMajor).toBe(149);
    expect(CARE_PRICING.usd.amountMajor).toBe(159);
    expect(CARE_PRICING.gbp.amountMajor).toBe(129);
    expect(CARE_TERMS_VERSION).toBe("clarvia-care-terms-v2");
    expect(CARE_INVOICE_FOOTER.length).toBeLessThanOrEqual(500);
    expect(isCareEnrollmentPaused({})).toBe(false);
    expect(isCareEnrollmentPaused({ CARE_ENROLLMENT_PAUSED: "false" })).toBe(false);
    expect(isCareEnrollmentPaused({ CARE_ENROLLMENT_PAUSED: "true" })).toBe(true);
    expect(isCareEnrollmentPaused({ CARE_ENROLLMENT_PAUSED: "1" })).toBe(true);
    expect(isCareEnrollmentPaused({ CARE_ENROLLMENT_PAUSED: "yes" })).toBe(true);
  });
});

describe("Clarvia Care API routes", () => {
  let tmpDir: string;
  let cwdSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetNotifyInternalStateForTests();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "clarvia-care-"));
    cwdSpy = vi.spyOn(process, "cwd").mockReturnValue(tmpDir);
    vi.stubEnv("TURNSTILE_SECRET", "");
    vi.stubEnv("NOTIFY_GMAIL_CLIENT_EMAIL", "notify@clarvia.iam.gserviceaccount.com");
    vi.stubEnv("NOTIFY_GMAIL_PRIVATE_KEY", TEST_RSA_PRIVATE_KEY);
    vi.stubEnv("NOTIFY_GMAIL_SENDER", "contact@clarvia.org");
    vi.stubEnv("NOTIFY_TO_EMAIL", "contact@clarvia.org");
    vi.stubEnv("CARE_GMAIL_SENDER", "care@clarvia.org");
    vi.stubEnv("STRIPE_CARE_PORTAL_URL", "https://billing.stripe.com/p/login/test_123");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    cwdSpy.mockRestore();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("enforces unbundled consents on /api/care/evaluate, delivers full email to care@, and keeps sensitive narrative out of contact.json", async () => {
    const badRes = await careEvaluatePost(
      new NextRequest("http://localhost:3000/api/care/evaluate", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.40" },
        body: JSON.stringify({
          email: "family@example.com",
          situation: "My father passed away in Florida and left bank accounts in two states.",
          termsAccepted: true,
          aiDraftingApproved: false,
        }),
      }),
    );
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get("cache-control")).toBe("private, no-store");
    expect(badRes.headers.get("cdn-cache-control")).toBe("no-store");

    const { sentRawMessages } = mockGmailFetch();
    const okRes = await careEvaluatePost(
      new NextRequest("http://localhost:3000/api/care/evaluate", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.41" },
        body: JSON.stringify({
          email: "family@example.com",
          countries: "United States — SecretCountryNote98765",
          situationType: "after_death",
          situation:
            "My father passed away in Florida last week. UniqueSecretNarrative12345 about his estate.",
          currency: "usd",
          sourceSlug: "us-bereavement-checklist",
          termsAccepted: true,
          aiDraftingApproved: true,
        }),
      }),
    );

    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("cache-control")).toBe("private, no-store");
    const json = (await okRes.json()) as { ok: boolean; caseRef: string };
    expect(json.ok).toBe(true);
    expect(json.caseRef).toMatch(/^CC-\d{4}-[0-9A-F]{4}$/);

    // Message 1 went directly to care@clarvia.org with Reply-To set to user
    expect(sentRawMessages.length).toBeGreaterThanOrEqual(2);
    expect(sentRawMessages[0]).toContain("To: care@clarvia.org");
    expect(sentRawMessages[0]).toContain("Reply-To: family@example.com");

    // Operational alert persisted to contact.json must contain ZERO sensitive narrative, user email, or free-text countries
    const contactJson = fs.readFileSync(
      path.join(tmpDir, ".data", "contact.json"),
      "utf-8",
    );
    expect(contactJson).toContain(json.caseRef);
    expect(contactJson).toContain("care_ops_alert");
    expect(contactJson).not.toContain("UniqueSecretNarrative12345");
    expect(contactJson).not.toContain("SecretCountryNote98765");
    expect(contactJson).not.toContain("family@example.com");
  });

  it("validates consents on /api/care/checkout, tags Account 7050 without VAT, and verifies GET non-PII session status", async () => {
    const createMock = vi.fn().mockResolvedValue({
      id: "cs_test_care_1",
      url: "https://checkout.stripe.com/c/pay/cs_test_care_1",
    });
    const retrieveMock = vi.fn().mockResolvedValue({
      id: "cs_test_care_1",
      payment_status: "paid",
      status: "complete",
      amount_total: 15900,
      currency: "usd",
      metadata: { program: CARE_PROGRAM_ID },
    });

    vi.spyOn(stripeModule, "getStripe").mockReturnValue({
      checkout: {
        sessions: {
          create: createMock,
          retrieve: retrieveMock,
        },
      },
    } as unknown as Stripe);

    const missingConsent = await careCheckoutPost(
      new NextRequest("http://localhost:3000/api/care/checkout", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.42" },
        body: JSON.stringify({
          currency: "usd",
          termsAndWithdrawalAccepted: false,
          aiDraftingApproved: true,
        }),
      }),
    );
    expect(missingConsent.status).toBe(400);

    const okRes = await careCheckoutPost(
      new NextRequest("http://localhost:3000/api/care/checkout", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.43" },
        body: JSON.stringify({
          currency: "usd",
          entryPath: "direct",
          sourceSlug: "us-bereavement-checklist",
          termsAndWithdrawalAccepted: true,
          aiDraftingApproved: true,
        }),
      }),
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("cache-control")).toBe("private, no-store");
    expect(createMock).toHaveBeenCalledTimes(1);

    const createArgs = createMock.mock.calls[0][0] as Stripe.Checkout.SessionCreateParams;
    expect(createArgs.mode).toBe("subscription");
    expect(createArgs.metadata?.program).toBe(CARE_PROGRAM_ID);
    expect(createArgs.metadata?.accounting_code).toBe(CARE_ACCOUNTING_CODE);
    expect(createArgs.metadata?.terms_version).toBe("clarvia-care-terms-v2");
    expect(createArgs.metadata?.immediate_start_requested).toBeUndefined();
    expect(createArgs.automatic_tax).toBeUndefined();
    expect(createArgs.subscription_data?.invoice_settings?.footer).toBe(
      CARE_INVOICE_FOOTER,
    );
    expect(createArgs.subscription_data?.invoice_settings?.footer).toContain(
      "R.C.S. Luxembourg F15680",
    );
    expect(createArgs.subscription_data?.invoice_settings?.footer).toContain(
      "Article 57bis",
    );
    expect(createArgs.line_items?.[0]?.price_data?.unit_amount).toBe(15900);
    expect(createArgs.line_items?.[0]?.price_data?.currency).toBe("usd");

    // Operational capacity pause switch blocks POST checkout (503) while keeping GET confirmation open
    vi.stubEnv("CARE_ENROLLMENT_PAUSED", "true");
    const pausedPost = await careCheckoutPost(
      new NextRequest("http://localhost:3000/api/care/checkout", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.48" },
        body: JSON.stringify({
          currency: "usd",
          entryPath: "direct",
          termsAndWithdrawalAccepted: true,
          aiDraftingApproved: true,
        }),
      }),
    );
    expect(pausedPost.status).toBe(503);
    expect(pausedPost.headers.get("cache-control")).toBe("private, no-store");
    expect(createMock).toHaveBeenCalledTimes(1);

    const verifyRes = await careCheckoutGet(
      new NextRequest(
        "http://localhost:3000/api/care/checkout?session_id=cs_test_care_1",
        { headers: { "x-forwarded-for": "198.51.100.44" } },
      ),
    );
    expect(verifyRes.status).toBe(200);
    vi.stubEnv("CARE_ENROLLMENT_PAUSED", "");
    const verifyJson = (await verifyRes.json()) as Record<string, unknown>;
    expect(verifyJson).toMatchObject({
      payment_status: "paid",
      amount: 159,
      currency: "USD",
      portal_url: "https://billing.stripe.com/p/login/test_123",
    });
    expect(verifyJson.email).toBeUndefined();

    // Non-care session returns 404
    retrieveMock.mockResolvedValueOnce({
      id: "cs_test_donation_1",
      metadata: { program: "associate_membership" },
    });
    const wrongProgram = await careCheckoutGet(
      new NextRequest(
        "http://localhost:3000/api/care/checkout?session_id=cs_test_donation_1",
        { headers: { "x-forwarded-for": "198.51.100.45" } },
      ),
    );
    expect(wrongProgram.status).toBe(404);
  });

  it("sends immediate UTC-timestamped receipt email on /api/care/withdraw and lean alert to contact@", async () => {
    const { sentRawMessages } = mockGmailFetch();
    const res = await careWithdrawPost(
      new NextRequest("http://localhost:3000/api/care/withdraw", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.46" },
        body: JSON.stringify({
          email: "subscriber@example.com",
          customerReference:
            '<img src=x onerror=alert(1)> https://evil.example/pay?x=1&y=2 "https://evil2.example" https://. javascript:alert(1)',
          confirmed: true,
        }),
      }),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const json = (await res.json()) as {
      ok: boolean;
      withdrawalRef: string;
      receivedAtUtc: string;
    };
    expect(json.ok).toBe(true);
    expect(json.withdrawalRef).toMatch(/^CW-\d{4}-[0-9A-F]{4}$/);
    expect(Date.parse(json.receivedAtUtc)).not.toBeNaN();

    // Ops-first ordering prevents split-brain: care@ ops notice -> user receipt -> contact@ lean alert
    expect(sentRawMessages.length).toBeGreaterThanOrEqual(3);
    expect(sentRawMessages[0]).toContain("To: care@clarvia.org");
    expect(sentRawMessages[0]).toContain("Reply-To: subscriber@example.com");
    expect(sentRawMessages[1]).toContain("To: subscriber@example.com");
    expect(sentRawMessages[1]).toContain("From: \"Clarvia Care\" <care@clarvia.org>");
    const withdrawParts = decodeMimeParts(sentRawMessages[1]);
    expect(withdrawParts.text).toContain("46, Rue de la Lavande, L-1923 Luxembourg\r\nR.C.S. Luxembourg F15680");
    expect(withdrawParts.text).toContain("Terms: https://clarvia.org/en/care/terms\r\nPrivacy: https://clarvia.org/en/privacy");
    expect(withdrawParts.text).not.toMatch(/Article 57bis|VAT/i);
    expect(withdrawParts.html).toContain("max-width:560px");
    expect(withdrawParts.html).toContain("<b>Clarvia Care</b>");
    expect(withdrawParts.html).toContain("R.C.S. Luxembourg F15680");
    expect(withdrawParts.html).toContain('href="https://clarvia.org/en/care/terms"');
    expect(withdrawParts.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(withdrawParts.html).toContain("https://evil.example/pay?x=1&amp;y=2");
    expect(withdrawParts.html).not.toContain('href="https://evil');
    expect(withdrawParts.html).not.toContain('href="https://"');
    expect(withdrawParts.html).not.toContain("<img ");
    expect(withdrawParts.html).not.toMatch(/Article 57bis|VAT/i);
    expect(withdrawParts.text).not.toContain("—");
    expect(withdrawParts.html).not.toContain("—");
    expect(sentRawMessages[1]).not.toContain("=?UTF-8?B?");
  });

  it("blocks user withdrawal receipt if ops delivery to care@ fails (no split-brain)", async () => {
    const sentTo: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(
          JSON.stringify({ access_token: "test-token", expires_in: 3600 }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("/messages/send")) {
        const parsed = JSON.parse(String(init?.body || "{}")) as { raw?: string };
        if (parsed.raw) sentTo.push(decodeGmailRawBody(parsed.raw));
        return new Response("gmail unavailable", { status: 503 });
      }
      return new Response("not mocked", { status: 404 });
    });

    const res = await careWithdrawPost(
      new NextRequest("http://localhost:3000/api/care/withdraw", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.47",
        },
        body: JSON.stringify({
          email: "subscriber@example.com",
          confirmed: true,
        }),
      }),
    );

    expect(res.status).toBe(503);
    expect(sentTo.length).toBeGreaterThanOrEqual(1);
    expect(sentTo.every((msg) => /^To: care@clarvia\.org\r?$/m.test(msg))).toBe(
      true,
    );
    expect(
      sentTo.some((msg) => /^To: subscriber@example\.com\r?$/m.test(msg)),
    ).toBe(false);
  });

  it("dispatches Stripe lifecycle notifications accurately (paid welcome, unpaid skip, scheduled cancel, resume, period-end delete)", async () => {
    const { sentRawMessages } = mockGmailFetch();
    const fakeStripe = {
      customers: {
        retrieve: vi.fn().mockResolvedValue({
          id: "cus_123",
          email: "member@example.com",
        }),
      },
    } as unknown as Stripe;

    // 1. Unpaid checkout.session.completed must NOT send welcome email yet
    const unpaidRes = await dispatchCareStripeNotification(
      {
        id: "evt_1",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_unpaid",
            payment_status: "unpaid",
            metadata: { program: CARE_PROGRAM_ID },
            customer_details: { email: "member@example.com" },
          },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      { dataDir: tmpDir },
    );
    expect(unpaidRes).toEqual({ handled: false, action: "awaiting_async_payment" });
    expect(sentRawMessages).toHaveLength(0);

    // 2. Paid checkout.session.completed sends Welcome Email + internal care@ + lean contact@ alert
    const paidRes = await dispatchCareStripeNotification(
      {
        id: "evt_2",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_paid",
            payment_status: "paid",
            currency: "eur",
            amount_total: 14900,
            subscription: "sub_care_1",
            metadata: { program: CARE_PROGRAM_ID },
            customer_details: {
              email: "member@example.com",
              name: "Alex <Test> https://evil.example/phish",
            },
          },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      {
        dataDir: tmpDir,
        env: {
          ...process.env,
          STRIPE_CARE_PORTAL_URL:
            "https://billing.stripe.com/p/login/test_123?prefilled=1&lang=en",
        },
      },
    );
    expect(paidRes).toEqual({ handled: true, action: "welcome_sent" });
    expect(sentRawMessages[0]).toContain("To: member@example.com");
    expect(sentRawMessages[0]).toContain("From: \"Clarvia Care\" <care@clarvia.org>");
    const welcomeParts = decodeMimeParts(sentRawMessages[0]);
    expect(welcomeParts.text).toContain("46, Rue de la Lavande, L-1923 Luxembourg\r\nR.C.S. Luxembourg F15680");
    expect(welcomeParts.text).toContain("Terms: https://clarvia.org/en/care/terms\r\nPrivacy: https://clarvia.org/en/privacy");
    expect(welcomeParts.text).not.toMatch(/Article 57bis|VAT/i);
    expect(welcomeParts.html).toContain("Hello Alex &lt;Test&gt; https://evil.example/phish,");
    expect(welcomeParts.html).not.toContain("<Test>");
    expect(welcomeParts.html).not.toContain('href="https://evil.example');
    expect(welcomeParts.html).toContain("<ul ");
    expect(welcomeParts.html).toContain("max-width:560px");
    expect(welcomeParts.html).toContain("overflow-wrap:anywhere;word-break:break-word");
    expect(welcomeParts.html).toContain("R.C.S. Luxembourg F15680");
    expect(welcomeParts.html).toContain(
      'href="https://billing.stripe.com/p/login/test_123?prefilled=1&amp;lang=en"',
    );
    expect(welcomeParts.html).toContain('href="https://clarvia.org/en/care/terms"');
    expect(welcomeParts.html).not.toMatch(/Article 57bis|VAT/i);
    expect(welcomeParts.text).not.toContain("—");
    expect(welcomeParts.html).not.toContain("—");
    expect(sentRawMessages[0]).not.toContain("=?UTF-8?B?");

    // 2b. Paid welcome with STRIPE_CARE_PORTAL_URL unset omits Billing / cancel footer link and links withdraw URL
    const beforeNoPortalCount = sentRawMessages.length;
    const noPortalEnv = { ...process.env };
    delete noPortalEnv.STRIPE_CARE_PORTAL_URL;
    const noPortalRes = await dispatchCareStripeNotification(
      {
        id: "evt_2b",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_paid_noportal",
            payment_status: "paid",
            currency: "eur",
            amount_total: 14900,
            subscription: "sub_care_2",
            metadata: { program: CARE_PROGRAM_ID },
            customer_details: { email: "member@example.com", name: "Alex" },
          },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      { dataDir: tmpDir, env: noPortalEnv },
    );
    expect(noPortalRes).toEqual({ handled: true, action: "welcome_sent" });
    const noPortalParts = decodeMimeParts(sentRawMessages[beforeNoPortalCount]);
    expect(noPortalParts.text).not.toContain("Billing / cancel:");
    expect(noPortalParts.html).not.toContain("Billing / cancel");
    expect(noPortalParts.html).toContain('href="https://clarvia.org/en/care/withdraw"');

    // 3. Scheduled cancellation (subscription.updated cancel_at_period_end false -> true)
    const beforeCancelCount = sentRawMessages.length;
    const cancelSched = await dispatchCareStripeNotification(
      {
        id: "evt_3",
        type: "customer.subscription.updated",
        data: {
          object: {
            id: "sub_care_1",
            customer: "cus_123",
            cancel_at_period_end: true,
            metadata: { program: CARE_PROGRAM_ID },
            items: { data: [{ current_period_end: 1798761600 }] },
          },
          previous_attributes: { cancel_at_period_end: false },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      { dataDir: tmpDir },
    );
    expect(cancelSched).toEqual({
      handled: true,
      action: "cancellation_scheduled_sent",
    });
    expect(sentRawMessages.length).toBe(beforeCancelCount + 2);
    expect(sentRawMessages[beforeCancelCount]).toContain("To: member@example.com");
    const cancelParts = decodeMimeParts(sentRawMessages[beforeCancelCount]);
    expect(cancelParts.text).toContain("R.C.S. Luxembourg F15680");
    expect(cancelParts.text).not.toMatch(/Article 57bis|VAT/i);
    expect(cancelParts.html).toContain("max-width:560px");
    expect(cancelParts.html).toContain("R.C.S. Luxembourg F15680");
    expect(cancelParts.html).not.toMatch(/Article 57bis|VAT/i);
    expect(cancelParts.text).not.toContain("—");
    expect(cancelParts.html).not.toContain("—");
    expect(sentRawMessages[beforeCancelCount]).not.toContain("=?UTF-8?B?");

    // 4. Period-end deletion (subscription.deleted)
    const beforeEndCount = sentRawMessages.length;
    const deletedRes = await dispatchCareStripeNotification(
      {
        id: "evt_4",
        type: "customer.subscription.deleted",
        data: {
          object: {
            id: "sub_care_1",
            customer: "cus_123",
            ended_at: 1798761600,
            metadata: { program: CARE_PROGRAM_ID },
          },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      { dataDir: tmpDir },
    );
    expect(deletedRes).toEqual({
      handled: true,
      action: "subscription_ended_sent",
    });
    expect(sentRawMessages.length).toBe(beforeEndCount + 2);
    const endedParts = decodeMimeParts(sentRawMessages[beforeEndCount]);
    expect(endedParts.text).toContain("R.C.S. Luxembourg F15680");
    expect(endedParts.text).not.toMatch(/Article 57bis|VAT/i);
    expect(endedParts.html).toContain("max-width:560px");
    expect(endedParts.html).toContain("R.C.S. Luxembourg F15680");
    expect(endedParts.html).not.toMatch(/Article 57bis|VAT/i);
    expect(endedParts.text).not.toContain("—");
    expect(endedParts.html).not.toContain("—");
    expect(sentRawMessages[beforeEndCount]).not.toContain("=?UTF-8?B?");

    // 5. Non-care subscription ignored
    const ignored = await dispatchCareStripeNotification(
      {
        id: "evt_5",
        type: "customer.subscription.deleted",
        data: {
          object: {
            id: "sub_patron_1",
            customer: "cus_123",
            metadata: { program: "associate_membership" },
          },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      { dataDir: tmpDir },
    );
    expect(ignored).toEqual({ handled: false, action: "not_care_program" });

    // 6. Never-paid incomplete_expired subscription deletion must NOT send "ended" email
    const beforeIncompleteCount = sentRawMessages.length;
    const incompleteRes = await dispatchCareStripeNotification(
      {
        id: "evt_6",
        type: "customer.subscription.deleted",
        data: {
          object: {
            id: "sub_never_paid",
            customer: "cus_123",
            status: "incomplete_expired",
            metadata: { program: CARE_PROGRAM_ID },
          },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      { dataDir: tmpDir },
    );
    expect(incompleteRes).toEqual({
      handled: false,
      action: "incomplete_expired_ignored",
    });
    expect(sentRawMessages.length).toBe(beforeIncompleteCount);

    // 7. Scheduled cancellation undone (true -> false) notifies care@ ops
    const beforeResumeCount = sentRawMessages.length;
    const resumedRes = await dispatchCareStripeNotification(
      {
        id: "evt_7",
        type: "customer.subscription.updated",
        data: {
          object: {
            id: "sub_care_1",
            customer: "cus_123",
            cancel_at_period_end: false,
            metadata: { program: CARE_PROGRAM_ID },
          },
          previous_attributes: { cancel_at_period_end: true },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      { dataDir: tmpDir },
    );
    expect(resumedRes).toEqual({
      handled: true,
      action: "cancellation_undone_noted",
    });
    expect(sentRawMessages.length).toBe(beforeResumeCount + 1);
  });

  it("persists a durable non-PII care_ops_alert fallback when Stripe email delivery fails", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(
          JSON.stringify({ access_token: "test-token", expires_in: 3600 }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("gmail down", { status: 503 });
    });

    const fakeStripe = {} as unknown as Stripe;
    const res = await dispatchCareStripeNotification(
      {
        id: "evt_fail_1",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_fail_1",
            payment_status: "paid",
            currency: "eur",
            amount_total: 14900,
            subscription: "sub_fail_1",
            metadata: { program: CARE_PROGRAM_ID },
            customer_details: { email: "private-user@example.com", name: "SecretName" },
          },
        },
      } as unknown as Stripe.Event,
      fakeStripe,
      { dataDir: tmpDir },
    );

    expect(res).toEqual({
      handled: false,
      action: "delivery_failed_alert_enqueued",
    });

    const contactJson = fs.readFileSync(
      path.join(tmpDir, "contact.json"),
      "utf-8",
    );
    expect(contactJson).toContain("evt_fail_1");
    expect(contactJson).toContain("cs_fail_1");
    expect(contactJson).toContain("care_ops_alert");
    expect(contactJson).not.toContain("private-user@example.com");
    expect(contactJson).not.toContain("SecretName");
  });
});

describe("Clarvia Care PII-free analytics and SSR compliance", () => {
  it("strips sensitive Stripe and identity query params from GA4 page_view paths and locations", () => {
    expect(
      sanitizeAnalyticsPath(
        "/en/care?subscribed=true&session_id=cs_live_secret123&email=user@example.com&token=tok_1&currency=usd",
      ),
    ).toBe("/en/care?subscribed=true&currency=usd");
    expect(
      sanitizeAnalyticsLocation(
        "https://clarvia.org/en/care?subscribed=true&session_id=cs_live_secret123&payment_intent=pi_123&payment_intent_client_secret=sec_1",
      ),
    ).toBe("https://clarvia.org/en/care?subscribed=true");

    const gtagCalls: unknown[][] = [];
    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;
    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      dataLayer: [],
      gtag: (...args: unknown[]) => gtagCalls.push(args),
      location: {
        href: "https://clarvia.org/en/care?subscribed=true&session_id=cs_live_secret123",
      },
    };
    (globalThis as unknown as { document: Record<string, unknown> }).document = {
      title: "Clarvia Care",
    };

    try {
      trackPageView("/en/care?subscribed=true&session_id=cs_live_secret123");
      const serialized = JSON.stringify(gtagCalls);
      expect(serialized).toContain("page_view");
      expect(serialized).toContain("https://clarvia.org/en/care?subscribed=true");
      expect(serialized).not.toContain("page_path");
      expect(serialized).not.toContain("cs_live_secret123");
      expect(serialized).not.toContain("session_id");
    } finally {
      (globalThis as unknown as { window: unknown }).window = originalWindow;
      (globalThis as unknown as { document: unknown }).document = originalDocument;
    }
  });

  it("emits strictly coarse, PII-free GA4 event payloads", async () => {
    const gtagCalls: unknown[][] = [];
    const originalWindow = globalThis.window;
    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      dataLayer: [],
      gtag: (...args: unknown[]) => gtagCalls.push(args),
    };

    try {
      trackCareCardClick({
        source_surface: "guide_post_checklist",
        guide_slug: "us-bereavement-checklist",
        currency: "usd",
      });
      trackCareEvalSubmit({
        situation_type: "after_death",
        currency: "usd",
        guide_slug: "us-bereavement-checklist",
      });
      await trackCareCheckoutStart({
        currency: "usd",
        value: 159,
        entry_path: "direct",
      });
      trackCareSubscribed({ currency: "usd", value: 159 });

      const serialized = JSON.stringify(gtagCalls);
      expect(serialized).toContain("care_card_click");
      expect(serialized).toContain("care_eval_submit");
      expect(serialized).toContain("care_checkout_start");
      expect(serialized).toContain("care_subscribed");
      expect(serialized).not.toContain("session_id");
      expect(serialized).not.toContain("case_ref");
      expect(serialized).not.toContain("email");
    } finally {
      (globalThis as unknown as { window: unknown }).window = originalWindow;
    }
  });

  it("renders /en/care, /en/care/terms, /en/care/withdraw, and GuideCareCard with zero exposed emails and compliant copy", async () => {
    const [careHtml, clientHtml, termsHtml, withdrawHtml, withdrawFormHtml] = [
      renderToStaticMarkup(await CarePage({ params: Promise.resolve({ lang: "en" }) })),
      renderToStaticMarkup(createElement(CarePageClient)),
      renderToStaticMarkup(await CareTermsPage({ params: Promise.resolve({ lang: "en" }) })),
      renderToStaticMarkup(await CareWithdrawPage({ params: Promise.resolve({ lang: "en" }) })),
      renderToStaticMarkup(createElement(WithdrawClient)),
    ];
    const cardHtml = renderToStaticMarkup(
      createElement(GuideCareCard, {
        guide: {
          slug: "us-bereavement-checklist",
          countryOfDeathCode: "US",
          citizenshipCountryCode: "US",
        },
      }),
    );

    const careMeta = await generateCareMetadata({
      params: Promise.resolve({ lang: "en" }),
    });
    expect(typeof careMeta.description).toBe("string");
    expect(String(careMeta.description).length).toBeLessThanOrEqual(158);
    expect(String(careMeta.title)).not.toContain("—");

    const termsMeta = await generateCareTermsMetadata({
      params: Promise.resolve({ lang: "en" }),
    });
    expect(String(termsMeta.title)).not.toContain("—");

    const withdrawMeta = await generateWithdrawMetadata({
      params: Promise.resolve({ lang: "en" }),
    });
    expect(withdrawMeta.robots).toEqual({ index: false, follow: true });
    expect(String(withdrawMeta.title)).not.toContain("—");

    for (const spec of Object.values(CARE_PRICING)) {
      expect(spec.label).not.toContain("—");
    }

    // Default Header renders locale pills; English-only Care pages omit them
    const defaultHeaderHtml = renderToStaticMarkup(createElement(Header, { lang: "en" }));
    expect(defaultHeaderHtml).toContain('aria-label="Switch to FR"');
    expect(defaultHeaderHtml).toContain('aria-label="Switch to DE"');
    expect(defaultHeaderHtml).toContain('aria-label="Switch to LU"');

    for (const [label, html] of [
      ["/en/care", careHtml],
      ["/en/care/terms", termsHtml],
      ["/en/care/withdraw", withdrawHtml],
    ] as const) {
      expect(html, `${label} hides locale switcher`).not.toContain("Switch to FR");
      expect(html, `${label} hides locale switcher`).not.toContain("Switch to DE");
      expect(html, `${label} hides locale switcher`).not.toContain("Switch to LU");
      expect(html, `${label} hides locale switcher`).not.toContain("Switch to EN");
      expect(html, `${label} keeps home link`).toContain('aria-label="Clarvia home"');
      expect(html, `${label} keeps Ask Clarvia`).toContain("Ask Clarvia");
    }

    for (const [label, html] of [
      ["/en/care", careHtml],
      ["CarePageClient", clientHtml],
      ["/en/care/terms", termsHtml],
      ["/en/care/withdraw", withdrawHtml],
      ["WithdrawClient", withdrawFormHtml],
      ["GuideCareCard", cardHtml],
    ] as const) {
      expect(html, `${label} must never publish email`).not.toMatch(/@clarvia\./i);
      expect(html, `${label} must never have mailto`).not.toMatch(/mailto:/i);
      expect(html, `${label} must not promise forever`).not.toMatch(/\bforever\b/i);
      expect(html, `${label} must not claim 100% of fees`).not.toMatch(/100% of fees/i);
      expect(html, `${label} must not claim 1-click cancel`).not.toMatch(/1-click/i);
      expect(html, `${label} must not mention internal tooling`).not.toMatch(/antigravity/i);
      expect(html, `${label} must not invite unlimited requests`).not.toMatch(/whatever comes your way/i);
      expect(html, `${label} must not say nothing distributed to founders`).not.toMatch(/nothing is distributed to founders/i);
      expect(html, `${label} must not contain em-dashes`).not.toContain("—");
      expect(html, `${label} must not contain 30-day inactivity retention`).not.toMatch(/inactive for 30 days/i);
    }

    // Verify EN/FR/DE privacy policies match the unified quarterly deletion wording with no 30-day eval threshold
    for (const lang of ["en", "fr", "de"] as const) {
      const careParagraphs = privacyCookiePolicy[lang].sections[4].body
        .filter((p) => p.includes("Clarvia Care"))
        .join("\n");
      expect(careParagraphs, `${lang} privacy Care paragraphs`).not.toContain("—");
      expect(careParagraphs, `${lang} privacy Care 30-day`).not.toMatch(
        /30 days|30 jours|30 Tagen/i,
      );
    }
    expect(careHtml).toContain("evaluations that do not convert");
    expect(termsHtml).toContain("evaluations that do not convert");

    expect(careHtml).not.toMatch(/on your behalf/i);
    expect(careHtml).not.toMatch(/spend less on billable/i);
    expect(careHtml).not.toMatch(/is out of reach/i);
    expect(careHtml).not.toMatch(/frontier artificial/i);
    expect(careHtml).not.toMatch(/proportional amount|immediate-start/i);
    expect(termsHtml).not.toMatch(/proportionate to the work already performed/i);
    expect(cardHtml).not.toMatch(/on your behalf/i);
    expect(careHtml).toContain("<h1");
    expect(careHtml).toContain("Clarvia has your back. For as long as it takes.");
    expect(careHtml).toContain("LimitedAvailability");
    expect(careHtml).toContain("€149/month");
    expect(careHtml).toContain("seriously ill or has died");
    expect(careHtml).toContain("start from scratch every time");
    expect(careHtml).toContain("What might that look like?");
    expect(careHtml).toContain("<details");
    expect(careHtml).toContain("make the most of your time with a professional");
    expect(careHtml).toContain("Prefer to handle things yourself?");
    expect(careHtml).toContain("I agree that Clarvia Care may use third-party AI tools under their standard terms to assist our team.");
    expect(careHtml).toContain("within 14 days for a full refund");
    expect(termsHtml).toContain("receive a full refund");
    expect(termsHtml).toContain("Every substantive outgoing reply is reviewed by our team before sending.");
    expect(clientHtml).toContain("Clarvia has your back. For as long as it takes.");
    expect(clientHtml).toContain("Clarvia is a small Luxembourg nonprofit");
    expect(clientHtml).toContain("R.C.S. Luxembourg F15680");
    expect(clientHtml).toContain("Any surplus is reinvested entirely");
    expect(clientHtml).toContain("€149/month");
    expect(clientHtml).toContain('aria-invalid="false"');
    expect(clientHtml).not.toContain('aria-invalid="true"');
    expect(clientHtml).toContain('href="/en/care/withdraw"');
    expect(cardHtml).toContain("$159/month");
    expect(cardHtml).toContain("Clarvia has your back. For as long as it takes.");
    expect(cardHtml).toContain("R.C.S. Luxembourg F15680");
    expect(termsHtml).toContain("Clarvia Care Service Terms");
    expect(termsHtml).toContain("clarvia-care-terms-v2");
    expect(termsHtml).toContain("R.C.S. Luxembourg F15680");
    expect(termsHtml).toContain("Article 57bis");
    expect(termsHtml).toContain("attorney-client, fiduciary, agency");
    expect(withdrawFormHtml).toContain("Review withdrawal");

    // Verify all 4 CareSuccessBanner states contain no unbounded-intake wording
    for (const banner of [
      resolveBannerCopy(
        { payment_status: "paid", status: "complete", amount: 149, currency: "EUR", portal_url: null },
        true,
      ),
      resolveBannerCopy(
        { payment_status: "unpaid", status: "open", amount: 149, currency: "EUR", portal_url: null },
        true,
      ),
      resolveBannerCopy(null, true),
      resolveBannerCopy(null, false),
    ]) {
      expect(banner.heading).not.toContain("—");
      expect(banner.body).not.toContain("—");
      expect(banner.body).not.toMatch(/whatever comes your way/i);
      expect(banner.body).not.toMatch(/on your behalf/i);
    }

    // Verify paused enrollment UI & JSON-LD OutOfStock state
    vi.stubEnv("CARE_ENROLLMENT_PAUSED", "true");
    try {
      const pausedCareHtml = renderToStaticMarkup(
        await CarePage({ params: Promise.resolve({ lang: "en" }) }),
      );
      expect(pausedCareHtml).toContain("https://schema.org/OutOfStock");
      expect(pausedCareHtml).toContain("Direct subscriptions are temporarily paused");
      expect(pausedCareHtml).not.toContain("Subscribe (");
      expect(pausedCareHtml).not.toContain("—");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
