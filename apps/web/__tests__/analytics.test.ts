import fs from "node:fs";
import path from "node:path";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { classifyGuideOutboundAnchor } from "@/components/GuideOutboundTracker";
import OfficialSourceLink, { isExternalOfficialUrl } from "@/components/OfficialSourceLink";
import {
  buildSanitizedPageLocation,
  CHECKOUT_BEACON_TIMEOUT_MS,
  DEFAULT_ADS_MEMBERSHIP_CHECKOUT_CONVERSION,
  DEFAULT_ADS_MEMBERSHIP_PAID_CONVERSION,
  EEA_UK_CH_REGIONS,
  GA_MEASUREMENT_ID,
  googleTagBootstrapScript,
  sanitizeAdsConversion,
  sanitizeAdsId,
  sanitizeAnalyticsPath,
  trackAskSubmitted,
  trackBeginCheckout,
  trackDonationComplete,
  trackGuideShareCopy,
  trackMembershipComplete,
  trackMembershipCtaClick,
  trackMembershipFormInteract,
  trackMembershipSepaExpand,
  trackOfficialSourceClick,
  trackPageView,
} from "@/lib/analytics";
import { CONSENT_STORAGE_KEY, CONSENT_VERSION } from "@/lib/consent";

function installWindow(gtag: (...args: unknown[]) => void) {
  vi.stubGlobal("window", {
    gtag,
    dataLayer: [] as unknown[],
    location: { href: "https://clarvia.org/en" },
  });
  vi.stubGlobal("document", { title: "Clarvia" });
}

describe("Google Ads / GA4 helpers", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("accepts only well-formed Ads IDs and conversion send_to values", () => {
    expect(sanitizeAdsId("AW-123456789")).toBe("AW-123456789");
    expect(sanitizeAdsId(" AW-1 ")).toBe("AW-1");
    expect(sanitizeAdsId("G-K67M5B4932")).toBeUndefined();
    expect(sanitizeAdsId("AW-123';alert(1)//")).toBeUndefined();
    expect(sanitizeAdsConversion("AW-123456789/AbC_dEf-12")).toBe("AW-123456789/AbC_dEf-12");
    expect(sanitizeAdsConversion("AW-123456789")).toBeUndefined();
  });

  it("bootstraps regional Consent Mode v2 without ad personalization, with page_view off", () => {
    const script = googleTagBootstrapScript({ adsId: "AW-999" });
    expect(script).toContain(GA_MEASUREMENT_ID);
    expect(script).toContain(CONSENT_STORAGE_KEY);
    expect(script).toContain(CONSENT_VERSION);
    expect(script).toContain("send_page_view:false");
    expect(script).toContain("url_passthrough");
    expect(script).toContain("ad_personalization:'denied'");
    expect(script).not.toMatch(/ad_personalization:'granted'/);
    expect(script).not.toMatch(/personalization_storage:'granted'/);
    expect(script).toContain(JSON.stringify(EEA_UK_CH_REGIONS));
    expect(script).toContain("gtag('config','AW-999',{send_page_view:false})");
  });

  it("applies EEA denied default and non-EEA measurement granted default when executed", () => {
    const dataLayer: unknown[][] = [];
    const store = new Map<string, string>();
    const fn = new Function(
      "window",
      "localStorage",
      googleTagBootstrapScript({ adsId: "AW-18472344537" })
    );
    const win: Record<string, unknown> = { dataLayer };
    fn(win, {
      getItem: (k: string) => store.get(k) ?? null,
    });
    const consentDefaults = dataLayer
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
      .filter((args) => args[0] === "consent" && args[1] === "default");
    expect(consentDefaults).toHaveLength(2);
    expect(consentDefaults[0][2]).toMatchObject({
      ad_storage: "denied",
      analytics_storage: "denied",
      ad_personalization: "denied",
      region: EEA_UK_CH_REGIONS,
    });
    expect(consentDefaults[1][2]).toMatchObject({
      ad_storage: "granted",
      ad_user_data: "granted",
      analytics_storage: "granted",
      ad_personalization: "denied",
      personalization_storage: "denied",
    });
  });

  it("omits an invalid Ads ID from the bootstrap script", () => {
    const script = googleTagBootstrapScript({ adsId: "AW-1</script><script>alert(1)" });
    expect(script).not.toContain("alert(1)");
    expect(script).not.toContain("gtag('config','AW-");
  });

  it("emits a sanitized initial page_view from the bootstrap script on DOMContentLoaded without duplicating if already sent", () => {
    const dataLayer: unknown[][] = [];
    const listeners = new Map<string, () => void>();
    const doc = {
      readyState: "loading",
      title: "Clarvia Guide",
      addEventListener: (ev: string, cb: () => void) => {
        listeners.set(ev, cb);
      },
    };
    const win: Record<string, unknown> = {
      dataLayer,
      location: {
        href: "https://clarvia.org/es/guide/peru-bereavement-checklist?Session_Id=cs_secret&TOKEN=tok_1&Email=a@b.com&utm_source=google",
        pathname: "/es/guide/peru-bereavement-checklist",
      },
    };
    const fn = new Function(
      "window",
      "document",
      "localStorage",
      googleTagBootstrapScript({ adsId: "AW-18472344537" }),
    );
    fn(win, doc, { getItem: () => null });

    expect(listeners.has("DOMContentLoaded")).toBe(true);
    expect(win.__clarviaInitialPvDone).toBeUndefined();
    listeners.get("DOMContentLoaded")!();

    expect(win.__clarviaInitialPvDone).toBe(true);
    expect(win.__clarviaInitialPvPath).toBe(
      sanitizeAnalyticsPath(
        "/es/guide/peru-bereavement-checklist?Session_Id=cs_secret&TOKEN=tok_1&Email=a@b.com&utm_source=google",
      ),
    );
    expect(win.__clarviaInitialPvPath).toBe(
      "/es/guide/peru-bereavement-checklist?utm_source=google",
    );
    expect(win.__clarviaLastPvLocation).toBe(
      "https://clarvia.org/es/guide/peru-bereavement-checklist?utm_source=google",
    );
    const pvEvents = dataLayer
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
      .filter((args) => args[0] === "event" && args[1] === "page_view");
    expect(pvEvents).toHaveLength(1);
    expect(pvEvents[0][2]).toEqual({
      page_location:
        "https://clarvia.org/es/guide/peru-bereavement-checklist?utm_source=google",
      page_title: "Clarvia Guide",
    });
    expect(pvEvents[0][2]).not.toHaveProperty("page_path");

    // If React already claimed the initial page_view before DOMContentLoaded, callback must not double-fire
    const dataLayer2: unknown[][] = [];
    const listeners2 = new Map<string, () => void>();
    const win2: Record<string, unknown> = {
      dataLayer: dataLayer2,
      location: {
        href: "https://clarvia.org/en/guidance",
        pathname: "/en/guidance",
      },
    };
    fn(
      win2,
      {
        readyState: "loading",
        title: "Guidance",
        addEventListener: (ev: string, cb: () => void) => listeners2.set(ev, cb),
      },
      { getItem: () => null },
    );
    win2.__clarviaInitialPvDone = true;
    listeners2.get("DOMContentLoaded")!();
    const pvEvents2 = dataLayer2
      .map((entry) => Array.from(entry as ArrayLike<unknown>))
      .filter((args) => args[0] === "event" && args[1] === "page_view");
    expect(pvEvents2).toHaveLength(0);
  });

  describe("event payloads", () => {
    let gtag: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;

    beforeEach(() => {
      gtag = vi.fn<(...args: unknown[]) => void>();
      installWindow(gtag);
    });

    it("fires generate_lead for Ask Clarvia, keeping ask_submitted as an extra event", () => {
      trackAskSubmitted({ source_page: "/en", language: "en" });
      expect(gtag).toHaveBeenCalledWith("event", "generate_lead", {
        lead_source: "ask_clarvia",
        source_page: "/en",
        language: "en",
      });
      expect(gtag).toHaveBeenCalledWith(
        "event",
        "ask_submitted",
        expect.objectContaining({ source_page: "/en" })
      );
      expect(gtag.mock.calls.some((call) => call[1] === "conversion")).toBe(false);
    });

    it("tags Luxembourgish Ask conversions as lb, not en", () => {
      trackAskSubmitted({ source_page: "/lu", language: "lb" });
      expect(gtag).toHaveBeenCalledWith("event", "generate_lead", {
        lead_source: "ask_clarvia",
        source_page: "/lu",
        language: "lb",
      });
    });

    it("includes partner ref and market on /ask submissions only as analytics fields", () => {
      trackAskSubmitted({
        source_page: "/ask",
        language: "fr",
        ref: "pallialux",
        market: "be",
      });
      expect(gtag).toHaveBeenCalledWith("event", "generate_lead", {
        lead_source: "ask_clarvia",
        source_page: "/ask",
        language: "fr",
        ref: "pallialux",
        market: "be",
      });
    });

    it("fires a Google Ads conversion for Ask when the env send_to is set", () => {
      vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_ASK_CONVERSION", "AW-111/asklabel");
      trackAskSubmitted({ source_page: "/fr" });
      expect(gtag).toHaveBeenCalledWith("event", "conversion", {
        send_to: "AW-111/asklabel",
      });
    });

    it("fires donate with transaction_id for completed Stripe donations", () => {
      trackDonationComplete({
        value: 25,
        currency: "eur",
        transaction_id: "cs_test_123",
      });
      expect(gtag).toHaveBeenCalledWith("event", "donate", {
        currency: "EUR",
        value: 25,
        transaction_id: "cs_test_123",
      });
      expect(gtag).toHaveBeenCalledWith(
        "event",
        "donation_complete",
        expect.objectContaining({ transaction_id: "cs_test_123", value: 25 })
      );
    });

    it("omits donate value when Stripe did not return an amount", () => {
      trackDonationComplete({
        value: null,
        currency: "EUR",
        transaction_id: "cs_test_empty",
      });
      expect(gtag).toHaveBeenCalledWith("event", "donate", {
        currency: "EUR",
        transaction_id: "cs_test_empty",
      });
    });

    it("fires begin_checkout before Stripe redirect", () => {
      trackBeginCheckout({
        value: 50,
        frequency: "onetime",
        landing_variant: "support",
      });
      expect(gtag).toHaveBeenCalledWith(
        "event",
        "begin_checkout",
        expect.objectContaining({
          currency: "EUR",
          value: 50,
          frequency: "onetime",
          landing_variant: "support",
        })
      );
      expect(gtag.mock.calls.some((call) => call[1] === "conversion")).toBe(false);
    });

    it("fires primary Google Ads checkout conversion strictly for associate_membership", () => {
      void trackBeginCheckout({
        value: 40,
        frequency: "monthly",
        landing_variant: "membership",
        item_category: "associate_membership",
      });
      expect(gtag).toHaveBeenCalledWith(
        "event",
        "begin_checkout",
        expect.objectContaining({
          currency: "EUR",
          value: 40,
          item_category: "associate_membership",
          frequency: "monthly",
          landing_variant: "membership",
        })
      );
      expect(gtag).toHaveBeenCalledWith("event", "conversion", {
        send_to: DEFAULT_ADS_MEMBERSHIP_CHECKOUT_CONVERSION,
        value: 40,
        currency: "EUR",
      });
    });

    it("waits CHECKOUT_BEACON_TIMEOUT_MS when window.gtag is present and resolves immediately when absent", async () => {
      vi.useFakeTimers();
      let timedOutResolved = false;
      const pending = trackBeginCheckout({
        value: 40,
        frequency: "monthly",
        landing_variant: "membership",
        item_category: "associate_membership",
      }).then(() => {
        timedOutResolved = true;
      });

      await vi.advanceTimersByTimeAsync(CHECKOUT_BEACON_TIMEOUT_MS - 1);
      expect(timedOutResolved).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await pending;
      expect(timedOutResolved).toBe(true);

      vi.useRealTimers();
      vi.stubGlobal("window", { dataLayer: [] as unknown[], location: { href: "https://clarvia.org/en" } });
      await expect(
        trackBeginCheckout({
          value: 40,
          frequency: "monthly",
          landing_variant: "membership",
          item_category: "associate_membership",
        })
      ).resolves.toBeUndefined();
    });

    it("fires membership_sepa_expand and primary Google Ads checkout conversion co-goal", () => {
      trackMembershipSepaExpand({
        value: 480,
        currency: "eur",
        language: "lb",
      });
      expect(gtag).toHaveBeenCalledWith("event", "membership_sepa_expand", {
        currency: "EUR",
        value: 480,
        item_category: "associate_membership",
        landing_variant: "membership",
        payment_method: "sepa",
        language: "lb",
      });
      expect(gtag).toHaveBeenCalledWith("event", "conversion", {
        send_to: DEFAULT_ADS_MEMBERSHIP_CHECKOUT_CONVERSION,
        currency: "EUR",
        value: 480,
      });
      expect(gtag.mock.calls.some((call) => call[1] === "begin_checkout")).toBe(false);
      expect(gtag.mock.calls.some((call) => call[1] === "purchase")).toBe(false);
    });

    it("allows overriding membership checkout conversion on SEPA expand and omits non-finite value", () => {
      vi.stubEnv(
        "NEXT_PUBLIC_GOOGLE_ADS_MEMBERSHIP_CHECKOUT_CONVERSION",
        "AW-999/customcheckout"
      );
      trackMembershipSepaExpand({ value: Number.NaN });
      expect(gtag).toHaveBeenCalledWith("event", "membership_sepa_expand", {
        currency: "EUR",
        item_category: "associate_membership",
        landing_variant: "membership",
        payment_method: "sepa",
      });
      expect(gtag).toHaveBeenCalledWith("event", "conversion", {
        send_to: "AW-999/customcheckout",
        currency: "EUR",
      });
    });

    it("fires purchase and secondary Google Ads paid conversion for completed associate membership", () => {
      trackMembershipComplete({
        value: 480,
        currency: "eur",
        transaction_id: "cs_mem_480",
      });
      expect(gtag).toHaveBeenCalledWith("event", "purchase", {
        currency: "EUR",
        value: 480,
        transaction_id: "cs_mem_480",
        item_category: "associate_membership",
      });
      expect(gtag).toHaveBeenCalledWith("event", "conversion", {
        send_to: DEFAULT_ADS_MEMBERSHIP_PAID_CONVERSION,
        currency: "EUR",
        value: 480,
        transaction_id: "cs_mem_480",
      });
      expect(gtag.mock.calls.some((call) => call[1] === "donate")).toBe(false);
      expect(gtag.mock.calls.some((call) => call[1] === "donation_complete")).toBe(false);
    });

    it("allows overriding membership Ads conversion via env and omits null value", () => {
      vi.stubEnv(
        "NEXT_PUBLIC_GOOGLE_ADS_MEMBERSHIP_PAID_CONVERSION",
        "AW-999/custommem"
      );
      trackMembershipComplete({
        value: null,
        currency: "EUR",
        transaction_id: "cs_mem_null",
      });
      expect(gtag).toHaveBeenCalledWith("event", "conversion", {
        send_to: "AW-999/custommem",
        currency: "EUR",
        transaction_id: "cs_mem_null",
      });
    });

    it("records client route page views using page_location without page_path duplication and scrubs page_referrer", () => {
      const loc = trackPageView("/en/ask/sent?lang=en&token=secret_tok");
      expect(loc).toBe("https://clarvia.org/en/ask/sent?lang=en");
      expect(gtag).toHaveBeenCalledWith("event", "page_view", {
        page_location: "https://clarvia.org/en/ask/sent?lang=en",
        page_title: "Clarvia",
      });
      const firstPayload = gtag.mock.calls[0][2] as Record<string, unknown>;
      expect(firstPayload).not.toHaveProperty("page_path");

      const loc2 = trackPageView(
        "/en/care?from=us-bereavement-checklist&currency=usd",
        "https://clarvia.org/en/guide/us-bereavement-checklist?gclid=abc&session_id=cs_123",
      );
      expect(loc2).toBe(
        "https://clarvia.org/en/care?from=us-bereavement-checklist&currency=usd",
      );
      expect(gtag).toHaveBeenLastCalledWith("event", "page_view", {
        page_location:
          "https://clarvia.org/en/care?from=us-bereavement-checklist&currency=usd",
        page_title: "Clarvia",
        page_referrer:
          "https://clarvia.org/en/guide/us-bereavement-checklist?gclid=abc",
      });

      expect(
        buildSanitizedPageLocation(
          "/en/contact?topic=services",
          "https://clarvia.org/en/contact?topic=services#contact",
        ),
      ).toBe("https://clarvia.org/en/contact?topic=services#contact");
      expect(
        buildSanitizedPageLocation(
          "//evil.example/phish",
          "https://clarvia.org/en/care",
        ),
      ).toBe("https://clarvia.org/en/care");
    });

    it("records official source clicks on corridor guides without PII and fires optional Ads conversion", () => {
      vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_GUIDE_CONVERSION", "AW-18472344537/guidelbl");
      trackOfficialSourceClick({
        slug: "spain-uk-bereavement-checklist",
        language: "en",
        destination: "https://www.gov.uk/after-a-death/death-abroad?foo=bar",
        link_kind: "source",
      });
      expect(gtag).toHaveBeenCalledWith("event", "official_source_click", {
        guide_slug: "spain-uk-bereavement-checklist",
        link_kind: "source",
        destination_host: "www.gov.uk",
        language: "en",
      });
      expect(gtag).toHaveBeenCalledWith("event", "conversion", {
        send_to: "AW-18472344537/guidelbl",
      });
    });

    it("records informational guide_share_copy event without firing official_source_click or Ads conversion", () => {
      vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_GUIDE_CONVERSION", "AW-18472344537/guidelbl");
      trackGuideShareCopy({
        slug: "spain-uk-bereavement-checklist",
        language: "lb",
        copy_format: "html",
      });
      expect(gtag).toHaveBeenCalledTimes(1);
      expect(gtag).toHaveBeenCalledWith("event", "guide_share_copy", {
        guide_slug: "spain-uk-bereavement-checklist",
        copy_format: "html",
        language: "lb",
      });
      expect(gtag.mock.calls.some((call) => call[1] === "official_source_click")).toBe(false);
      expect(gtag.mock.calls.some((call) => call[1] === "conversion")).toBe(false);
    });

    it("fires informational membership_form_interact and membership_cta_click without Ads conversion pings", () => {
      trackMembershipFormInteract({
        field: "member_kind",
        value: "organization",
        language: "en",
      });
      expect(gtag).toHaveBeenCalledWith("event", "membership_form_interact", {
        field: "member_kind",
        value: "organization",
        item_category: "associate_membership",
        landing_variant: "membership",
        language: "en",
      });

      trackMembershipCtaClick({
        source_surface: "guide_share_box",
        target_type: "organization",
        guide_slug: "mexico-us-bereavement-checklist",
        language: "en",
      });
      expect(gtag).toHaveBeenCalledWith("event", "membership_cta_click", {
        source_surface: "guide_share_box",
        target_type: "organization",
        guide_slug: "mexico-us-bereavement-checklist",
        language: "en",
      });
      expect(gtag.mock.calls.some((call) => call[1] === "conversion")).toBe(false);
    });
  });

  describe("OfficialSourceLink, GuideOutboundTracker, and mobile table filtering", () => {
    let gtag: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;

    beforeEach(() => {
      gtag = vi.fn<(...args: unknown[]) => void>();
      vi.stubGlobal("window", {
        gtag,
        dataLayer: [] as unknown[],
        location: { href: "https://clarvia.org/en", hostname: "clarvia.org" },
      });
      vi.stubGlobal("document", { title: "Clarvia" });
    });

    it("accepts only external http(s) URLs in isExternalOfficialUrl", () => {
      expect(isExternalOfficialUrl("https://www.gov.uk/register-a-death", "clarvia.org")).toBe(true);
      expect(isExternalOfficialUrl("http://www.service-public.gouv.fr/test", "clarvia.org")).toBe(true);
      expect(isExternalOfficialUrl("https://clarvia.org/en/guidance", "clarvia.org")).toBe(false);
      expect(isExternalOfficialUrl("https://www.clarvia.org/en/guidance", "localhost")).toBe(false);
      expect(isExternalOfficialUrl("http://localhost:3000/en/guidance", "localhost")).toBe(false);
      expect(isExternalOfficialUrl("/en/guide/us-bereavement-checklist", "clarvia.org")).toBe(false);
      expect(isExternalOfficialUrl("#step-1", "clarvia.org")).toBe(false);
      expect(isExternalOfficialUrl("javascript:alert(1)", "clarvia.org")).toBe(false);
      expect(isExternalOfficialUrl("", "clarvia.org")).toBe(false);
      expect(isExternalOfficialUrl(null, "clarvia.org")).toBe(false);
    });

    it("renders OfficialSourceLink safely and fires official_source_click on click and middle-click only", () => {
      for (const badHref of [
        "",
        "https://",
        "https://[bad-ipv6",
        "https://clarvia.org/en/guidance",
      ]) {
        const emptyHtml = renderToStaticMarkup(
          createElement(
            OfficialSourceLink,
            {
              href: badHref,
              slug: "cross-border-estate-apostille-reference",
              language: "en",
              linkKind: "authority",
            },
            "Official Ministry",
          ),
        );
        expect(emptyHtml, `expected null render for ${badHref}`).toBe("");
      }

      const html = renderToStaticMarkup(
        createElement(
          OfficialSourceLink,
          {
            href: "https://www.hcch.net/en/instruments/conventions/specialised-sections/apostille",
            slug: "cross-border-estate-apostille-reference",
            language: "en",
            linkKind: "authority",
            className: "underline",
          },
          "HCCH Apostille Section",
        ),
      );
      expect(html).toContain('target="_blank"');
      expect(html).toContain('rel="noopener noreferrer"');
      expect(html).toContain('data-official-source-tracked="true"');
      expect(html).toContain("HCCH Apostille Section");

      const el = OfficialSourceLink({
        href: "https://www.hcch.net/en/instruments/conventions/specialised-sections/apostille",
        slug: "cross-border-estate-apostille-reference",
        language: "en",
        linkKind: "authority",
        children: "HCCH Apostille Section",
      }) as ReactElement<{
        onClick?: (e: { type: string; button: number }) => void;
        onAuxClick?: (e: { type: string; button: number }) => void;
      }>;

      el.props.onClick?.({ type: "click", button: 0 });
      el.props.onAuxClick?.({ type: "auxclick", button: 1 });
      el.props.onAuxClick?.({ type: "auxclick", button: 2 });

      expect(gtag).toHaveBeenCalledTimes(2);
      expect(gtag).toHaveBeenNthCalledWith(1, "event", "official_source_click", {
        guide_slug: "cross-border-estate-apostille-reference",
        link_kind: "authority",
        destination_host: "www.hcch.net",
        language: "en",
      });
      expect(gtag).toHaveBeenNthCalledWith(2, "event", "official_source_click", {
        guide_slug: "cross-border-estate-apostille-reference",
        link_kind: "authority",
        destination_host: "www.hcch.net",
        language: "en",
      });
    });

    it("classifies GuideOutboundTracker clicks across intro, 5-step body, contacts, sources, and US state lookup", () => {
      const makeAnchor = (href: string, matchedSelectors: readonly string[]) => ({
        getAttribute: (name: string) => (name === "href" ? href : null),
        closest: (selector: string) => (matchedSelectors.includes(selector) ? {} : null),
      });

      expect(
        classifyGuideOutboundAnchor(
          makeAnchor("https://www.usa.gov/death-loved-one", ['[data-guide-intro="true"]']),
          "clarvia.org",
        ),
      ).toEqual({
        destination: "https://www.usa.gov/death-loved-one",
        link_kind: "source",
      });

      expect(
        classifyGuideOutboundAnchor(
          makeAnchor("https://www.service-public.gouv.fr/particuliers/vosdroits/F909", [
            '[aria-labelledby="five-step-heading"]',
          ]),
          "clarvia.org",
        ),
      ).toEqual({
        destination: "https://www.service-public.gouv.fr/particuliers/vosdroits/F909",
        link_kind: "source",
      });

      expect(
        classifyGuideOutboundAnchor(
          makeAnchor("https://www.cdc.gov/nchs/w2w/index.htm", [
            '[aria-labelledby="us-state-lookup-heading"]',
          ]),
          "clarvia.org",
        ),
      ).toEqual({
        destination: "https://www.cdc.gov/nchs/w2w/index.htm",
        link_kind: "authority",
      });

      // Same-origin URLs, self-tracked links, and external links outside official guide sections must never fire
      expect(
        classifyGuideOutboundAnchor(
          makeAnchor("https://clarvia.org/en/membership", ['[aria-labelledby="five-step-heading"]']),
          "clarvia.org",
        ),
      ).toBeNull();
      expect(
        classifyGuideOutboundAnchor(
          {
            getAttribute: (name: string) =>
              name === "href"
                ? "https://www.usa.gov/death-loved-one"
                : name === "data-official-source-tracked"
                  ? "true"
                  : null,
            closest: (selector: string) =>
              selector === '[aria-labelledby="official-contacts-heading"]' ? {} : null,
          },
          "clarvia.org",
        ),
      ).toBeNull();
      expect(
        classifyGuideOutboundAnchor(
          makeAnchor("https://github.com/clarvia-org/clarvia-graph", []),
          "clarvia.org",
        ),
      ).toBeNull();
    });

    it("wires OfficialSourceLink across resource, research atlas, and checklist surfaces and preserves hidden rows in mobile tables", () => {
      const webRoot = path.resolve(__dirname, "..");
      const trackedSurfaces = [
        "src/app/[lang]/resources/cross-border-estate-apostille-reference/EstateApostilleDeskTable.tsx",
        "src/app/[lang]/resources/global-employer-bereavement-caregiver-leave/EmployerCaregiverLeaveTable.tsx",
        "src/app/[lang]/research/global-advance-directives-incapacity-mandates-atlas/AdvanceDirectivesAtlasTable.tsx",
        "src/app/[lang]/research/global-post-death-civil-registration-atlas/CountryRegistrationAtlasTable.tsx",
        "src/app/[lang]/checklist/ChecklistPage.tsx",
        "src/app/[lang]/checklist/page.tsx",
      ];
      for (const rel of trackedSurfaces) {
        const src = fs.readFileSync(path.join(webRoot, rel), "utf8");
        expect(src, `${rel} should use OfficialSourceLink`).toContain("OfficialSourceLink");
      }

      const checklistPageRouteSrc = fs.readFileSync(
        path.join(webRoot, "src/app/[lang]/checklist/page.tsx"),
        "utf8",
      );
      expect(checklistPageRouteSrc).not.toContain('target="_blank"');

      const guidePageSrc = fs.readFileSync(
        path.join(webRoot, "src/app/[lang]/guide/[slug]/page.tsx"),
        "utf8",
      );
      expect(guidePageSrc).toContain('data-guide-intro="true"');

      const css = fs.readFileSync(path.join(webRoot, "src/app/globals.css"), "utf8");
      expect(css).toMatch(/\.us-state-table\s+tr\[hidden\]\s*\{\s*display:\s*none;\s*\}/);
      expect(css).toMatch(/\.us-state-table-wrapper\[hidden\]\s*\{\s*display:\s*none;\s*\}/);
    });
  });
});
