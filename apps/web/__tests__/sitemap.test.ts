import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { generateMetadata as generateChecklistMetadata } from "@/app/[lang]/checklist/page";
import { generateMetadata as generatePartnersMetadata } from "@/app/[lang]/partners/page";
import { FEATURED_UPDATE_DATES } from "@/content/featured-updates";
import GlobalEmployerCaregiverLeavePage from "@/app/[lang]/resources/global-employer-bereavement-caregiver-leave/page";
import CrossBorderEstateApostillePage from "@/app/[lang]/resources/cross-border-estate-apostille-reference/page";
import WorkplaceBereavementKitPage from "@/app/[lang]/resources/workplace-bereavement-kit/page";
import ServicesPage, { generateMetadata as generateServicesMetadata } from "@/app/[lang]/services/page";
import {
  ADS_FINAL_URLS,
  ASK_PATH_REDIRECTS,
  CARE_REDIRECTS,
  LANGUAGES,
  LANGUAGE_REDIRECTS,
  LEGACY_GUIDANCE_REDIRECTS,
  MEMBERSHIP_REDIRECTS,
  RESEARCH_REDIRECTS,
  RESOURCES_REDIRECTS,
  SERVICES_REDIRECTS,
  guidanceHubHreflangLanguages,
  hreflangLanguages,
} from "@/lib/i18n";

describe("sitemap", () => {
  it("includes guidance, how-it-works, checklist, guide, and EN research URLs", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(entries).toHaveLength(1102);
    expect(urls).toContain("https://clarvia.org/en/care");
    expect(urls).toContain("https://clarvia.org/en/care/terms");
    expect(urls).not.toContain("https://clarvia.org/en/care/withdraw");
    expect(urls).toContain("https://clarvia.org/en/how-it-works");
    expect(urls).toContain("https://clarvia.org/en/legal");
    expect(urls).toContain("https://clarvia.org/fr/legal");
    expect(urls).toContain("https://clarvia.org/de/legal");
    expect(urls).toContain("https://clarvia.org/lu/legal");
    expect(urls).toContain("https://clarvia.org/en/accessibility");
    expect(urls).toContain("https://clarvia.org/fr/accessibility");
    expect(urls).toContain("https://clarvia.org/de/accessibility");
    expect(urls).toContain("https://clarvia.org/lu/accessibility");
    expect(urls).toContain("https://clarvia.org/en/membership");
    expect(urls).toContain("https://clarvia.org/fr/membership");
    expect(urls).toContain("https://clarvia.org/de/membership");
    expect(urls).toContain("https://clarvia.org/lu/membership");
    expect(urls).toContain("https://clarvia.org/fr/guidance");
    expect(urls).toContain("https://clarvia.org/es/guidance");
    expect(urls).toContain("https://clarvia.org/ar/guidance");
    for (const hubUrl of [
      "https://clarvia.org/en/guidance",
      "https://clarvia.org/es/guidance",
      "https://clarvia.org/ar/guidance",
    ]) {
      const hubEntry = entries.find((entry) => entry.url === hubUrl);
      expect(hubEntry?.alternates?.languages, hubUrl).toEqual(
        guidanceHubHreflangLanguages(),
      );
    }
    expect(urls).not.toContain("https://clarvia.org/en/checklist");
    expect(urls).not.toContain("https://clarvia.org/fr/checklist");
    expect(urls).not.toContain("https://clarvia.org/de/checklist");
    expect(urls).not.toContain("https://clarvia.org/lu/checklist");
    expect(urls).toContain("https://clarvia.org/en/research");
    expect(urls).toContain(
      "https://clarvia.org/en/research/cross-border-bereavement-integration-index",
    );
    expect(urls).toContain(
      "https://clarvia.org/en/research/global-post-death-civil-registration-atlas",
    );
    expect(urls).toContain(
      "https://clarvia.org/en/research/global-advance-directives-incapacity-mandates-atlas",
    );
    expect(urls).toContain(
      "https://clarvia.org/en/resources/global-employer-bereavement-caregiver-leave",
    );
    expect(urls).toContain(
      "https://clarvia.org/en/resources/cross-border-estate-apostille-reference",
    );
    expect(urls).toContain(
      "https://clarvia.org/en/resources/workplace-bereavement-kit",
    );
    expect(urls).not.toContain("https://clarvia.org/fr/research");
    expect(urls).toContain(
      "https://clarvia.org/en/guide/luxembourg-bereavement-checklist",
    );
    expect(urls).toContain(
      "https://clarvia.org/fr/guide/luxembourg-bereavement-checklist",
    );
    expect(urls).toContain(
      "https://clarvia.org/de/guide/luxembourg-bereavement-checklist",
    );
    expect(urls).toContain(
      "https://clarvia.org/de/guide/terminal-illness-admin-luxembourg",
    );
    for (const stateSlug of [
      "california-bereavement-checklist",
      "texas-bereavement-checklist",
      "florida-bereavement-checklist",
      "new-york-bereavement-checklist",
      "pennsylvania-bereavement-checklist",
    ]) {
      expect(urls).toContain(`https://clarvia.org/en/guide/${stateSlug}`);
    }
    expect(urls).not.toContain(
      "https://clarvia.org/en/guidance/lu/registering-a-death",
    );
    expect(urls).toContain("https://clarvia.org/en/updates/ask-clarvia-launches");
    expect(urls).toContain("https://clarvia.org/ask");
    expect(urls).toContain("https://clarvia.org/en/partners");
    const partnersEntry = entries.find((entry) => entry.url === "https://clarvia.org/en/partners");
    expect(partnersEntry?.alternates?.languages).toEqual(hreflangLanguages("partners"));
    for (const lang of LANGUAGES) {
      expect(urls).toContain(`https://clarvia.org/${lang}/services`);
    }
    const servicesEntry = entries.find((entry) => entry.url === "https://clarvia.org/en/services");
    expect(servicesEntry?.alternates?.languages).toEqual(hreflangLanguages("services"));
  });

  it("marks /[lang]/checklist PoC routes as noindex while keeping partners hreflang alternates", async () => {
    const checklistMeta = await generateChecklistMetadata({
      params: Promise.resolve({ lang: "en" }),
    });
    expect(checklistMeta.robots).toEqual({ index: false, follow: true });

    const partnersMeta = await generatePartnersMetadata({
      params: Promise.resolve({ lang: "de" }),
    });
    expect(partnersMeta.alternates?.languages).toEqual(hreflangLanguages("partners"));
    expect(partnersMeta.title).toContain("Ask Clarvia auf Ihrer Website verlinken");
  });

  it("redirects retired /guidance/lu/* URLs permanently to the Luxembourg bereavement hub", () => {
    expect(LEGACY_GUIDANCE_REDIRECTS).toEqual([
      {
        source: "/fr/guidance/lu/:slug*",
        destination: "/fr/guide/luxembourg-bereavement-checklist",
        permanent: true,
      },
      {
        source: "/en/guidance/lu/:slug*",
        destination: "/en/guide/luxembourg-bereavement-checklist",
        permanent: true,
      },
      {
        source: "/de/guidance/lu/:slug*",
        destination: "/de/guide/luxembourg-bereavement-checklist",
        permanent: true,
      },
      {
        source: "/lu/guidance/lu/:slug*",
        destination: "/lu/guide/luxembourg-bereavement-checklist",
        permanent: true,
      },
    ]);
  });

  it("redirects /research and non-EN /:lang/research paths permanently to /en/research", () => {
    expect(RESEARCH_REDIRECTS).toEqual([
      { source: "/research", destination: "/en/research", permanent: true },
      { source: "/research/:slug*", destination: "/en/research/:slug*", permanent: true },
      { source: "/fr/research", destination: "/en/research", permanent: true },
      { source: "/fr/research/:slug*", destination: "/en/research/:slug*", permanent: true },
      { source: "/de/research", destination: "/en/research", permanent: true },
      { source: "/de/research/:slug*", destination: "/en/research/:slug*", permanent: true },
      { source: "/lu/research", destination: "/en/research", permanent: true },
      { source: "/lu/research/:slug*", destination: "/en/research/:slug*", permanent: true },
    ]);
  });

  it("redirects bare /resources and non-EN /:lang/resources paths permanently", () => {
    expect(RESOURCES_REDIRECTS).toEqual([
      { source: "/resources", destination: "/en/for-institutions", permanent: true },
      { source: "/en/resources", destination: "/en/for-institutions", permanent: true },
      { source: "/resources/:slug*", destination: "/en/resources/:slug*", permanent: true },
      { source: "/fr/resources", destination: "/fr/for-institutions", permanent: true },
      { source: "/fr/resources/:slug*", destination: "/en/resources/:slug*", permanent: true },
      { source: "/de/resources", destination: "/de/for-institutions", permanent: true },
      { source: "/de/resources/:slug*", destination: "/en/resources/:slug*", permanent: true },
      { source: "/lu/resources", destination: "/lu/for-institutions", permanent: true },
      { source: "/lu/resources/:slug*", destination: "/en/resources/:slug*", permanent: true },
    ]);
  });

  it("renders all 3 B2B resource pages with deterministic data and Founding Patron CTAs", async () => {
    const [hrEl, estateEl, kitEl] = await Promise.all([
      GlobalEmployerCaregiverLeavePage({ params: Promise.resolve({ lang: "en" }) }),
      CrossBorderEstateApostillePage({ params: Promise.resolve({ lang: "en" }) }),
      WorkplaceBereavementKitPage({ params: Promise.resolve({ lang: "en" }) }),
    ]);

    const hrHtml = renderToStaticMarkup(hrEl);
    expect(hrHtml).toContain("196-Country Employer Caregiver Leave");
    expect(hrHtml).toContain("Auto-digital death registration");
    expect(hrHtml).toContain("Showing 196 of 196 countries");
    expect(hrHtml).toContain('href="/en/membership?type=org&amp;billing=annual"');
    expect(hrHtml).toContain('"@type":"Dataset"');

    const estateHtml = renderToStaticMarkup(estateEl);
    expect(estateHtml).toContain("196-Country Estate Gatekeeper");
    expect(estateHtml).toContain('value="exempt_from_legalization"');
    expect(estateHtml).not.toContain('value="eu_2016_1191_exempt"');
    expect(estateHtml).toContain("Showing 196 of 196 countries");
    expect(estateHtml).toContain("Showing 200 of 200 corridors");
    expect(estateHtml).toContain('href="/en/membership?type=org&amp;billing=annual"');
    expect(estateHtml).toContain('"@type":"Dataset"');

    const kitHtml = renderToStaticMarkup(kitEl);
    expect(kitHtml).toContain("Free workplace bereavement resource kit");
    expect(kitHtml).toContain('href="/en/guide/mexico-us-bereavement-checklist"');
    expect(kitHtml).toContain('href="/en/membership?type=org&amp;billing=annual"');
  });

  it("redirects bare /services permanently to /en/services and renders /[lang]/services across all 4 locales", async () => {
    expect(SERVICES_REDIRECTS).toEqual([
      { source: "/services", destination: "/en/services", permanent: true },
    ]);
    expect(MEMBERSHIP_REDIRECTS).toEqual([
      { source: "/membership", destination: "/en/membership", permanent: true },
    ]);
    expect(CARE_REDIRECTS).toContainEqual({
      source: "/care",
      destination: "/en/care",
      permanent: true,
    });
    expect(CARE_REDIRECTS).toContainEqual({
      source: "/fr/care",
      destination: "/en/care",
      permanent: false,
    });

    for (const lang of LANGUAGES) {
      const meta = await generateServicesMetadata({ params: Promise.resolve({ lang }) });
      expect(meta.alternates?.canonical).toBe(`https://clarvia.org/${lang}/services`);
      expect(meta.alternates?.languages).toEqual(hreflangLanguages("services"));

      const html = renderToStaticMarkup(
        await ServicesPage({ params: Promise.resolve({ lang }) }),
      );
      expect(html, `/${lang}/services`).toContain("F15680");
      expect(html, `/${lang}/services`).toContain("Google Ad Grants");
      expect(html, `/${lang}/services`).toContain("Google Ads");
      expect(html, `/${lang}/services`).toContain("14");
      expect(html, `/${lang}/services`).toMatch(/100\+|plus de 100|über 100|iwwer 100/);
      expect(html, `/${lang}/services`).toContain(`href="/${lang}/contact?topic=services#contact"`);
      expect(html, `/${lang}/services`).toContain(
        `href="/${lang}/membership?type=org&amp;billing=annual"`,
      );
      expect(html, `/${lang}/services`).not.toMatch(
        /We do not take on commercial consulting|Nous ne réalisons pas de conseil pour le secteur marchand|Wir beraten keine kommerziellen Unternehmen|Mir beroden keng kommerziell Entreprisen/i,
      );
      expect(html, `/${lang}/services`).not.toMatch(/Every euro|Jeder Euro/i);
      expect(html, `/${lang}/services`).not.toContain("öffentliche Organisationen");
      expect(html, `/${lang}/services`).not.toContain("ëffentlech Organisatiounen");
      expect(html, `/${lang}/services`).not.toMatch(/mailto:/i);
      expect(html, `/${lang}/services`).not.toMatch(/@clarvia\./i);
    }
  });

  it("sets hreflang x-default to the English URL on translated pages", () => {
    const contact = sitemap().find((entry) => entry.url === "https://clarvia.org/en/contact");
    expect(contact?.alternates?.languages?.["x-default"]).toBe("https://clarvia.org/en/contact");
  });

  it("uses deterministic lastModified dates rather than generating Date.now() on every build", () => {
    const entries = sitemap();
    const ask = entries.find((entry) => entry.url === "https://clarvia.org/ask");
    const askUpdate = entries.find(
      (entry) => entry.url === "https://clarvia.org/en/updates/ask-clarvia-launches",
    );
    const home = entries.find((entry) => entry.url === "https://clarvia.org/en");
    expect(ask?.lastModified).toEqual(new Date("2026-12-22"));
    expect(askUpdate?.lastModified).toEqual(
      new Date(FEATURED_UPDATE_DATES["ask-clarvia-launches"]),
    );
    expect(home?.lastModified).toEqual(new Date("2026-12-16"));
  });
});

describe("robots.txt RFC 9309 compliance", () => {
  it("applies every core Disallow rule to every User-agent group (no isolated Allow-only named groups)", () => {
    const robotsPath = path.join(__dirname, "..", "public", "robots.txt");
    const lines = fs
      .readFileSync(robotsPath, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith("#"));

    type Group = { agents: string[]; allows: string[]; disallows: string[] };
    const groups: Group[] = [];
    let current: Group | null = null;
    let sawRuleInCurrent = false;

    for (const line of lines) {
      if (line.toLowerCase().startsWith("sitemap:")) continue;
      if (line.toLowerCase().startsWith("user-agent:")) {
        const agent = line.slice("user-agent:".length).trim();
        if (!current || sawRuleInCurrent) {
          current = { agents: [agent], allows: [], disallows: [] };
          groups.push(current);
          sawRuleInCurrent = false;
        } else {
          current.agents.push(agent);
        }
      } else if (line.toLowerCase().startsWith("allow:") && current) {
        current.allows.push(line.slice("allow:".length).trim());
        sawRuleInCurrent = true;
      } else if (line.toLowerCase().startsWith("disallow:") && current) {
        current.disallows.push(line.slice("disallow:".length).trim());
        sawRuleInCurrent = true;
      }
    }

    expect(groups.length).toBeGreaterThanOrEqual(1);
    const allAgents = groups.flatMap((g) => g.agents);
    for (const expectedBot of ["*", "Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "AdsBot-Google"]) {
      expect(allAgents).toContain(expectedBot);
    }
    const requiredDisallows = [
      "/api/",
      "/*?session_id=",
      "/*?token=",
      "/*?email=",
      "/*?donated=",
      "/*?subscribed=",
      "/ask/sent",
    ];
    for (const group of groups) {
      for (const dis of requiredDisallows) {
        expect(
          group.disallows,
          `Group [${group.agents.join(", ")}] missing Disallow: ${dis}`,
        ).toContain(dis);
      }
    }
  });
});

describe("hreflangLanguages", () => {
  it("maps Luxembourgish to lb and defaults to English", () => {
    expect(hreflangLanguages()).toMatchObject({
      en: "https://clarvia.org/en",
      fr: "https://clarvia.org/fr",
      de: "https://clarvia.org/de",
      lb: "https://clarvia.org/lu",
      "x-default": "https://clarvia.org/en",
    });
  });
});

describe("ads landing URLs", () => {
  it("sends Luxembourgish ads to /lu, not /en or /lb", () => {
    expect(ADS_FINAL_URLS.ask).toEqual({
      en: "https://clarvia.org/en",
      fr: "https://clarvia.org/fr",
      de: "https://clarvia.org/de",
      lb: "https://clarvia.org/lu",
    });
    expect(ADS_FINAL_URLS.support.lb).toBe("https://clarvia.org/lu/support");
    expect(ADS_FINAL_URLS.membership).toEqual({
      en: "https://clarvia.org/en/membership",
      fr: "https://clarvia.org/fr/membership",
      de: "https://clarvia.org/de/membership",
      lb: "https://clarvia.org/lu/membership",
    });
    expect(ADS_FINAL_URLS.ask.lb).not.toContain("/en");
    expect(ADS_FINAL_URLS.ask.lb).not.toMatch(/\/lb$/);
  });

  it("redirects Google’s lb path onto the Luxembourgish site", () => {
    expect(LANGUAGE_REDIRECTS).toEqual([
      { source: "/lb", destination: "/lu", permanent: true },
      { source: "/lb/:path*", destination: "/lu/:path*", permanent: true },
    ]);
  });

  it("sends /en/ask onto the canonical family entry without touching /ask/sent", () => {
    expect(ASK_PATH_REDIRECTS.map((row) => row.source)).toEqual([
      "/en/ask",
      "/fr/ask",
      "/de/ask",
      "/lu/ask",
    ]);
    expect(ASK_PATH_REDIRECTS.find((row) => row.source === "/lu/ask")?.destination).toBe(
      "/ask?lang=lb",
    );
  });
});

describe("llms.txt Lighthouse Agentic Browsing compliance", () => {
  it("starts with an H1, includes a blockquote summary, and formats resource lists as Markdown links", () => {
    const llmsPath = path.join(__dirname, "..", "public", "llms.txt");
    const content = fs.readFileSync(llmsPath, "utf8");

    expect(content).toMatch(/^# .+/m);
    expect(content).toMatch(/^> .+/m);
    const mdLinks = Array.from(
      content.matchAll(/^- \[[^\]]+\]\(https:\/\/[^)]+\)/gm),
    );
    expect(mdLinks.length).toBeGreaterThanOrEqual(15);
  });

  it("keeps llms.txt and llms-full.txt canonical URL counts and research links synced with sitemap.ts", () => {
    const expectedCount = sitemap().length.toLocaleString("en-US");
    const llmsTxt = fs.readFileSync(
      path.join(__dirname, "..", "public", "llms.txt"),
      "utf8",
    );
    const llmsFullTxt = fs.readFileSync(
      path.join(__dirname, "..", "public", "llms-full.txt"),
      "utf8",
    );

    expect(llmsTxt).toContain(`${expectedCount} canonical URLs`);
    expect(llmsFullTxt).toContain(`${expectedCount} canonical URLs`);
    for (const url of [
      "https://clarvia.org/en/research",
      "https://clarvia.org/en/research/cross-border-bereavement-integration-index",
      "https://clarvia.org/en/research/global-post-death-civil-registration-atlas",
      "https://clarvia.org/en/research/global-advance-directives-incapacity-mandates-atlas",
      "10.5281/zenodo.24245341",
    ]) {
      expect(llmsTxt).toContain(url);
      expect(llmsFullTxt).toContain(url);
    }
  });
});
