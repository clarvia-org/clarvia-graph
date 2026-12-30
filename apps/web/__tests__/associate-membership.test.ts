import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CLARVIA_LINKEDIN_URL } from "@/components/LinkedInLink";
import { CLARVIA_BANK_ACCOUNT } from "@/features/donations/BankTransferDetails";
import { getMembershipFaqs } from "@/features/membership/membership-copy";
import { LANGUAGES } from "@/lib/i18n";
import {
  classifyMembershipSessionResponse,
  COHORT_ARCHETYPE_SLOTS,
  computeMemberInitials,
  getRemainingArchetypeSlots,
  isPatronCalloutEligibleGuide,
  normalizeLinkedInProfileUrl,
  PATRON_PENDING_NAME_STORAGE_KEY,
} from "@/content/associate-members";

const mockSessionCreate = vi.fn();
const mockSessionRetrieve = vi.fn();

vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({
    checkout: {
      sessions: {
        create: mockSessionCreate,
        retrieve: mockSessionRetrieve,
      },
    },
  }),
}));

import { GET, POST } from "@/app/api/donate/route";

describe("associate-members helpers", () => {
  it("normalizes personal and organization LinkedIn URLs and strips tracking parameters", () => {
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/in/jane-doe/"),
    ).toBe("https://www.linkedin.com/in/jane-doe");
    expect(
      normalizeLinkedInProfileUrl("linkedin.com/in/jean_dupont-lu?trk=public_profile"),
    ).toBe("https://www.linkedin.com/in/jean_dupont-lu");
    expect(
      normalizeLinkedInProfileUrl("https://lu.linkedin.com/in/claire-martin#experience"),
    ).toBe("https://www.linkedin.com/in/claire-martin");
    expect(
      normalizeLinkedInProfileUrl("HTTPS://www.linkedin.com/in/jane-doe"),
    ).toBe("https://www.linkedin.com/in/jane-doe");
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/company/clarvia/"),
    ).toBe("https://www.linkedin.com/company/clarvia");
    expect(
      normalizeLinkedInProfileUrl("linkedin.com/company/ey?trk=x"),
    ).toBe("https://www.linkedin.com/company/ey");
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/school/insead/"),
    ).toBe("https://www.linkedin.com/school/insead");
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/company/clarvia/about/"),
    ).toBe("https://www.linkedin.com/company/clarvia");
    expect(
      normalizeLinkedInProfileUrl("https://m.linkedin.com/in/jane-doe/en"),
    ).toBe("https://www.linkedin.com/in/jane-doe");
  });

  it("rejects feed/post URLs, non-LinkedIn domains, credentials, and malformed handles", () => {
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/posts/update-123"),
    ).toBeNull();
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/feed/"),
    ).toBeNull();
    expect(
      normalizeLinkedInProfileUrl("https://evil-linkedin.com/in/jane-doe"),
    ).toBeNull();
    expect(
      normalizeLinkedInProfileUrl("https://user:pass@www.linkedin.com/in/jane-doe"),
    ).toBeNull();
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/in/ab"),
    ).toBeNull();
    expect(
      normalizeLinkedInProfileUrl("https://www.linkedin.com/company/a"),
    ).toBeNull();
    expect(normalizeLinkedInProfileUrl("")).toBeNull();
  });

  it("computes initials cleanly while skipping honorifics", () => {
    expect(computeMemberInitials("Dr. Claire Martin")).toBe("CM");
    expect(computeMemberInitials("Günther Schriver")).toBe("GS");
    expect(computeMemberInitials("   ")).toBe("AM");
  });

  it("replaces illustrative cohort archetype slots 1-for-1 as members publish", () => {
    expect(getRemainingArchetypeSlots(0)).toHaveLength(
      COHORT_ARCHETYPE_SLOTS.length,
    );
    expect(getRemainingArchetypeSlots(2)).toHaveLength(
      COHORT_ARCHETYPE_SLOTS.length - 2,
    );
    expect(getRemainingArchetypeSlots(99)).toHaveLength(0);
  });

  it("classifies membership session verification strictly by program and settlement status", () => {
    expect(
      classifyMembershipSessionResponse(true, {
        program: "associate_membership",
        payment_status: "paid",
        status: "complete",
        amount: 480,
        currency: "EUR",
        created_date: "2026-11-20",
      }),
    ).toEqual({
      kind: "paid",
      amount: 480,
      currency: "EUR",
      admittedDate: "2026-11-20",
    });

    expect(
      classifyMembershipSessionResponse(true, {
        program: "associate_membership",
        payment_status: "unpaid",
        status: "complete",
      }),
    ).toEqual({ kind: "pending_settlement" });

    // Rejects general /support donations even when paid
    expect(
      classifyMembershipSessionResponse(true, {
        program: "donation",
        payment_status: "paid",
        status: "complete",
      }),
    ).toEqual({ kind: "rejected" });

    // Rejects failed HTTP or missing payloads
    expect(classifyMembershipSessionResponse(false, null)).toEqual({
      kind: "rejected",
    });
  });

  it("wires MembershipSuccessKit to canonical CLARVIA_LINKEDIN_URL", () => {
    expect(CLARVIA_LINKEDIN_URL).toBe(
      "https://www.linkedin.com/company/clarvia-org",
    );
    const kitSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "membership",
        "MembershipSuccessKit.tsx",
      ),
      "utf8",
    );
    expect(kitSource).toContain("CLARVIA_LINKEDIN_URL");
    expect(kitSource).not.toContain("linkedin.com/company/clarvia/");
  });

  it("enforces editorial, SEO, and Ad Grants semantic invariants across membership UI", () => {
    const uiFiles = [
      "AssociateMembershipPage.tsx",
      "CohortShowcase.tsx",
      "MembershipForm.tsx",
      "MembershipSuccessKit.tsx",
      "membership-copy.ts",
    ];
    for (const file of uiFiles) {
      const content = fs.readFileSync(
        path.join(__dirname, "..", "src", "features", "membership", file),
        "utf8",
      );
      expect(content, `${file} must not contain em-dash`).not.toContain("\u2014");
      expect(content, `${file} must not contain en-dash`).not.toContain("\u2013");
      expect(content, `${file} must not expose Matricule`).not.toMatch(/Matricule/i);
      expect(content, `${file} must not expose accounting code 7200`).not.toContain(
        "7200",
      );
      expect(content, `${file} must not contain AI disclaimer`).not.toMatch(
        /synthetic|AI-generated/i,
      );
      expect(
        content,
        `${file} must never claim tax deductibility or French RUP`,
      ).not.toMatch(
        /tax-deductible|tax certificate|déduction fiscale|reçu fiscal|certificat fiscal|utilité publique|steuerlich absetzbar|Spendenbescheinigung|Steierzertifikat/i,
      );
      expect(
        content,
        `${file} must never restrict mission geographically as European`,
      ).not.toMatch(/European|européen|europäisch|europäesch/i);
      expect(
        content,
        `${file} must never promote Ask Clarvia LLM compute on /membership`,
      ).not.toMatch(/Ask Clarvia/i);
    }

    const heroAndFormFiles = [
      "AssociateMembershipPage.tsx",
      "CohortShowcase.tsx",
      "MembershipForm.tsx",
      "MembershipSuccessKit.tsx",
    ];
    for (const file of heroAndFormFiles) {
      const content = fs.readFileSync(
        path.join(__dirname, "..", "src", "features", "membership", file),
        "utf8",
      );
      expect(
        content,
        `${file} must keep Hero, Form, and Cohort Showcase globally positioned without Luxembourg/RCS`,
      ).not.toMatch(/Luxembourg|Luxemburg|Lëtzebuerg|RCS|F15680/i);
    }

    const pageSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "membership",
        "AssociateMembershipPage.tsx",
      ),
      "utf8",
    );
    expect(pageSource).toContain("Registered Nonprofit Organization");
    // Ensure <dl> proof strip only wraps <dt> and <dd> inside <div> (valid HTML5 + axe definition-list)
    const dlMatch = pageSource.match(/<dl[\s\S]*?<\/dl>/);
    expect(dlMatch).not.toBeNull();
    expect(dlMatch?.[0]).not.toContain("<p");

    const copySource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "membership",
        "membership-copy.ts",
      ),
      "utf8",
    );
    for (const phrase of [
      "Founding Patron",
      "Mécène fondateur",
      "Gründungsförderer",
      "Grënnungsmäzen",
      "Clarvia ASBL",
      "R.C.S. Luxembourg F15680",
      "Articles 7 and 8",
      "Stripe",
    ]) {
      expect(copySource, `membership-copy.ts must include "${phrase}"`).toContain(
        phrase,
      );
    }

    const combinedMembershipCopy = `${pageSource}\n${copySource}`.toLowerCase();
    for (const phrase of [
      "founding patron",
      "mécène fondateur",
      "gründungsförderer",
      "grënnungsmäzen",
      "196 countries",
      "stripe invoice",
    ]) {
      expect(
        combinedMembershipCopy,
        `Membership landing copy must include "${phrase}"`,
      ).toContain(phrase);
    }

    // Ensure Ad Grants charity keyword stuffing is removed
    expect(combinedMembershipCopy).not.toContain("best charities to donate to");
    expect(combinedMembershipCopy).not.toContain("hilfsorganisationen liste");
    expect(combinedMembershipCopy).not.toContain("wohin spenden");

    const routePageSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "app",
        "[lang]",
        "membership",
        "page.tsx",
      ),
      "utf8",
    );
    expect(routePageSource).toContain("robots: { index: true, follow: true }");
    expect(routePageSource).toContain("https://clarvia.org/#organization");
    expect(routePageSource).toContain("https://clarvia.org/#website");
    expect(routePageSource).not.toContain("NonprofitType");

    const formSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "membership",
        "MembershipForm.tsx",
      ),
      "utf8",
    );
    expect(formSource).not.toContain("MarketingConsent");
    expect(formSource).not.toContain("ambassadorAgreed");
    expect(formSource).toContain('searchParams.get("type")');
    expect(formSource).toContain('searchParams.get("billing")');
    expect(formSource).toContain("trackMembershipFormInteract");
    expect(formSource).toContain("accounting records");

    const showcaseSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "membership",
        "CohortShowcase.tsx",
      ),
      "utf8",
    );
    expect(showcaseSource).toContain("w-24 h-24");
    expect(showcaseSource).toContain("SUPPORTERS");
    expect(showcaseSource).not.toContain("Open Founding Seat");
    expect(showcaseSource).not.toContain("remainingSlots");

    expect(pageSource).toContain("SAMPLE");
    expect(pageSource).toContain("Admission Certificate PDF");
    expect(pageSource).toContain("LinkedIn Title & President Welcome");
  });
});

describe("/api/donate associate_membership branch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSessionCreate.mockResolvedValue({
      url: "https://checkout.stripe.com/c/pay/cs_test_123",
    });
  });

  function makePostRequest(body: Record<string, unknown>, ip = "198.51.100.10") {
    return new NextRequest("https://clarvia.org/api/donate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": ip,
      },
      body: JSON.stringify(body),
    });
  }

  it("creates an annual €480 Stripe subscription tagged with Account 7200 and subscription_data metadata", async () => {
    const res = await POST(
      makePostRequest(
        {
          program: "associate_membership",
          type: "annual",
          lang: "fr",
          memberName: "Dr. Claire Martin",
          ambassadorAgreed: true,
          publishMember: true,
          linkedinUrl: "fr.linkedin.com/in/claire-martin?utm_source=share",
          marketingOptIn: true,
          amount: 1, // Tampered client amount must be ignored
        },
        "198.51.100.11",
      ),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.url).toBe("https://checkout.stripe.com/c/pay/cs_test_123");

    expect(mockSessionCreate).toHaveBeenCalledTimes(1);
    const arg = mockSessionCreate.mock.calls[0][0];
    expect(arg.mode).toBe("subscription");
    expect(arg.tax_id_collection).toEqual({ enabled: true });
    expect(arg.billing_address_collection).toBe("auto");
    expect(arg.line_items[0].price_data.unit_amount).toBe(48000);
    expect(arg.line_items[0].price_data.recurring.interval).toBe("year");
    expect(arg.success_url).toBe(
      "https://clarvia.org/fr/membership?joined=true&session_id={CHECKOUT_SESSION_ID}",
    );
    expect(arg.metadata).toMatchObject({
      program: "associate_membership",
      patron_tier: "founding_patron",
      accounting_code: "7200",
      billing_interval: "year",
      member_display_name: "Dr. Claire Martin",
      ambassador_agreed: "true",
      member_application: "true",
      publish_member: "true",
      linkedin_welcome: "true",
      linkedin_url: "https://www.linkedin.com/in/claire-martin",
      marketing_opt_in: "true",
    });
    expect(arg.metadata.donation_type).toBeUndefined();
    expect(arg.subscription_data.metadata).toEqual(arg.metadata);
  });

  it("creates a monthly €40 Stripe subscription without ambassadorAgreed and without LinkedIn URL", async () => {
    const res = await POST(
      makePostRequest(
        {
          program: "associate_membership",
          type: "monthly",
          lang: "../../evil", // Unsafe lang must sanitize to "en"
          memberName: "Jean Dupont",
          publishMember: false,
        },
        "198.51.100.12",
      ),
    );

    expect(res.status).toBe(200);
    const arg = mockSessionCreate.mock.calls[0][0];
    expect(arg.tax_id_collection).toEqual({ enabled: true });
    expect(arg.billing_address_collection).toBe("auto");
    expect(arg.line_items[0].price_data.unit_amount).toBe(4000);
    expect(arg.line_items[0].price_data.recurring.interval).toBe("month");
    expect(arg.success_url).toBe(
      "https://clarvia.org/en/membership?joined=true&session_id={CHECKOUT_SESSION_ID}",
    );
    expect(arg.metadata.patron_tier).toBe("founding_patron");
    expect(arg.metadata.member_application).toBe("true");
    expect(arg.metadata.donation_type).toBe("monthly");
    expect(arg.metadata.publish_member).toBe("false");
    expect(arg.metadata.linkedin_welcome).toBe("false");
    expect(arg.metadata.linkedin_url).toBeUndefined();
  });

  it("creates an organization €480 Stripe subscription with normalized company LinkedIn URL", async () => {
    const res = await POST(
      makePostRequest(
        {
          program: "associate_membership",
          memberKind: "organization",
          type: "annual",
          lang: "en",
          memberName: "Nordisk Care Partners",
          publishMember: true,
          linkedinWelcome: true,
          linkedinUrl: "linkedin.com/company/nordisk-care?trk=org",
        },
        "198.51.100.16",
      ),
    );

    expect(res.status).toBe(200);
    const arg = mockSessionCreate.mock.calls[0][0];
    expect(arg.metadata).toMatchObject({
      program: "associate_membership",
      patron_tier: "founding_patron",
      accounting_code: "7200",
      member_kind: "organization",
      billing_interval: "year",
      member_display_name: "Nordisk Care Partners",
      member_application: "true",
      publish_member: "true",
      linkedin_welcome: "true",
      linkedin_url: "https://www.linkedin.com/company/nordisk-care",
    });
    expect(arg.metadata.marketing_opt_in).toBeUndefined();
    expect(arg.subscription_data.metadata).toEqual(arg.metadata);
  });

  it("rejects invalid memberName and treats LinkedIn URL as optional when publishMember is true", async () => {
    const shortName = await POST(
      makePostRequest(
        {
          program: "associate_membership",
          type: "monthly",
          memberName: "A",
        },
        "198.51.100.13",
      ),
    );
    expect(shortName.status).toBe(400);

    const noLinkedIn = await POST(
      makePostRequest(
        {
          program: "associate_membership",
          type: "monthly",
          memberName: "Jean Dupont",
          publishMember: true,
        },
        "198.51.100.14",
      ),
    );
    expect(noLinkedIn.status).toBe(200);
    const argNoLi = mockSessionCreate.mock.calls[0][0];
    expect(argNoLi.metadata.publish_member).toBe("true");
    expect(argNoLi.metadata.linkedin_welcome).toBe("true");
    expect(argNoLi.metadata.linkedin_url).toBeUndefined();

    const unrecognizedLinkedIn = await POST(
      makePostRequest(
        {
          program: "associate_membership",
          type: "monthly",
          memberName: "Jean Dupont",
          publishMember: true,
          linkedinUrl: "https://www.linkedin.com/posts/update-123",
        },
        "198.51.100.19",
      ),
    );
    expect(unrecognizedLinkedIn.status).toBe(200);
    const argBadLi = mockSessionCreate.mock.calls[1][0];
    expect(argBadLi.metadata.publish_member).toBe("true");
    expect(argBadLi.metadata.linkedin_url).toBeUndefined();
  });

  it("returns non-PII verification metadata from GET /api/donate", async () => {
    mockSessionRetrieve.mockResolvedValue({
      id: "cs_test_verified",
      payment_status: "paid",
      status: "complete",
      amount_total: 48000,
      currency: "eur",
      created: 1795132800,
      customer_details: {
        name: "Dr. Secret Name",
        email: "secret@example.org",
      },
      metadata: {
        program: "associate_membership",
        billing_interval: "year",
      },
    });

    const req = new NextRequest(
      "https://clarvia.org/api/donate?session_id=cs_test_verified",
      { headers: { "x-forwarded-for": "198.51.100.15" } },
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toEqual({
      id: "cs_test_verified",
      payment_status: "paid",
      status: "complete",
      amount: 480,
      currency: "EUR",
      program: "associate_membership",
      billing_interval: "year",
      created_date: "2026-11-20",
    });
    expect(data.name).toBeUndefined();
    expect(data.email).toBeUndefined();
  });

  it("preserves valid gclid across Stripe success_url and cancel_url without encoding CHECKOUT_SESSION_ID", async () => {
    const gclid = "EAIaIQobChMI1234567890_abc-XYZ";
    const membershipRes = await POST(
      makePostRequest(
        {
          program: "associate_membership",
          type: "annual",
          lang: "de",
          memberName: "Dr. Lukas Weber",
          ambassadorAgreed: true,
          publishMember: false,
          attribution: { gclid },
        },
        "198.51.100.16",
      ),
    );
    expect(membershipRes.status).toBe(200);
    const membershipArg = mockSessionCreate.mock.calls[0][0];
    expect(membershipArg.success_url).toBe(
      `https://clarvia.org/de/membership?joined=true&session_id={CHECKOUT_SESSION_ID}&gclid=${gclid}`,
    );
    expect(membershipArg.cancel_url).toBe(
      `https://clarvia.org/de/membership?gclid=${gclid}`,
    );

    const donationRes = await POST(
      makePostRequest(
        {
          amount: 25,
          type: "onetime",
          lang: "en",
          attribution: { gclid },
        },
        "198.51.100.17",
      ),
    );
    expect(donationRes.status).toBe(200);
    const donationArg = mockSessionCreate.mock.calls[1][0];
    expect(donationArg.success_url).toBe(
      `https://clarvia.org/en/support?donated=true&session_id={CHECKOUT_SESSION_ID}&gclid=${gclid}`,
    );
    expect(donationArg.cancel_url).toBe(
      `https://clarvia.org/en/support?gclid=${gclid}`,
    );
  });

  it("drops malformed attribution gclid from Stripe redirect URLs", async () => {
    const res = await POST(
      makePostRequest(
        {
          program: "associate_membership",
          type: "monthly",
          lang: "en",
          memberName: "Marie Claire",
          ambassadorAgreed: true,
          publishMember: false,
          attribution: { gclid: "bad&next=https://evil.example" },
        },
        "198.51.100.18",
      ),
    );
    expect(res.status).toBe(200);
    const arg = mockSessionCreate.mock.calls[0][0];
    expect(arg.success_url).toBe(
      "https://clarvia.org/en/membership?joined=true&session_id={CHECKOUT_SESSION_ID}",
    );
    expect(arg.cancel_url).toBe("https://clarvia.org/en/membership");
  });

  it("wires trackMembershipComplete rather than trackDonationComplete in MembershipSuccessKit", async () => {
    const kitSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "membership",
        "MembershipSuccessKit.tsx",
      ),
      "utf8",
    );
    expect(kitSource).toContain("trackMembershipComplete");
    expect(kitSource).not.toContain("trackDonationComplete");
    expect(kitSource).toContain("PATRON_PENDING_NAME_STORAGE_KEY");

    const formSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "membership",
        "MembershipForm.tsx",
      ),
      "utf8",
    );
    expect(formSource).toContain("await trackBeginCheckout(");
    expect(formSource).toContain("PATRON_PENDING_NAME_STORAGE_KEY");
    expect(PATRON_PENDING_NAME_STORAGE_KEY).toBe("clarvia-patron-pending-name");

    const donationPageSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "donations",
        "DonationLandingPage.tsx",
      ),
      "utf8",
    );
    expect(donationPageSource).not.toContain("3,800");
    expect(donationPageSource).not.toContain("Updated weekly");

    const footerSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "app",
        "[lang]",
        "sections",
        "FooterSection.tsx",
      ),
      "utf8",
    );
    expect(footerSource).toContain(
      "/en/resources/global-employer-bereavement-caregiver-leave",
    );
    expect(footerSource).toContain(
      "/en/resources/cross-border-estate-apostille-reference",
    );
    expect(footerSource).toContain("/en/resources/workplace-bereavement-kit");
    expect(footerSource).toContain("PatronCtaLink");
    expect(footerSource).toContain('link.href === `/${lang}/membership`');

    const pageSource = fs.readFileSync(
      path.join(
        __dirname,
        "..",
        "src",
        "features",
        "membership",
        "AssociateMembershipPage.tsx",
      ),
      "utf8",
    );
    expect(pageSource).toContain("trackMembershipSepaExpand");
    expect(pageSource).toContain("onToggle");
    expect(pageSource).toContain("sepaTrackedRef");
    expect(pageSource).toContain("adsLanguageCode(lang)");
  });

  it("uses POST Luxembourg bank details and comfort note without legacy Paysera references", () => {
    expect(CLARVIA_BANK_ACCOUNT).toEqual({
      iban: "LU21 1114 0008 4156 0000",
      bic: "CCPLLULLXXX",
      holder: "Clarvia ASBL",
      rcs: "F15680",
      bankName: "POST Luxembourg",
      bankUrl: "https://www.post.lu/",
    });

    const bankFiles = [
      path.join("donations", "BankTransferDetails.tsx"),
      path.join("donations", "DonationLandingPage.tsx"),
      path.join("membership", "AssociateMembershipPage.tsx"),
    ];
    for (const relPath of bankFiles) {
      const content = fs.readFileSync(
        path.join(__dirname, "..", "src", "features", relPath),
        "utf8",
      );
      expect(content, `${relPath} must not contain Paysera`).not.toMatch(/Paysera/i);
      expect(content, `${relPath} must not contain old BIC`).not.toContain("EVIULT2VXXX");
      expect(content, `${relPath} must not contain old IBAN`).not.toContain("LT09 3500 0100 1903 8740");
    }

    const bankDetailsSource = fs.readFileSync(
      path.join(__dirname, "..", "src", "features", "donations", "BankTransferDetails.tsx"),
      "utf8",
    );
    expect(bankDetailsSource).toContain("We bank with ");
    expect(bankDetailsSource).toContain(
      ", a state-owned postal financial institution founded in 1842 that supports nonprofits and provides no-barrier banking access regardless of income.",
    );
    expect(bankDetailsSource).not.toContain("\u2014");
    expect(bankDetailsSource).not.toContain("\u2013");
  });

  it("answers how Founding Patron contributions are used directly across all 4 locales", () => {
    for (const lang of LANGUAGES) {
      const faq = getMembershipFaqs(lang)[0];
      expect(faq.answer, `${lang} FAQ must include canonical RCS`).toContain(
        "R.C.S. Luxembourg F15680",
      );
      expect(faq.answer, `${lang} FAQ must answer running costs`).toMatch(
        /running costs|frais de fonctionnement|Betriebskosten|Betribskäschte/i,
      );
      expect(faq.answer, `${lang} FAQ must not mention unpaid board`).not.toMatch(
        /unpaid|bénévole|ehrenamtlich|benevole/i,
      );
      expect(faq.answer, `${lang} FAQ must not mention Zenodo or OSOR`).not.toMatch(
        /Zenodo|OSOR/i,
      );
    }
  });

  it.each([
    { code1: "US", code2: "US", lang: "en", expected: true },
    { code1: "ES", code2: "GB", lang: "en", expected: true },
    { code1: "US", code2: "MX", lang: "en", expected: true },
    { code1: "MA", code2: "FR", lang: "fr", expected: true },
    { code1: "TR", code2: "DE", lang: "de", expected: true },
    { code1: "LU", code2: "LU", lang: "lu", expected: true },
    { code1: "KP", code2: "KP", lang: "en", expected: false },
    { code1: "YE", code2: "YE", lang: "en", expected: false },
    { code1: "SO", code2: "SO", lang: "en", expected: false },
    { code1: "IN", code2: "IN", lang: "en", expected: false },
    { code1: "BR", code2: "BR", lang: "en", expected: false },
    { code1: "US", code2: "MX", lang: "es", expected: true },
    { code1: "MX", code2: "MX", lang: "es", expected: false },
    { code1: "NL", code2: "NL", lang: "nl", expected: true },
    { code1: "IT", code2: "IT", lang: "it", expected: true },
    { code1: "PT", code2: "PT", lang: "pt", expected: true },
    { code1: "BR", code2: "BR", lang: "pt", expected: false },
    { code1: "PL", code2: "DE", lang: "pl", expected: true },
    { code1: "PL", code2: "PL", lang: "pl", expected: false },
    { code1: "TR", code2: "DE", lang: "tr", expected: false },
    { code1: "MA", code2: "FR", lang: "ar", expected: false },
  ])(
    "filters Founding Patron callouts selectively ($code1/$code2 on $lang -> $expected)",
    ({ code1, code2, lang, expected }) => {
      expect(
        isPatronCalloutEligibleGuide(
          { countryOfDeathCode: code1, citizenshipCountryCode: code2 },
          lang,
        ),
      ).toBe(expected);
    },
  );
});
