import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DonationAmountSelector from "@/features/donations/DonationAmountSelector";

describe("DonationAmountSelector", () => {
  it("highlights only the selected amount, without .glass-panel overriding the highlight", () => {
    const html = renderToStaticMarkup(
      createElement(DonationAmountSelector, {
        lang: "en",
        defaultFrequency: "onetime",
        defaultAmount: 75,
        onChange: () => {},
      }),
    );
    const highlighted = (html.match(/<button[^>]*>.*?<\/button>/g) ?? []).filter((button) =>
      button.includes("ring-calm-lilac-500"),
    );

    expect(highlighted).toHaveLength(1);
    expect(highlighted[0]).toContain("€75");
    expect(highlighted[0]).not.toContain("glass-panel");
  });
});
