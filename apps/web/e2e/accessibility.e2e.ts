import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// One URL per page template, not one per localized page.
const TEMPLATES = [
  "/en",
  "/ar/guidance",
  "/en/guidance",
  "/en/guide/us-bereavement-checklist",
  "/en/checklist",
  "/en/ask",
  "/en/partners",
  "/en/support",
  "/en/membership",
  "/en/care",
  "/en/services",
  "/en/contact",
  "/en/this-page-does-not-exist",
];

// Pages that show no cookie banner.
const NO_BANNER = ["/en/this-page-does-not-exist"];

// The cookie banner appears after hydration and fades in. Waiting for it means the
// page is interactive, and stops axe from measuring contrast halfway through the fade.
async function open(page: Page, path: string) {
  await page.goto(path);
  if (NO_BANNER.includes(path)) return;
  const banner = page.locator('[role="region"][aria-labelledby="consent-title"]');
  await expect(banner).toHaveCSS("opacity", "1");
}

// Keep test runs out of analytics, and third-party widgets out of the results.
test.beforeEach(async ({ page }) => {
  await page.route(
    (url) => url.hostname !== "localhost",
    (route) => route.abort(),
  );
});

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
}

for (const path of TEMPLATES) {
  test(`axe: ${path}`, async ({ page }) => {
    await open(page, path);
    if (path === "/en/checklist") {
      await expect(page.locator("fieldset").first()).toBeVisible();
    }
    await expectNoViolations(page);
  });
}

test("mobile menu closes on Escape and returns focus to its button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/en");
  const toggle = page.locator('button[aria-controls="site-menu"]');
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("donation form exposes the selected frequency and amount", async ({ page }) => {
  await open(page, "/en/support");
  await page.getByRole("button", { name: "One-time" }).click();
  await expect(page.getByRole("button", { name: "One-time" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Monthly" })).toHaveAttribute("aria-pressed", "false");
  const amounts = page.getByRole("button", { name: /^€\d/ });
  await amounts.first().click();
  await expect(amounts.first()).toHaveAttribute("aria-pressed", "true");
});

test("custom donation amount is a labelled field with no axe violations", async ({ page }) => {
  await open(page, "/en/support");
  await page.getByRole("button", { name: /Custom amount/ }).click();
  // Text from the label only. The placeholder also contains "amount", but is no substitute.
  await expect(page.getByRole("spinbutton", { name: /Choose your own amount/ })).toBeFocused();
  await expectNoViolations(page);
});

test("checklist answers expose their selected state", async ({ page }) => {
  await open(page, "/en/checklist");
  const answer = page.locator("fieldset button[aria-pressed]").first();
  await answer.click();
  await expect(answer).toHaveAttribute("aria-pressed", "true");
});
