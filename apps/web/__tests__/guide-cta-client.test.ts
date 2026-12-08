import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MAX_QUESTION_CHARS } from "@/app/api/ask/route";
import { GUIDE_UI_COPY, getGuideUiCopy } from "@/content/corridor-guide-ui";
import { getAnyCorridorGuideBySlug } from "@/content/corridor-guides";
import { MIN_QUESTION_CHARS, PLACE_HINT_RE } from "@/lib/ask-entry";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/script", () => ({
  default: () => null,
}));

import GuideCtaClient, {
  applyFocusItemSelection,
  buildGuideFocusPrompt,
  formatInitialGuidePrefill,
} from "@/app/[lang]/guide/[slug]/GuideCtaClient";
import GuideDemandPoll from "@/app/[lang]/guide/[slug]/GuideDemandPoll";
import UsStateLookup, {
  buildStateAskPrefill,
} from "@/app/[lang]/guide/[slug]/UsStateLookup";
import { getSubdivisionSpokesForHub } from "@/content/corridor-guides";
import { getUsStateReferences } from "@/content/us-states-reference";
import {
  DEMAND_POLL_OFFER_VERSION,
  formatDemandPollContactMessage,
  isDemandPollPilotPage,
} from "@/lib/demand-poll";

describe("GuideCtaClient", () => {
  it("normalizes initial prefill whitespace and legacy trailing colons/semicolons", () => {
    expect(formatInitialGuidePrefill("  A family member has died in Sudan.  ")).toBe(
      "A family member has died in Sudan. ",
    );
    expect(formatInitialGuidePrefill("We need guidance in France:")).toBe(
      "We need guidance in France. ",
    );
    expect(formatInitialGuidePrefill("We need guidance in France;")).toBe(
      "We need guidance in France. ",
    );
  });

  it("builds valid focus-item prompts across all 14 guide UI locales without double colons", () => {
    const enPrefill =
      "A family member has died in Spain. We need an overview of the main official steps and authorities in Spain.";
    const item = "Statutory civil death registration deadline and burial permit rules in Spain.";

    for (const [lang, ui] of Object.entries(GUIDE_UI_COPY)) {
      const prompt = buildGuideFocusPrompt(enPrefill, ui.ctaSpecificPrefix, item);
      expect(prompt.endsWith(". "), lang).toBe(true);
      expect(prompt.includes(`: ${ui.ctaSpecificPrefix}`), lang).toBe(false);
      expect(prompt.includes(".."), lang).toBe(false);
      expect(prompt.trim().length, lang).toBeGreaterThanOrEqual(MIN_QUESTION_CHARS);
      expect(prompt.trim().length, lang).toBeLessThanOrEqual(MAX_QUESTION_CHARS);
      expect(PLACE_HINT_RE.test(prompt.trim()), lang).toBe(true);
    }

    expect(
      buildGuideFocusPrompt(
        "Legacy prefill ending with colon:",
        GUIDE_UI_COPY.en.ctaSpecificPrefix,
        "Funeral permits in France:",
      ),
    ).toBe(
      "Legacy prefill ending with colon. Specifically regarding: Funeral permits in France. ",
    );
  });

  it("updates AskForm via fillHandle and scrolls/focuses the textarea when a chip is selected", () => {
    const fillQuestion = vi.fn();
    const scrollIntoView = vi.fn();
    const focus = vi.fn();

    const prompt = applyFocusItemSelection({
      prefillQuestion: "A family member has died in France.",
      ctaSpecificPrefix: GUIDE_UI_COPY.fr.ctaSpecificPrefix,
      itemText: "Déclaration de décès en mairie",
      fillHandle: { fillQuestion },
      questionElement: { scrollIntoView, focus },
    });

    expect(prompt).toBe(
      "A family member has died in France. Plus précisément concernant : Déclaration de décès en mairie. ",
    );
    expect(fillQuestion).toHaveBeenCalledTimes(1);
    expect(fillQuestion).toHaveBeenCalledWith(prompt);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
    expect(focus).toHaveBeenCalledTimes(1);

    expect(() =>
      applyFocusItemSelection({
        prefillQuestion: "A family member has died in France.",
        ctaSpecificPrefix: GUIDE_UI_COPY.en.ctaSpecificPrefix,
        itemText: "Estate probate",
        fillHandle: null,
        questionElement: null,
      }),
    ).not.toThrow();
  });

  it("renders localized CTA heading, focus chips, optional closingQuestion, and AskForm across locales", () => {
    const cases: Array<{ lang: string; slug: string; showClosing: boolean }> = [
      { lang: "en", slug: "sudan-bereavement-checklist", showClosing: true },
      { lang: "fr", slug: "guinea-bereavement-checklist", showClosing: true },
      { lang: "ar", slug: "sudan-bereavement-checklist", showClosing: false },
      { lang: "lu", slug: "luxembourg-bereavement-checklist", showClosing: true },
    ];

    for (const { lang, slug, showClosing } of cases) {
      const guide = getAnyCorridorGuideBySlug(slug, lang)!;
      const ui = getGuideUiCopy(lang);
      const html = renderToStaticMarkup(
        createElement(GuideCtaClient, {
          slug,
          lang,
          prefillQuestion: guide.prefillQuestion,
          closingQuestion: showClosing ? guide.closingQuestion : "",
          caseDependentItems: guide.caseDependentItems,
        }),
      );
      const decodedHtml = html
        .replace(/&#x27;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&");

      expect(decodedHtml, `${lang}/${slug}`).toContain(`id="guide-ask-form"`);
      expect(decodedHtml, `${lang}/${slug}`).toContain(ui.ctaHeading);
      expect(decodedHtml, `${lang}/${slug}`).toContain(ui.ctaFocusLabel);
      for (const item of guide.caseDependentItems) {
        expect(decodedHtml, `${lang}/${slug}`).toContain(item);
      }
      if (showClosing) {
        expect(decodedHtml, `${lang}/${slug}`).toContain(guide.closingQuestion);
      } else {
        expect(decodedHtml, `${lang}/${slug}`).not.toContain("“”");
      }
    }
  });
});

describe("GuideDemandPoll", () => {
  it("gates the pilot strictly to /en/guide/us-bereavement-checklist", () => {
    expect(isDemandPollPilotPage("en", "us-bereavement-checklist")).toBe(true);
    expect(isDemandPollPilotPage("tr", "turkey-bereavement-checklist")).toBe(false);
    expect(isDemandPollPilotPage("es", "argentina-bereavement-checklist")).toBe(false);
    expect(isDemandPollPilotPage("en", "canada-bereavement-checklist")).toBe(false);
    expect(isDemandPollPilotPage("es", "us-bereavement-checklist")).toBe(false);
  });

  it("renders the $500 boolean question without Turnstile, email inputs, or em/en dashes", () => {
    const html = renderToStaticMarkup(
      createElement(GuideDemandPoll, {
        slug: "us-bereavement-checklist",
        lang: "en",
      }),
    );
    const decoded = html
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&");

    expect(decoded).toContain("Would you pay for hands-on help with the paperwork?");
    expect(decoded).toContain("$500");
    expect(decoded).toContain(
      "Contact government agencies to clarify requirements and exact filing addresses",
    );
    expect(decoded).toContain("Yes, I’d pay $500 for this");
    expect(decoded).toContain("No, the free guide is enough");
    expect(decoded).not.toMatch(/[—–]/);
    expect(decoded).not.toContain('type="email"');
    expect(decoded).not.toContain("Keep me posted");
    expect(decoded).not.toContain("challenges.cloudflare.com");

    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../src/app/[lang]/guide/[slug]/GuideDemandPoll.tsx",
      ),
      "utf8",
    );
    expect(source).not.toMatch(/[—–]/);
  });

  it("formats selected task options cleanly for /api/contact", () => {
    const emptyMsg = formatDemandPollContactMessage("us-bereavement-checklist", []);
    expect(emptyMsg).toContain(`Offer version: ${DEMAND_POLL_OFFER_VERSION}`);
    expect(emptyMsg).toContain("Guide slug: us-bereavement-checklist");
    expect(emptyMsg).toContain("- None selected");

    const multiMsg = formatDemandPollContactMessage("us-bereavement-checklist", [
      "contact_agencies",
      "prefill_forms",
      "contact_agencies",
    ]);
    expect(multiMsg).toContain("- Contacting government agencies to clarify requirements");
    expect(multiMsg).toContain("- Pre-filling required forms for me to review & send");
    expect(multiMsg.match(/Contacting government agencies/g)).toHaveLength(1);
  });
});

describe("UsStateLookup", () => {
  it("renders all 5 state spoke links, 51 selector options, semantic comparison table without heading inside summary, and valid prefill strings", () => {
    const states = getUsStateReferences();
    const spokes = getSubdivisionSpokesForHub("us-bereavement-checklist", "en");

    const html = renderToStaticMarkup(
      createElement(UsStateLookup, {
        mode: "bereavement",
        states,
        stateGuides: spokes.map(({ guide }) => ({
          slug: guide.slug,
          subdivisionName: guide.subdivisionName ?? guide.countryOfDeath,
          subdivisionCode: guide.subdivisionCode ?? guide.countryOfDeathCode,
          title: guide.title,
          cardSummary: guide.cardSummary,
        })),
      }),
    );

    expect(html).toContain('id="us-state-lookup"');
    expect(html).toContain("<label");
    expect(html).toContain("<select");
    expect(html).toContain('role="region"');
    expect(html).toContain("<caption");
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    const summaryBlocks = html.match(/<summary[^>]*>[\s\S]*?<\/summary>/gi) ?? [];
    expect(summaryBlocks.length).toBeGreaterThan(0);
    for (const block of summaryBlocks) {
      expect(block).not.toMatch(/<h[1-6]/i);
    }
    expect(html).not.toMatch(/[—–]/);

    for (const slug of [
      "california-bereavement-checklist",
      "texas-bereavement-checklist",
      "florida-bereavement-checklist",
      "new-york-bereavement-checklist",
      "pennsylvania-bereavement-checklist",
    ]) {
      expect(html).toContain(`/en/guide/${slug}`);
    }

    const optionMatches = html.match(/<option\b/g) ?? [];
    expect(optionMatches).toHaveLength(51);

    const ny = states.find((s) => s.code === "NY")!;
    const bereavementPrefill = buildStateAskPrefill(ny, "bereavement");
    expect(PLACE_HINT_RE.test(bereavementPrefill)).toBe(true);
    expect(bereavementPrefill).toContain("New York, United States");

    const terminalPrefill = buildStateAskPrefill(ny, "terminal");
    expect(PLACE_HINT_RE.test(terminalPrefill)).toBe(true);
    expect(terminalPrefill).not.toMatch(/\b(deceased|bereavement|died|loss)\b/i);
  });
});
