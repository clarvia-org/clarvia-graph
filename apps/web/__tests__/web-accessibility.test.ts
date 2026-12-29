import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/DocumentShell", () => ({ default: () => null }));

import PartnerLinkBuilder from "@/app/[lang]/partners/PartnerLinkBuilder";
import { metadata as notFoundMetadata } from "@/app/global-not-found";
import DonationAmountSelector from "@/features/donations/DonationAmountSelector";

describe("web accessibility regressions", () => {
  it("connects every partner copy field to its own label", () => {
    const html = renderToStaticMarkup(createElement(PartnerLinkBuilder, { siteLang: "en" }));
    const textareaIds = [...html.matchAll(/<textarea[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);

    expect(new Set(textareaIds).size).toBe(3);
    for (const id of textareaIds) {
      expect(html).toContain(`<label for="${id}"`);
    }
  });

  it("gives the 404 page a title", () => {
    expect(notFoundMetadata.title).toBe("Page not found | Clarvia");
  });

  it("exposes the selected donation frequency and amount", () => {
    const html = renderToStaticMarkup(
      createElement(DonationAmountSelector, {
        lang: "en",
        defaultFrequency: "onetime",
        defaultAmount: 75,
        onChange: () => {},
      }),
    );
    const pressed = html.match(/<button[^>]*aria-pressed="true"[^>]*>.*?<\/button>/g) ?? [];

    expect(pressed).toHaveLength(2);
    expect(pressed[0]).toContain("One-time");
    expect(pressed[1]).toContain("€75");
  });
});
