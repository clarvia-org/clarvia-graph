import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import GuidanceHubPage from "@/app/[lang]/guidance/page";
import CorridorGuidePage from "@/app/[lang]/guide/[slug]/page";
import {
  countryMatchScore,
  foldSearchText,
  matchesGuidanceSearch,
  type GuidanceCardItem,
} from "@/app/[lang]/guidance/GuidanceBrowser";

vi.mock("next/navigation", () => ({
  usePathname: () => "/en/guidance",
  useParams: () => ({ lang: "en" }),
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
import { GUIDE_UI_COPY, getGuideUiCopy } from "@/content/corridor-guide-ui";
import {
  allCorridorGuides,
  allCorridorGuideStaticParams,
  corridorGuidePageHreflangAlternates,
  corridorGuidePath,
  formatGuideSeoDescription,
  formatGuideSeoTitle,
  getAnyCorridorGuideBySlug,
  getCorridorGuideBySlug,
  getCrossBorderSpokesForCountry,
  getGuidePublishedDate,
  getGuideSourcesVerifiedDate,
  getParentCountryHubForSubdivision,
  getParentSingleCountryHubsForCorridor,
  getReverseCorridorGuide,
  getSubdivisionSpokesForHub,
  isNationalHubGuide,
  isSubdivisionGuide,
  publishedCorridorGuides,
  publishedCorridorGuideStaticParams,
  shortGuideCardTitle,
} from "@/content/corridor-guides";
import { getUsStateReferences } from "@/content/us-states-reference";
import { MAX_QUESTION_CHARS } from "@/app/api/ask/route";
import { buildGuideFocusPrompt } from "@/app/[lang]/guide/[slug]/GuideCtaClient";
import { MIN_QUESTION_CHARS, PLACE_HINT_RE } from "@/lib/ask-entry";

const FIRST_PERSON_SINGULAR_EN_RE =
  /\b(I|I'm|I’m|I've|I’ve|I'll|I’ll|my|me|myself)\b/;
const BEREAVEMENT_CONDOLENCE_RE =
  /\b(sorry for your loss|sorry for the loss|condolence|condolences|passed away|passing of your|bereavement|deceased)\b/i;

function normalizeSourceUrlKey(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  const cleanHost = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const cleanPath = parsed.pathname.replace(/\/+$/, "") || "/";
  return `${cleanHost}${cleanPath}${parsed.search}`.toLowerCase();
}

function extractStepNumericTokens(stepHtml: string): string[] {
  const plain = stepHtml
    .replace(/<a\s+[^>]*>\[\d+\]<\/a>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[\d+\]/g, " ")
    .replace(/\+\d[\d\s\-/()]{5,}\d/g, " ");
  const nums = new Set<string>();
  const re =
    /(?<![A-Za-z0-9])\d{1,3}(?:[.,\s]\d{3})+(?:[.,]\d+)?(?![A-Za-z0-9])|(?<![A-Za-z0-9])\d{2,}(?:[.,]\d+)?(?![A-Za-z0-9])/g;
  for (const m of plain.matchAll(re)) {
    const raw = m[0].replace(/\s+/g, "");
    if (/^\d{1,3}(?:\.\d{3})+,\d+$/.test(raw)) {
      nums.add(raw.replace(/\./g, "").replace(",", "."));
    } else if (/^\d{1,3}(?:,\d{3})+\.\d+$/.test(raw)) {
      nums.add(raw.replace(/,/g, ""));
    } else if (/^\d{1,3}(?:[.,]\d{3})+$/.test(raw)) {
      nums.add(raw.replace(/[.,]/g, ""));
    } else {
      nums.add(raw.replace(",", "."));
    }
  }
  return Array.from(nums).sort();
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Legacy 2026-10-31 allowlists: portals that do not serve HTTPS or link via national service directories.
// Ratchet shrinks as legacy guides are refreshed; no new entry may be added.
const LEGACY_HTTP_SLUGS = new Set([
  "bangladesh-bereavement-checklist",
  "kiribati-bereavement-checklist",
  "terminal-illness-admin-bangladesh",
  "terminal-illness-admin-venezuela",
  "venezuela-bereavement-checklist",
]);

const LEGACY_CONTACT_HOST_MISMATCH_SLUGS = new Set([
  "bangladesh-bereavement-checklist",
  "bosnia-and-herzegovina-bereavement-checklist",
  "chile-bereavement-checklist",
  "ecuador-bereavement-checklist",
  "ghana-bereavement-checklist",
  "kenya-bereavement-checklist",
  "lithuania-bereavement-checklist",
  "mongolia-bereavement-checklist",
  "panama-bereavement-checklist",
  "terminal-illness-admin-bangladesh",
  "terminal-illness-admin-ecuador",
  "terminal-illness-admin-panama",
  "terminal-illness-admin-serbia",
]);

function extractWordShingles(text: string, n = 5): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/\[\d+\]/g, " ")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const shingles = new Set<string>();
  if (words.length < n) return shingles;
  for (let i = 0; i <= words.length - n; i++) {
    shingles.add(words.slice(i, i + n).join(" "));
  }
  return shingles;
}

function computeJaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const item of smaller) {
    if (larger.has(item)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

describe("corridor-guides (full 597-guide global dataset + SEO Hub-and-Spoke architecture)", () => {
  it("compiles all 1,007 guide pages in the dataset (597 EN + 410 non-EN across the 14 /ask locales) with 5 steps, deep live sources, contacts, and clean HTML", () => {
    expect(allCorridorGuides().length).toBe(597);

    const allParams = allCorridorGuideStaticParams();
    expect(allParams.length).toBe(1007);

    for (const { lang, slug } of allParams) {
      const guide = getAnyCorridorGuideBySlug(slug, lang);
      expect(guide, `${lang}/${slug}`).toBeDefined();
      if (!guide) continue;

      expect(guide.steps).toHaveLength(5);
      expect(guide.steps.map((s) => s.stepNumber)).toEqual([1, 2, 3, 4, 5]);
      expect(guide.sources.length).toBeGreaterThanOrEqual(3);
      expect(guide.contacts.length).toBeGreaterThanOrEqual(2);
      expect(guide.caseDependentItems.length).toBeGreaterThanOrEqual(3);

      expect(guide.introHtml).not.toContain("`");
      expect(guide.closingQuestion.length, `${lang}/${slug}`).toBeGreaterThan(12);
      expect(
        guide.closingQuestion.endsWith("?") || guide.closingQuestion.endsWith("؟"),
        `${lang}/${slug}`,
      ).toBe(true);
      expect(guide.closingQuestion).not.toContain("*");
      expect(guide.closingQuestion).not.toContain("`");
      expect(guide.closingQuestion).not.toContain("\n");

      const combinedHtml =
        guide.introHtml +
        " " +
        guide.steps.map((s) => s.html).join(" ");
      const combinedPlain = (
        guide.introHtml +
        " " +
        guide.steps.map((s) => `${s.title} ${s.html}`).join(" ")
      )
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      const wordCount = combinedPlain.split(/\s+/).filter(Boolean).length;
      expect(wordCount, `${lang}/${slug} word count >= 450`).toBeGreaterThanOrEqual(450);

      for (const s of guide.sources) {
        expect(combinedHtml, `${lang}/${slug} source [${s.id}]`).toContain(`[${s.id}]`);
      }

      for (const step of guide.steps) {
        expect(step.html).not.toContain("`");
        expect(step.title).not.toContain("`");
        expect(step.html).not.toMatch(/<p>\s*[-*]\s+/);
        expect(step.html).toContain("<a href=");
      }

      let deepCount = 0;
      const seenSourceUrls = new Set<string>();
      for (const s of guide.sources) {
        expect(s.url).toMatch(/^https?:\/\//);
        expect(s.url).not.toContain("vertexaisearch.cloud.google.com");
        const normKey = normalizeSourceUrlKey(s.url);
        expect(
          seenSourceUrls.has(normKey),
          `${lang}/${slug} duplicate normalized source URL: ${s.url}`,
        ).toBe(false);
        seenSourceUrls.add(normKey);
        const pathname = new URL(s.url).pathname.replace(/^\/+|\/+$/g, "");
        if (pathname.length > 0) {
          deepCount += 1;
        }
      }
      expect(deepCount * 2).toBeGreaterThanOrEqual(guide.sources.length);

      for (const c of guide.contacts) {
        expect(c.website).toMatch(/^https?:\/\//);
        expect(c.website).not.toContain("vertexaisearch.cloud.google.com");
      }
    }
  });

  it("ensures prefillQuestion and focus chips satisfy length bounds, PLACE_HINT_RE, uniqueness, disambiguation, and zero clarify-bait across all 1,000 localized guide pages", () => {
    const EN_CLIFFHANGER_RE =
      /\btailored to\b|\bwhether\b|^(?:exact|specific)\b|\b(?:exact|specific)\s+(?:[a-z.]+\s+){0,2}(?:municipality|city|city\/municipality|province|state|emirate|county|commune|d[ée]partement|bundesland|consular district)\b/i;
    const NON_EN_CLIFFHANGERS = [
      "notre commune",
      "dans notre région",
      "notre région",
      "adaptées à",
      "adaptés à",
      "unsere genaue gemeinde",
      "für unsere region",
      "unsere region",
      "zugeschnitten auf",
      "nuestro municipio",
      "nuestra región",
      "nuestra provincia",
      "adaptada a",
      "adaptadas a",
      "nostro comune",
      "nella nostra regione",
      "nostra regione",
      "adattate a",
      "onze gemeente",
      "in onze regio",
      "onze regio",
      "afgestemd op",
      "naszej miejscowości",
      "w naszym regionie",
      "w naszym województwie",
      "dopasowanych do",
      "dopasowane do",
      "nosso município",
      "na nossa região",
      "nossa região",
      "adaptada ao",
      "adaptadas ao",
      "localitatea noastră",
      "în județul nostru",
      "județul nostru",
      "adaptate localității",
      "нашего города",
      "в нашем регионе",
      "нашого міста",
      "у нашому регіоні",
      "مدينتنا",
      "بلديتنا",
      "في منطقتنا",
      "منطقتنا",
      "خاصة بـ",
      "خاصة ببلديتنا",
      "خاصة بمدينتنا",
      "eis gemeng",
      "ugeschnidden op",
      "il/belediye işlemlerimiz",
      "il/ilçe belediye işlemleri",
      "bulunduğumuz ilde",
      "bulunduğumuz ilçede",
    ];
    const DISAMBIGUATED_COUNTRY_NAMES: Record<string, Partial<Record<string, string>>> = {
      FM: {
        en: "Federated States of Micronesia",
        de: "Föderierte Staaten von Mikronesien",
        es: "Estados Federados de Micronesia",
        fr: "États fédérés de Micronésie",
        it: "Stati Federati di Micronesia",
        nl: "Federale Staten van Micronesië",
        pl: "Sfederowane Stany Mikronezji",
        pt: "Estados Federados da Micronésia",
        ro: "Statele Federate ale Microneziei",
        tr: "Mikronezya Federal Devletleri",
        uk: "Федеративні Штати Мікронезії",
        ru: "Федеративные Штаты Микронезии",
        ar: "ولايات ميكرونيزيا الموحدة",
        lu: "Federéiert Staate vu Mikronesien",
      },
      GE: {
        en: "country of Georgia",
        de: "Georgien",
        es: "Georgia",
        fr: "Géorgie",
        it: "Georgia",
        nl: "Georgië",
        pl: "Gruzj",
        pt: "Geórgia",
        ro: "Georgia",
        tr: "Gürcistan",
        uk: "Грузі",
        ru: "Грузи",
        ar: "جورجيا",
        lu: "Georgien",
      },
      DM: {
        en: "Commonwealth of Dominica",
        de: "Commonwealth Dominica",
        es: "Mancomunidad de Dominica",
        fr: "Commonwealth de la Dominique",
        it: "Commonwealth di Dominica",
        nl: "Gemenebest Dominica",
        pl: "Wspólnota Dominiki",
        pt: "Comunidade da Dominica",
        ro: "Commonwealth-ul Dominica",
        tr: "Dominika Topluluğu",
        uk: "Співдружність Домініки",
        ru: "Содружество Доминики",
        ar: "كومنولث دومينيكا",
        lu: "Commonwealth vu Dominica",
      },
      WS: {
        en: "Independent State of Samoa",
        de: "Unabhängiger Staat Samoa",
        es: "Estado Independiente de Samoa",
        fr: "État indépendant des Samoa",
        it: "Stato Indipendente di Samoa",
        nl: "Onafhankelijke Staat Samoa",
        pl: "Niezależne Państwo Samoa",
        pt: "Estado Independente de Samoa",
        ro: "Statul Independent Samoa",
        tr: "Bağımsız Samoa Devleti",
        uk: "Незалежна Держава Самоа",
        ru: "Независимое Государство Самоа",
        ar: "دولة ساموا المستقلة",
        lu: "Onofhängege Staat Samoa",
      },
      GN: {
        en: "Republic of Guinea",
        de: "Republik Guinea",
        es: "República de Guinea",
        fr: "République de Guinée",
        it: "Repubblica di Guinea",
        nl: "Republiek Guinee",
        pl: "Republika Gwinei",
        pt: "República da Guiné",
        ro: "Republica Guineea",
        tr: "Gine Cumhuriyeti",
        uk: "Гвінейськ",
        ru: "Гвинейск",
        ar: "جمهورية غينيا",
        lu: "Republik Guinea",
      },
      IE: {
        en: "Republic of Ireland",
        de: "Republik Irland",
        es: "República de Irlanda",
        fr: "République d'Irlande",
        it: "Repubblica d'Irlanda",
        nl: "Republiek Ierland",
        pl: "Republika Irlandii",
        pt: "República da Irlanda",
        ro: "Republica Irlanda",
        tr: "İrlanda Cumhuriyeti",
        uk: "Республік",
        ru: "Республик",
        ar: "جمهورية أيرلندا",
        lu: "Republik Irland",
      },
    };
    const seenPrefills = new Map<string, string>();

    for (const { lang, slug } of allCorridorGuideStaticParams()) {
      const guide = getAnyCorridorGuideBySlug(slug, lang)!;
      const pf = guide.prefillQuestion;
      const idLabel = `${lang}/${slug}`;
      const ui = getGuideUiCopy(lang);

      expect(seenPrefills.has(pf), `${idLabel} duplicates ${seenPrefills.get(pf)}`).toBe(false);
      seenPrefills.set(pf, idLabel);

      expect(pf, idLabel).toBe(pf.trim());
      expect(pf.normalize("NFC"), idLabel).toBe(pf);
      expect(pf.length, idLabel).toBeGreaterThanOrEqual(MIN_QUESTION_CHARS);
      expect(pf.length, idLabel).toBeLessThanOrEqual(MAX_QUESTION_CHARS);
      expect(PLACE_HINT_RE.test(pf), `${idLabel}: ${pf}`).toBe(true);
      expect(pf.endsWith("."), `${idLabel}: ${pf}`).toBe(true);
      expect(/[?:؟\u2014]/.test(pf), `${idLabel}: ${pf}`).toBe(false);

      for (const [code, localeMap] of Object.entries(DISAMBIGUATED_COUNTRY_NAMES)) {
        if (guide.countryOfDeathCode === code || guide.citizenshipCountryCode === code) {
          const expectedName = localeMap[lang];
          expect(expectedName, `missing disambiguation map for ${code}/${lang}`).toBeDefined();
          expect(pf, `${idLabel} (${code})`).toContain(expectedName!);
        }
      }

      if (lang === "en") {
        expect(EN_CLIFFHANGER_RE.test(pf), `${idLabel}: ${pf}`).toBe(false);
        expect(FIRST_PERSON_SINGULAR_EN_RE.test(pf), `${idLabel}: ${pf}`).toBe(false);
        if (guide.category === "domestic-bereavement") {
          expect(/\brepatriation\b/i.test(pf), `${idLabel}: ${pf}`).toBe(false);
          if (/^p(?:3[1-9]|4\d|5[01])_/.test(guide.id)) {
            expect(pf, idLabel).toContain("estate probate or succession requirements");
          }
        }
        if (
          guide.category === "terminal-illness-admin" ||
          guide.category === "cross-border-terminal-illness"
        ) {
          expect(BEREAVEMENT_CONDOLENCE_RE.test(pf), `${idLabel}: ${pf}`).toBe(false);
        }
      } else {
        const lowerPf = pf.toLowerCase();
        for (const phrase of NON_EN_CLIFFHANGERS) {
          expect(lowerPf.includes(phrase), `${idLabel} (${phrase}): ${pf}`).toBe(false);
        }
      }

      for (const item of guide.caseDependentItems) {
        expect(/[?:؟\u2014]/.test(item), `${idLabel} chip: ${item}`).toBe(false);
        const combined = buildGuideFocusPrompt(pf, ui.ctaSpecificPrefix, item).trim();
        expect(combined.length, idLabel).toBeGreaterThanOrEqual(MIN_QUESTION_CHARS);
        expect(combined.length, idLabel).toBeLessThanOrEqual(MAX_QUESTION_CHARS);
        expect(PLACE_HINT_RE.test(combined), `${idLabel}: ${combined}`).toBe(true);
        expect(combined.endsWith("."), `${idLabel}: ${combined}`).toBe(true);
        expect(/[?؟\u2014]/.test(combined), `${idLabel}: ${combined}`).toBe(false);
        expect(combined.includes(`: ${ui.ctaSpecificPrefix}`), idLabel).toBe(false);

        if (lang === "en") {
          expect(EN_CLIFFHANGER_RE.test(item), `${idLabel} chip: ${item}`).toBe(false);
          expect(FIRST_PERSON_SINGULAR_EN_RE.test(combined), `${idLabel}: ${combined}`).toBe(false);
          if (
            guide.category === "terminal-illness-admin" ||
            guide.category === "cross-border-terminal-illness"
          ) {
            expect(BEREAVEMENT_CONDOLENCE_RE.test(combined), `${idLabel}: ${combined}`).toBe(false);
          }
        } else {
          const lowerItem = item.toLowerCase();
          const lowerCombined = combined.toLowerCase();
          for (const phrase of NON_EN_CLIFFHANGERS) {
            expect(lowerItem.includes(phrase), `${idLabel} chip (${phrase}): ${item}`).toBe(false);
            expect(lowerCombined.includes(phrase), `${idLabel} combined (${phrase}): ${combined}`).toBe(false);
          }
        }
      }
    }
  });

  it("publishes all 597 guides (1,007 localized pages: 597 EN + 410 non-EN, max 4 locales per guide) in sitemap.xml with exact hreflang alternates", () => {
    const published = publishedCorridorGuides("en");
    expect(published.length).toBe(597);
    expect(publishedCorridorGuideStaticParams().length).toBe(1007);

    const entries = sitemap();
    const byUrl = new Map(entries.map((e) => [e.url, e]));

    for (const guide of published) {
      expect(guide.locales.length).toBeLessThanOrEqual(4);
      expect(guide.locales).toContain("en");

      const enUrl = `https://clarvia.org${corridorGuidePath(guide.slug, "en")}`;
      const enEntry = byUrl.get(enUrl);
      expect(enEntry, enUrl).toBeDefined();

      if (guide.locales.length === 1) {
        expect(enEntry?.alternates).toBeUndefined();
      } else {
        const expectedLangs: Record<string, string> = {
          "x-default": enUrl,
        };
        for (const loc of guide.locales) {
          const hreflangCode = loc === "lu" ? "lb" : loc;
          expectedLangs[hreflangCode] = `https://clarvia.org${corridorGuidePath(guide.slug, loc)}`;
        }
        expect(enEntry?.alternates?.languages).toEqual(expectedLangs);

        for (const loc of guide.locales) {
          const locUrl = `https://clarvia.org${corridorGuidePath(guide.slug, loc)}`;
          const locEntry = byUrl.get(locUrl);
          expect(locEntry, locUrl).toBeDefined();
          expect(locEntry?.alternates?.languages).toEqual(expectedLangs);
        }
      }
    }
  });

  it("resolves relatedSlugs to valid published guides with balanced contextual inbound links (no broken or isolated links)", () => {
    const guides = publishedCorridorGuides("en");
    const inbound = new Map<string, number>();
    for (const guide of guides) {
      inbound.set(guide.slug, 0);
    }
    for (const guide of guides) {
      expect(guide.relatedSlugs.length, guide.slug).toBe(3);
      expect(new Set(guide.relatedSlugs).size, `${guide.slug} unique relatedSlugs`).toBe(3);
      expect(guide.relatedSlugs, `${guide.slug} no self-link`).not.toContain(guide.slug);
      for (const relSlug of guide.relatedSlugs) {
        expect(getCorridorGuideBySlug(relSlug, "en"), `${guide.slug} -> ${relSlug}`).toBeDefined();
        inbound.set(relSlug, (inbound.get(relSlug) ?? 0) + 1);
      }
    }
    for (const [slug, count] of inbound.entries()) {
      expect(count, `${slug} relatedSlugs inbound >= 2`).toBeGreaterThanOrEqual(2);
      expect(count, `${slug} relatedSlugs inbound <= 10`).toBeLessThanOrEqual(10);
    }
  });

  it("enforces institutional 'we' voice, hides lex@clarvia.org, and never offers bereavement condolences on pre-death guides", () => {
    expect(JSON.stringify(GUIDE_UI_COPY).toLowerCase()).not.toContain("lex@");
    expect(JSON.stringify(allCorridorGuides()).toLowerCase()).not.toContain(
      "lex@clarvia.org",
    );

    for (const guide of allCorridorGuides()) {
      const enGuide = getAnyCorridorGuideBySlug(guide.slug, "en")!;
      const introText = enGuide.introHtml.replace(/<[^>]+>/g, " ");
      expect(
        FIRST_PERSON_SINGULAR_EN_RE.test(introText),
        `${guide.id} introHtml has 1p singular: ${introText}`,
      ).toBe(false);
      expect(
        FIRST_PERSON_SINGULAR_EN_RE.test(enGuide.closingQuestion),
        `${guide.id} closingQuestion has 1p singular: ${enGuide.closingQuestion}`,
      ).toBe(false);

      if (
        guide.category === "cross-border-terminal-illness" ||
        guide.category === "terminal-illness-admin"
      ) {
        expect(
          BEREAVEMENT_CONDOLENCE_RE.test(introText),
          `${guide.id} pre-death guide has bereavement condolence: ${introText}`,
        ).toBe(false);
      }
    }
  });

  it("wires the SEO Hub-and-Spoke architecture across all 392 single-country hubs (196 jurisdictions) and 200 cross-border corridors", () => {
    expect(GUIDE_UI_COPY.en.abroadHubHeading).toBe(
      "If the Deceased or an Heir Lives Abroad",
    );
    for (const [loc, copy] of Object.entries(GUIDE_UI_COPY)) {
      if (loc !== "en") {
        expect(copy.abroadHubHeading, loc).not.toContain("If the Deceased");
      }
      expect(copy.abroadHubHeading.length).toBeGreaterThan(10);
      expect(copy.abroadHubIntro("France").length).toBeGreaterThan(20);
      expect(copy.abroadHubTriggers("France")).toHaveLength(3);
      expect(copy.abroadHubCorridorsLabel("France").length).toBeGreaterThan(10);
      expect(copy.abroadHubCtaPrompt("France").length).toBeGreaterThan(20);
      expect(copy.abroadHubCtaButton.length).toBeGreaterThan(5);
      expect(copy.parentHubsHeading.length).toBeGreaterThan(10);
    }

    const guides = publishedCorridorGuides("en");
    const singleCountryHubs = guides.filter((g) => isNationalHubGuide(g));
    const subdivisionSpokes = guides.filter((g) => isSubdivisionGuide(g));
    const crossBorderCorridors = guides.filter(
      (g) => g.countryOfDeathCode !== g.citizenshipCountryCode,
    );

    expect(singleCountryHubs.length).toBe(392);
    expect(subdivisionSpokes.length).toBe(5);
    expect(crossBorderCorridors.length).toBe(200);

    const usStateSpokes = getSubdivisionSpokesForHub("us-bereavement-checklist", "en");
    expect(usStateSpokes.map((s) => s.guide.subdivisionCode)).toEqual([
      "US-CA",
      "US-FL",
      "US-NY",
      "US-PA",
      "US-TX",
    ]);
    for (const spoke of subdivisionSpokes) {
      const parent = getParentCountryHubForSubdivision(spoke, "en");
      expect(parent?.guide.slug).toBe("us-bereavement-checklist");
    }

    const distinctHubCountryCodes = new Set(
      singleCountryHubs.map((g) => g.countryOfDeathCode),
    );
    expect(distinctHubCountryCodes.size).toBe(196);

    let hubsWithSpokes = 0;
    for (const hub of singleCountryHubs) {
      const spokes = getCrossBorderSpokesForCountry(
        hub.countryOfDeathCode,
        hub.category,
        "en",
      );
      if (spokes.length > 0) {
        hubsWithSpokes += 1;
        for (const { guide: spoke } of spokes) {
          expect(spoke.countryOfDeathCode).not.toBe(
            spoke.citizenshipCountryCode,
          );
          expect(
            spoke.countryOfDeathCode === hub.countryOfDeathCode ||
              spoke.citizenshipCountryCode === hub.countryOfDeathCode,
          ).toBe(true);
        }
      }
    }
    expect(hubsWithSpokes).toBeGreaterThanOrEqual(50);

    for (const corridor of crossBorderCorridors) {
      const parentHubs = getParentSingleCountryHubsForCorridor(corridor, "en");
      expect(parentHubs.length, corridor.slug).toBe(2);
      expect(parentHubs.map((h) => h.guide.countryOfDeathCode)).toEqual([
        corridor.countryOfDeathCode,
        corridor.citizenshipCountryCode,
      ]);
    }
  });

  it("folds accents and matches multilingual country aliases in GuidanceBrowser search", () => {
    const cards: GuidanceCardItem[] = publishedCorridorGuides("en").map((g) => ({
      slug: g.slug,
      href: corridorGuidePath(g.slug, "en"),
      targetLang: "en",
      localLabel: null,
      category: g.category,
      macroRegion: "europe",
      countryOfDeath: g.countryOfDeath,
      countryOfDeathEn: g.countryOfDeath,
      countryOfDeathCode: g.countryOfDeathCode,
      ...(g.subdivisionCode ? { subdivisionCode: g.subdivisionCode } : {}),
      ...(g.subdivisionName ? { subdivisionName: g.subdivisionName } : {}),
      citizenshipCountry: g.citizenshipCountry,
      citizenshipCountryEn: g.citizenshipCountry,
      citizenshipCountryCode: g.citizenshipCountryCode,
      title: g.title,
      cardSummary: g.cardSummary,
    }));

    const search = (q: string) =>
      cards.filter((item) => matchesGuidanceSearch(item, q));

    expect(search("cote d'ivoire").length).toBeGreaterThanOrEqual(2);
    expect(search("etats-unis").length).toBe(49);
    expect(search("suede").length).toBeGreaterThanOrEqual(2);
    expect(search("letzebuerg").length).toBeGreaterThanOrEqual(3);
    expect(search("USA").length).toBe(49);
    expect(search("California").length).toBeGreaterThanOrEqual(1);
    expect(search("Texas").length).toBeGreaterThanOrEqual(1);
    expect(search("Florida").length).toBeGreaterThanOrEqual(1);
    expect(search("New York").length).toBeGreaterThanOrEqual(1);
    expect(search("Pennsylvania").length).toBeGreaterThanOrEqual(1);
    expect(search("US-CA").length).toBe(1);
    expect(search("UK").length).toBe(51);
    expect(search("UK Spain").length).toBeGreaterThanOrEqual(2);
    expect(search("UAE").length).toBe(8);
    expect(search("Holland").length).toBeGreaterThanOrEqual(8);
    expect(search("pension").length).toBeGreaterThan(0);
    expect(search("burial").length).toBeGreaterThan(0);
    expect(search("probate").length).toBeGreaterThan(0);

    // Multilingual topic & document search aliases
    const ieProbate = search("ireland probate");
    expect(ieProbate.some((c) => c.slug === "ireland-bereavement-checklist")).toBe(true);
    expect(ieProbate.every((c) => c.category.includes("bereavement"))).toBe(true);

    const frActe = search("france acte de deces");
    expect(frActe.some((c) => c.slug === "france-bereavement-checklist")).toBe(true);
    expect(frActe.every((c) => c.category.includes("bereavement"))).toBe(true);

    const deSterbe = search("germany sterbeurkunde");
    expect(deSterbe.some((c) => c.slug === "germany-bereavement-checklist")).toBe(true);
    expect(deSterbe.every((c) => c.category.includes("bereavement"))).toBe(true);

    const dePatienten = search("germany patientenverfugung");
    expect(dePatienten.some((c) => c.slug === "terminal-illness-admin-germany")).toBe(true);
    expect(dePatienten.every((c) => c.category.includes("terminal-illness"))).toBe(true);

    const ukLivingWill = search("uk living will");
    expect(ukLivingWill.some((c) => c.slug === "terminal-illness-admin-uk")).toBe(true);
    expect(ukLivingWill.every((c) => c.category.includes("terminal-illness"))).toBe(true);

    const ukPoa = search("uk power of attorney");
    expect(ukPoa.some((c) => c.slug === "terminal-illness-admin-uk")).toBe(true);
    expect(ukPoa.every((c) => c.category.includes("terminal-illness"))).toBe(true);

    const trRepat = search("turkey repatriation");
    expect(trRepat.some((c) => c.slug === "turkey-germany-bereavement-checklist")).toBe(true);
    const trLeichenpass = search("turkey leichenpass");
    expect(trLeichenpass.some((c) => c.slug === "turkey-germany-bereavement-checklist")).toBe(true);
    expect(trLeichenpass.every((c) => c.category === "cross-border-bereavement")).toBe(true);

    const esHerencia = search("spain herencia");
    expect(esHerencia.some((c) => c.slug === "spain-bereavement-checklist")).toBe(true);

    // Trailing/leading punctuation must not break queries
    expect(
      search("ireland, probate?").some((c) => c.slug === "ireland-bereavement-checklist"),
    ).toBe(true);
    expect(
      search("germany, sterbeurkunde!").some((c) => c.slug === "germany-bereavement-checklist"),
    ).toBe(true);

    // Short generic words must not false-match via topic-alias substrings (e.g. test/testament, enter/enterrement, post/apostille)
    expect(search("enter").length).toBeLessThan(20);
    expect(search("test").length).toBeLessThan(50);

    // 2-letter country codes must never be polluted by multi-word prepositional aliases
    const deCodeOnly = search("de");
    expect(deCodeOnly.length).toBeGreaterThan(0);
    expect(
      deCodeOnly.every(
        (c) =>
          c.countryOfDeathCode === "DE" ||
          c.citizenshipCountryCode === "DE" ||
          /\bde\b/i.test(`${c.title} ${c.cardSummary}`),
      ),
    ).toBe(true);

    // Prepositions inside matched topic phrases must not inflate countryMatchScore
    const cardBySlug = new Map(cards.map((c) => [c.slug, c]));
    const deBereavementCard = cardBySlug.get("germany-bereavement-checklist")!;
    const deTerminalCard = cardBySlug.get("terminal-illness-admin-germany")!;
    const usTerminalCard = cardBySlug.get("terminal-illness-admin-us")!;
    const uaeBereavementCard = cardBySlug.get("uae-bereavement-checklist")!;
    const franceGermanyCard = cardBySlug.get("france-germany-bereavement-checklist")!;
    const franceUkCard = cardBySlug.get("france-uk-bereavement-checklist")!;

    expect(countryMatchScore(deBereavementCard, "acte de décès")).toBe(0);
    expect(countryMatchScore(deTerminalCard, "fin de vie")).toBe(0);
    expect(countryMatchScore(usTerminalCard, "power of attorney")).toBe(0);
    expect(countryMatchScore(uaeBereavementCard, "after a death")).toBe(0);
    expect(countryMatchScore(deBereavementCard, "de")).toBe(1);
    expect(countryMatchScore(deBereavementCard, "de acte de décès")).toBe(1);
    expect(countryMatchScore(franceGermanyCard, "france acte de décès")).toBe(
      countryMatchScore(franceUkCard, "france acte de décès"),
    );
  });

  it("prioritizes selected site language (fr, de, lu) across Phase 3 multi-locale guides", () => {
    const frPublished = publishedCorridorGuides("fr");
    const dePublished = publishedCorridorGuides("de");
    const luPublished = publishedCorridorGuides("lu");

    expect(frPublished.length).toBe(98);
    expect(dePublished.length).toBe(51);
    expect(luPublished.length).toBe(2);

    // Phase 3 L2 translations resolve natively on /fr, /de, and /lu
    expect(getCorridorGuideBySlug("spain-france-bereavement-checklist", "fr")?.title).toContain("Espagne");
    expect(getCorridorGuideBySlug("france-germany-bereavement-checklist", "de")?.title).toContain("Frankreich");
    expect(getCorridorGuideBySlug("luxembourg-bereavement-checklist", "de")?.title).toContain("Luxemburg");
    expect(getCorridorGuideBySlug("terminal-illness-admin-luxembourg", "de")?.title).toContain("Luxemburg");
    expect(getCorridorGuideBySlug("luxembourg-bereavement-checklist", "lu")?.title).toContain("Lëtzebuerg");
  });

  it("enforces all 5 factual validation layers (treaty signatory matrix, statutory thresholds, multi-locale citation/contact parity, zero dead/soft-404/wrong-audience URLs, and zero generic WHO/WB/UNICEF/UNDP/SSA-SSPTW proxy sources)", () => {
    const STRASBOURG_1973 = new Set([
      "AD", "AT", "BE", "CY", "CZ", "EE", "FI", "FR", "GR", "IS",
      "LV", "LT", "LU", "MD", "NL", "NO", "PT", "SK", "SI", "ES",
      "SE", "CH", "TR", "UA",
    ]);
    const BERLIN_1937 = new Set([
      "AT", "BE", "CL", "CZ", "DK", "EG", "FR", "DE", "IT", "MX",
      "NL", "PT", "RO", "SK", "CH", "TR", "CD",
    ]);
    const NEGATION_RE =
      /\b(not a (?:party|signatory|contracting|member)|not party|non-party|non-signatory|not bound by|opted out|opt-out|neither .* nor|do not apply|does not apply|not issued|not applicable|cannot be apostilled|does not issue apostilles|rather than an apostille|instead of an apostille|no apostille|not yet issuing)\b/i;

    const FORBIDDEN_DEAD_OR_WRONG_URLS = new Set([
      "https://consumer.ftc.gov/articles/ftc-funeral-rule",
      "https://www.mea.gov.in/apostille.htm",
      "https://www.pv.at/web/pflege-betreuung/pflegegeld",
      "https://www.testamentsregister.de/de/sterbefallmitteilung",
      "https://www.testamentsregister.de/en",
    ]);

    const FORBIDDEN_PROXY_DOMAINS = [
      "academia.edu",
      "aljazeera.com",
      "amnesty.org",
      "baochinhphu.vn",
      "bbc.co.uk",
      "bbc.com",
      "bham.ac.uk",
      "britannica.com",
      "brookings.edu",
      "chinadaily.com.cn",
      "clientearth.fr",
      "clientearth.org",
      "cnn.com",
      "cornell.edu",
      "crin.org",
      "droitcamerounais.info",
      "dw.com",
      "ecoi.net",
      "france24.com",
      "hrw.org",
      "icj.org",
      "jafbase.fr",
      "jstor.org",
      "lefaso.net",
      "medium.com",
      "nationalityforall.org",
      "nrc.no",
      "nytimes.com",
      "oceaniacommons.net",
      "paho.org",
      "quora.com",
      "reddit.com",
      "reliefweb.int",
      "researchgate.net",
      "reuters.com",
      "scmp.com",
      "scribd.com",
      "southsudanngoforum.org",
      "ssrn.com",
      "theguardian.com",
      "uliege.be",
      "undp.org",
      "unicef.org",
      "unife.it",
      "who.int",
      "wikidata.org",
      "wikimedia.org",
      "wikipedia.org",
      "wordpress.com",
      "worldbank.org",
      "xinhuanet.com",
      "youtube.com",
    ];
    const FORBIDDEN_PROXY_HOST_PREFIXES = ["etheses.", "orbi.", "dspace."];
    const FORBIDDEN_PROXY_HOST_SUBSTRINGS = ["blogspot."];
    const FORBIDDEN_PROXY_PATH_SUBSTRINGS = [
      "ssa.gov/policy/docs/progdesc/ssptw",
      "ilovepdf",
      "smallpdf",
      "/detail.aspx/detail.aspx",
    ];
    const isForbiddenProxyUrl = (rawUrl: string): boolean => {
      const lowerUrl = rawUrl.toLowerCase();
      const host = new URL(rawUrl).hostname.toLowerCase();
      return (
        FORBIDDEN_PROXY_DOMAINS.some(
          (dom) => host === dom || host.endsWith(`.${dom}`),
        ) ||
        FORBIDDEN_PROXY_HOST_PREFIXES.some((pfx) => host.startsWith(pfx)) ||
        FORBIDDEN_PROXY_HOST_SUBSTRINGS.some((sub) => host.includes(sub)) ||
        FORBIDDEN_PROXY_PATH_SUBSTRINGS.some((sub) => lowerUrl.includes(sub))
      );
    };
    const isNfcNormalizedUrl = (rawUrl: string): boolean => {
      let decoded = rawUrl;
      try {
        decoded = decodeURIComponent(rawUrl);
      } catch (err) {
        if (!(err instanceof URIError)) throw err;
      }
      return decoded.normalize("NFC") === decoded;
    };

    expect(isForbiddenProxyUrl("https://apps.who.int/iris/handle/10665/123")).toBe(true);
    expect(isForbiddenProxyUrl("https://en.wikipedia.org/wiki/Fiji")).toBe(true);
    expect(isForbiddenProxyUrl("https://www.chinadaily.com.cn/a/2020/01/01.html")).toBe(true);
    expect(isForbiddenProxyUrl("https://www.nrc.no/resources/reports/example")).toBe(true);
    expect(isForbiddenProxyUrl("https://reliefweb.int/report/world/example")).toBe(true);
    expect(isForbiddenProxyUrl("https://etheses.bham.ac.uk/id/eprint/1234")).toBe(true);
    expect(isForbiddenProxyUrl("https://jafbase.fr/docAfrica/Burundi/code.pdf")).toBe(true);
    expect(isForbiddenProxyUrl("https://medium.com/@author/post")).toBe(true);
    expect(isForbiddenProxyUrl("https://example.blogspot.fr/2026/01/guide.html")).toBe(true);
    expect(isForbiddenProxyUrl("https://www.reddit.com/r/legaladvice/comments/123")).toBe(true);
    expect(
      isForbiddenProxyUrl(
        "https://www.ssa.gov/policy/docs/progdesc/ssptw/2018-2019/asia/fiji.html",
      ),
    ).toBe(true);
    expect(
      isForbiddenProxyUrl("https://www.gov.uk/guidance/when-someone-dies-in-myanmar"),
    ).toBe(false);
    expect(isNfcNormalizedUrl("https://example.gov/cafe%CC%81")).toBe(false);
    expect(isNfcNormalizedUrl("https://example.gov/caf%C3%A9")).toBe(true);
    expect(isNfcNormalizedUrl("https://example.gov/%E0%A4%A")).toBe(true);

    const ENTITY_MAP: Record<string, string> = {
      "&amp;": "&",
      "&quot;": '"',
      "&#39;": "'",
      "&apos;": "'",
      "&nbsp;": " ",
    };

    const unescapeHtml = (html: string) =>
      html
        .replace(/<[^>]+>/g, " ")
        .replace(/&(?:amp|quot|#39|apos|nbsp);/g, (m) => ENTITY_MAP[m] ?? m)
        .replace(/\s+/g, " ")
        .trim();

    const observedLegacyHttpSlugs = new Set<string>();
    const observedLegacyHostMismatchSlugs = new Set<string>();

    expect(extractStepNumericTokens("<p>EUR 1.234,56 and 2.907.136 TL</p>")).toEqual([
      "1234.56",
      "2907136",
    ]);
    expect(extractStepNumericTokens("<p>EUR 1,234.56 and 2,907,136 TL</p>")).toEqual([
      "1234.56",
      "2907136",
    ]);

    for (const enGuide of allCorridorGuides()) {
      const c1 = enGuide.countryOfDeathCode;
      const c2 = enGuide.citizenshipCountryCode;
      const enFullText = unescapeHtml(
        `${enGuide.introHtml}. ${enGuide.steps.map((s) => `${s.title}. ${s.html}`).join(" ")}`,
      );

      // Layer 1: Treaty & Convention Signatory Matrix
      expect(enFullText.toLowerCase(), `${enGuide.id} 1975 Strasbourg`).not.toContain(
        "1975 strasbourg",
      );
      const sentences = enFullText.split(/(?<=[.;])\s+/);
      for (const sent of sentences) {
        if (NEGATION_RE.test(sent)) continue;
        const low = sent.toLowerCase();
        if (
          low.includes("strasbourg") &&
          (low.includes("agreement") ||
            low.includes("convention") ||
            low.includes("laissez-passer") ||
            low.includes("leichenpass"))
        ) {
          if (c1 !== c2) {
            expect(
              STRASBOURG_1973.has(c1) && STRASBOURG_1973.has(c2),
              `${enGuide.id} (${c1}->${c2}) positive Strasbourg 1973 claim: ${sent}`,
            ).toBe(true);
          } else {
            expect(
              STRASBOURG_1973.has(c1),
              `${enGuide.id} (${c1}) positive Strasbourg 1973 claim: ${sent}`,
            ).toBe(true);
          }
        }
        if (
          low.includes("berlin") &&
          (low.includes("agreement") ||
            low.includes("convention") ||
            low.includes("arrangement"))
        ) {
          if (c1 !== c2) {
            expect(
              BERLIN_1937.has(c1) && BERLIN_1937.has(c2),
              `${enGuide.id} (${c1}->${c2}) positive Berlin 1937 claim: ${sent}`,
            ).toBe(true);
          } else {
            expect(
              BERLIN_1937.has(c1),
              `${enGuide.id} (${c1}) positive Berlin 1937 claim: ${sent}`,
            ).toBe(true);
          }
        }
      }

      // Layer 2: Statutory Thresholds & Fees
      if (
        [
          "p34_new_zealand_bereavement_checklist",
          "p55_terminal_illness_admin_new_zealand",
          "p131_new_zealand_us_bereavement",
          "p178_new_zealand_uk_bereavement",
          "p179_uk_new_zealand_bereavement",
        ].includes(enGuide.id)
      ) {
        expect(enFullText, `${enGuide.id} NZD 40,000`).toContain("40,000");
        expect(enFullText, `${enGuide.id} outdated NZD 15,000`).not.toContain("15,000");
      }
      if (enGuide.id === "p24_germany_poland_bereavement") {
        expect(enFullText.toLowerCase(), `${enGuide.id} outdated 50 EUR`).not.toContain(
          "50 eur",
        );
      }
      if (enGuide.id === "p531_fiji_bereavement_checklist") {
        expect(enFullText.toLowerCase(), `${enGuide.id} 7-day statutory death deadline`).toContain(
          "7 days",
        );
        expect(
          enFullText.toLowerCase(),
          `${enGuide.id} must not apply 60-day birth rule to death registration`,
        ).not.toMatch(/register(?:ed|ing)?\s+(?:the\s+)?death\s+within\s+(?:2\s+months|two\s+months|60\s+days)/);
      }

      if (enGuide.id === "p538_terminal_illness_admin_kazakhstan") {
        expect(
          enGuide.steps[4]?.html.toLowerCase(),
          `${enGuide.id} step 5 Hague Apostille`,
        ).toContain("apostille");
        expect(
          enGuide.steps[4]?.html,
          `${enGuide.id} step 5 cites HCCH [6]`,
        ).toContain(">[6]</a>");
        expect(
          enGuide.steps[1]?.html,
          `${enGuide.id} step 2 does not mis-cite HCCH [6]`,
        ).not.toContain(">[6]</a>");
      }

      // Layer 3 & Layer 4 across all locales of this guide
      expect(ISO_DATE_RE.test(enGuide.lastReviewed), `${enGuide.id} lastReviewed ISO date`).toBe(
        true,
      );
      if (enGuide.sourcesVerifiedAt !== undefined) {
        expect(
          ISO_DATE_RE.test(enGuide.sourcesVerifiedAt),
          `${enGuide.id} sourcesVerifiedAt ISO date`,
        ).toBe(true);
        expect(
          enGuide.sourcesVerifiedAt <= enGuide.lastReviewed,
          `${enGuide.id} sourcesVerifiedAt (${enGuide.sourcesVerifiedAt}) <= lastReviewed (${enGuide.lastReviewed})`,
        ).toBe(true);
      }

      const enStepCites = enGuide.steps.map((s) =>
        Array.from(new Set(Array.from(s.html.matchAll(/\[(\d+)\]/g), (m) => m[1]))).sort(),
      );
      const enStepNums = enGuide.steps.map((s) => extractStepNumericTokens(s.html));
      const enContactMeta = enGuide.contacts.map((c) => ({
        id: c.id,
        source_id: c.source_id,
        website: c.website,
        phone: c.phone,
        email: c.email,
      }));

      for (const loc of enGuide.locales) {
        const view = getAnyCorridorGuideBySlug(enGuide.slug, loc)!;
        const prefix = `${enGuide.id}:${loc}`;
        const combinedHtml = `${view.introHtml} ${view.steps.map((s) => s.html).join(" ")}`;
        const combinedPlain = unescapeHtml(combinedHtml);

        expect(combinedHtml, `${prefix} em-dash`).not.toContain("\u2014");
        expect(view.closingQuestion, `${prefix} closingQuestion em-dash`).not.toContain(
          "\u2014",
        );
        expect(combinedHtml, `${prefix} truncated (.S.`).not.toContain("(.S.");
        expect(combinedHtml, `${prefix} unclosed ALO)`).not.toMatch(/<(?:strong|em)>ALO\)/);

        for (const tag of ["strong", "em", "span", "a", "p", "ul", "li"]) {
          const openCount = Array.from(
            combinedHtml.matchAll(new RegExp(`<${tag}\\b[^>]*>`, "gi")),
          ).length;
          const closeCount = Array.from(
            combinedHtml.matchAll(new RegExp(`</${tag}\\s*>`, "gi")),
          ).length;
          expect(openCount, `${prefix} balanced <${tag}> tags`).toBe(closeCount);
        }

        if (enGuide.id === "p538_terminal_illness_admin_kazakhstan" && loc === "ru") {
          expect(
            view.steps[4]?.html.toLowerCase(),
            `${prefix} step 5 Hague Apostille`,
          ).toContain("апостил");
        }

        const verifiedDate = getGuideSourcesVerifiedDate(enGuide);
        const requireHttps =
          verifiedDate >= "2026-11-14" || !LEGACY_HTTP_SLUGS.has(enGuide.slug);
        const requireHostParity =
          verifiedDate >= "2026-11-14" ||
          !LEGACY_CONTACT_HOST_MISMATCH_SLUGS.has(enGuide.slug);
        const sourceMap = new Map(view.sources.map((s) => [s.id, s.url]));
        for (const m of combinedHtml.matchAll(/<a\s+href="([^"]+)"[^>]*>\[(\d+)\]<\/a>/g)) {
          const hrefUrl = m[1].replace(/&amp;/g, "&");
          const citeId = Number(m[2]);
          expect(hrefUrl, `${prefix} citation [${citeId}] href`).toBe(
            sourceMap.get(citeId),
          );
        }
        for (const m of combinedHtml.matchAll(/<a\s+[^>]*href="(https?:\/\/[^"]+)"/gi)) {
          const inlineUrl = m[1].replace(/&amp;/g, "&");
          expect(
            isForbiddenProxyUrl(inlineUrl),
            `${prefix} forbidden proxy inline URL: ${inlineUrl}`,
          ).toBe(false);
          expect(
            isNfcNormalizedUrl(inlineUrl),
            `${prefix} non-NFC inline URL: ${inlineUrl}`,
          ).toBe(true);
          if (!inlineUrl.startsWith("https://")) {
            observedLegacyHttpSlugs.add(enGuide.slug);
          }
          if (requireHttps) {
            expect(
              inlineUrl.startsWith("https://"),
              `${prefix} non-HTTPS inline URL: ${inlineUrl}`,
            ).toBe(true);
          }
        }

        for (const c of view.contacts) {
          expect(
            combinedPlain.toLowerCase().includes(c.name.trim().toLowerCase()),
            `${prefix} contact ${c.name} in prose`,
          ).toBe(true);
          expect(FORBIDDEN_DEAD_OR_WRONG_URLS.has(c.website), `${prefix} dead contact URL`).toBe(
            false,
          );
          expect(
            isForbiddenProxyUrl(c.website),
            `${prefix} forbidden proxy contact URL: ${c.website}`,
          ).toBe(false);
          expect(
            isNfcNormalizedUrl(c.website),
            `${prefix} non-NFC contact URL: ${c.website}`,
          ).toBe(true);
          const linkedSource = view.sources.find((s) => s.id === c.source_id);
          expect(
            linkedSource,
            `${prefix} contact ${c.name} missing source_id=${c.source_id}`,
          ).toBeDefined();
          if (!c.website.startsWith("https://")) {
            observedLegacyHttpSlugs.add(enGuide.slug);
          }
          if (requireHttps) {
            expect(
              c.website.startsWith("https://"),
              `${prefix} non-HTTPS contact URL: ${c.website}`,
            ).toBe(true);
          }
          const contactHost = new URL(c.website).hostname.toLowerCase().replace(/^www\./, "");
          const sourceHost = new URL(linkedSource!.url).hostname
            .toLowerCase()
            .replace(/^www\./, "");
          if (contactHost !== sourceHost) {
            observedLegacyHostMismatchSlugs.add(enGuide.slug);
          }
          if (requireHostParity) {
            expect(
              contactHost,
              `${prefix} contact ${c.name} host mismatch with source [${c.source_id}]`,
            ).toBe(sourceHost);
          }
        }

        for (const s of view.sources) {
          expect(FORBIDDEN_DEAD_OR_WRONG_URLS.has(s.url), `${prefix} dead source URL`).toBe(
            false,
          );
          expect(
            isForbiddenProxyUrl(s.url),
            `${prefix} forbidden proxy source URL: ${s.url}`,
          ).toBe(false);
          expect(
            isNfcNormalizedUrl(s.url),
            `${prefix} non-NFC source URL: ${s.url}`,
          ).toBe(true);
          if (!s.url.startsWith("https://")) {
            observedLegacyHttpSlugs.add(enGuide.slug);
          }
          if (requireHttps) {
            expect(
              s.url.startsWith("https://"),
              `${prefix} non-HTTPS source URL: ${s.url}`,
            ).toBe(true);
          }
          expect(s.url, `${prefix} physician-only URL`).not.toContain(
            "/medecin/exercice-liberal/",
          );
        }

        if (loc !== "en") {
          const locStepCites = view.steps.map((s) =>
            Array.from(new Set(Array.from(s.html.matchAll(/\[(\d+)\]/g), (m) => m[1]))).sort(),
          );
          expect(locStepCites, `${prefix} step citation parity vs EN`).toEqual(
            enStepCites,
          );
          if (verifiedDate >= "2026-12-09" && loc !== "ar") {
            const locStepNums = view.steps.map((s) => extractStepNumericTokens(s.html));
            expect(locStepNums, `${prefix} step numeric parity vs EN`).toEqual(enStepNums);
          }
          const locContactMeta = view.contacts.map((c) => ({
            id: c.id,
            source_id: c.source_id,
            website: c.website,
            phone: c.phone,
            email: c.email,
          }));
          expect(locContactMeta, `${prefix} contact metadata parity vs EN`).toEqual(
            enContactMeta,
          );
        }
      }
    }

    // Ratchet-shrink assertions: remove allowlisted slugs once their legacy URLs/hosts are refreshed
    expect(Array.from(observedLegacyHttpSlugs).sort()).toEqual(
      Array.from(LEGACY_HTTP_SLUGS).sort(),
    );
    expect(Array.from(observedLegacyHostMismatchSlugs).sort()).toEqual(
      Array.from(LEGACY_CONTACT_HOST_MISMATCH_SLUGS).sort(),
    );
  });

  it("optimizes SERP titles, meta descriptions, self-referencing hreflang, and 196/196 same-country sibling cross-links", () => {
    const guides = publishedCorridorGuides("en");
    const domestic = guides.filter(
      (g) => !isSubdivisionGuide(g) && g.category === "domestic-bereavement",
    );
    const terminal = guides.filter(
      (g) => !isSubdivisionGuide(g) && g.category === "terminal-illness-admin",
    );

    const usHub = getCorridorGuideBySlug("us-bereavement-checklist", "en")!;
    expect(usHub.title).toContain("in the United States");
    const geBereavement = getCorridorGuideBySlug("georgia-bereavement-checklist", "en")!;
    const geTerminal = getCorridorGuideBySlug("terminal-illness-admin-georgia", "en")!;
    expect(formatGuideSeoTitle(geBereavement, "en")).toContain("Georgia (Country)");
    expect(formatGuideSeoTitle(geTerminal, "en")).toContain("Georgia (Country)");

    for (const d of domestic) {
      const sibling = terminal.find(
        (t) => t.countryOfDeathCode === d.countryOfDeathCode,
      )!;
      expect(d.relatedSlugs, d.slug).toContain(sibling.slug);
      expect(sibling.relatedSlugs, sibling.slug).toContain(d.slug);
    }

    const titleLengths: number[] = [];
    for (const { lang, slug } of publishedCorridorGuideStaticParams()) {
      const guide = getCorridorGuideBySlug(slug, lang)!;
      const seoTitle = formatGuideSeoTitle(guide, lang);
      const seoDesc = formatGuideSeoDescription(guide, lang);
      const pageAlternates = corridorGuidePageHreflangAlternates(guide);

      expect(seoTitle.endsWith(" | Clarvia"), `${lang}/${slug}: ${seoTitle}`).toBe(
        true,
      );
      titleLengths.push(seoTitle.length);

      expect(seoDesc.length, `${lang}/${slug}: ${seoDesc}`).toBeGreaterThanOrEqual(
        110,
      );
      expect(seoDesc.length, `${lang}/${slug}: ${seoDesc}`).toBeLessThanOrEqual(158);

      expect(pageAlternates["en"]).toBe(
        `https://clarvia.org${corridorGuidePath(guide.slug, "en")}`,
      );
      expect(pageAlternates["x-default"]).toBe(
        `https://clarvia.org${corridorGuidePath(guide.slug, "en")}`,
      );
    }

    titleLengths.sort((a, b) => a - b);
    const medianTitleLen = titleLengths[Math.floor(titleLengths.length / 2)];
    expect(medianTitleLen).toBeLessThanOrEqual(65);

    const ukFranceTerminal = getCorridorGuideBySlug(
      "uk-france-terminal-illness-checklist",
      "en",
    )!;
    expect(shortGuideCardTitle(ukFranceTerminal)).toBe(
      "Terminal Illness & Advance Care: UK & France",
    );

    const countryShortAliases: Record<string, string[]> = {
      AE: ["UAE", "United Arab Emirates"],
      GB: ["UK", "United Kingdom"],
      US: ["US", "United States"],
      TR: ["Turkey", "Türkiye"],
    };
    for (const g of [...domestic, ...terminal]) {
      if (getGuideSourcesVerifiedDate(g) >= "2026-12-10") {
        const cardTitle = shortGuideCardTitle(g).toLowerCase();
        const accepted = [
          g.countryOfDeath.toLowerCase(),
          ...(countryShortAliases[g.countryOfDeathCode] ?? []).map((s) =>
            s.toLowerCase(),
          ),
        ];
        expect(
          accepted.some((tok) => cardTitle.includes(tok)),
          `${g.slug}: shortGuideCardTitle "${shortGuideCardTitle(g)}" stripped country name`,
        ).toBe(true);
      }
    }
  });

  it("keeps sharded guides/index.json and per-slug JSON files in exact 1:1 sync", () => {
    const guidesDir = path.join(process.cwd(), "src", "content", "guides");
    const index = JSON.parse(
      fs.readFileSync(path.join(guidesDir, "index.json"), "utf8"),
    ) as Array<{
      slug: string;
      lastReviewed: string;
      sourcesVerifiedAt?: string;
      relatedSlugs: string[];
    }>;
    const diskFiles = fs
      .readdirSync(guidesDir)
      .filter((f) => f.endsWith(".json") && f !== "index.json")
      .sort();

    expect(index).toHaveLength(597);
    expect(diskFiles).toHaveLength(597);
    const expectedFiles = index.map((e) => `${e.slug}.json`).sort();
    expect(diskFiles).toEqual(expectedFiles);
    expect(getCorridorGuideBySlug("../package", "en")).toBeUndefined();

    for (const entry of index) {
      const shard = getAnyCorridorGuideBySlug(entry.slug, "en")!;
      expect(entry.lastReviewed, `${entry.slug} index.lastReviewed sync`).toBe(
        shard.lastReviewed,
      );
      expect(entry.sourcesVerifiedAt, `${entry.slug} index.sourcesVerifiedAt sync`).toBe(
        shard.sourcesVerifiedAt,
      );
      expect(entry.relatedSlugs, `${entry.slug} index.relatedSlugs sync`).toEqual(
        shard.relatedSlugs,
      );
    }

    // Separate source verification date from editorial lastReviewed date
    expect(
      getGuideSourcesVerifiedDate({ lastReviewed: "2026-12-15" }),
    ).toBe("2026-12-15");
    expect(
      getGuideSourcesVerifiedDate({
        lastReviewed: "2026-12-15",
        sourcesVerifiedAt: "2026-10-31",
      }),
    ).toBe("2026-10-31");

    const ieGuide = getCorridorGuideBySlug("ireland-bereavement-checklist", "en")!;
    expect(ieGuide.sourcesVerifiedAt).toBe("2026-12-09");
    expect(ieGuide.sources.some((s) => s.url.includes("Bereavement_Guide_2026_web.pdf"))).toBe(true);
    expect(ieGuide.sources.some((s) => s.url.includes("Bereavement_Guide_2023.pdf"))).toBe(false);

    const trDeGuide = getCorridorGuideBySlug("turkey-germany-bereavement-checklist", "en")!;
    expect(trDeGuide.sourcesVerifiedAt).toBe("2026-12-09");
    expect(trDeGuide.sources.some((s) => s.url.includes("hilfe-fuer-deutsche-1513832"))).toBe(true);
    expect(trDeGuide.sources.some((s) => s.url.includes("bestatter.de/suche"))).toBe(true);
  });

  it("keeps us-states-reference.json valid across all 50 states and DC with verified HTTPS portals and zero em-dashes", () => {
    const states = getUsStateReferences();
    expect(states).toHaveLength(51);
    const codes = new Set(states.map((s) => s.code));
    expect(codes.size).toBe(51);
    expect(codes.has("DC")).toBe(true);

    const linkedSlugs = states
      .map((s) => s.guideSlug)
      .filter((s): s is string => Boolean(s));
    expect(linkedSlugs.sort()).toEqual([
      "california-bereavement-checklist",
      "florida-bereavement-checklist",
      "new-york-bereavement-checklist",
      "pennsylvania-bereavement-checklist",
      "texas-bereavement-checklist",
    ]);

    for (const st of states) {
      expect(st.vitalRecordsUrl.startsWith("https://"), st.code).toBe(true);
      expect(JSON.stringify(st), st.code).not.toMatch(/[\u2013\u2014]/);
      expect(st.probateCourtName.length, st.code).toBeGreaterThan(4);
      expect(st.smallEstateSummary.length, st.code).toBeGreaterThan(8);
      if (st.guideSlug) {
        expect(getCorridorGuideBySlug(st.guideSlug, "en")).toBeDefined();
      }
    }

    const il = states.find((s) => s.code === "IL")!;
    expect(il.smallEstateSummary).toContain("no statutory waiting period");
    expect(il.smallEstateSummary).not.toContain("30-day wait");

    const dc = states.find((s) => s.code === "DC")!;
    expect(dc.smallEstateSummary).toContain("$80,000");
    expect(dc.stateDeathTax).toContain("$4,988,400");

    for (const stateSlug of linkedSlugs) {
      const guide = getCorridorGuideBySlug(stateSlug, "en")!;
      const sourceById = new Map(guide.sources.map((s) => [s.id, s]));

      const step4 = guide.steps.find((s) => s.stepNumber === 4)!;
      const step4Cites = Array.from(step4.html.matchAll(/>\[(\d+)\]</g), (m) => Number(m[1]));
      expect(step4Cites.length, `${stateSlug} step 4`).toBeGreaterThan(0);
      for (const cid of step4Cites) {
        const src = sourceById.get(cid);
        expect(src, `${stateSlug} step 4 missing source [${cid}]`).toBeDefined();
        expect(src!.url, `${stateSlug} step 4 [${cid}]`).not.toContain("get-copy-death-certificate");
      }
      const step4Urls = step4Cites.map((cid) => sourceById.get(cid)!.url.toLowerCase());
      expect(
        step4Urls.some((u) => /(court|probate|statute|palegis|small-estate)/.test(u)),
        `${stateSlug} step 4 should cite a court/probate/statute source`,
      ).toBe(true);

      const step5 = guide.steps.find((s) => s.stepNumber === 5)!;
      const step5Cites = Array.from(step5.html.matchAll(/>\[(\d+)\]</g), (m) => Number(m[1]));
      const step5Urls = step5Cites.map((cid) => sourceById.get(cid)?.url.toLowerCase() ?? "");
      expect(
        step5Urls.some((u) => /(tax|revenue|comptroller|ftb\.ca\.gov|boe\.ca\.gov)/.test(u)),
        `${stateSlug} step 5 should cite a state tax/revenue/comptroller/assessor source`,
      ).toBe(true);
    }
  });

  it("enforces cross-guide 5-gram boilerplate uniqueness across all 1,000 localized pages", () => {
    const sampleA = extractWordShingles("alpha beta gamma delta epsilon zeta", 5);
    const sampleB = extractWordShingles("alpha beta gamma delta epsilon theta", 5);
    expect(computeJaccardSimilarity(sampleA, sampleB)).toBeGreaterThan(0.25);

    const groups = new Map<
      string,
      Array<{
        slug: string;
        countries: Set<string>;
        shingles: Set<string>;
      }>
    >();

    for (const { lang, slug } of allCorridorGuideStaticParams()) {
      const guide = getAnyCorridorGuideBySlug(slug, lang)!;
      const plain = (
        guide.introHtml +
        " " +
        guide.steps.map((s) => `${s.title} ${s.html}`).join(" ")
      )
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      const key = `${guide.category}:${lang}`;
      const list = groups.get(key) ?? [];
      list.push({
        slug,
        countries: new Set([guide.countryOfDeathCode, guide.citizenshipCountryCode]),
        shingles: extractWordShingles(plain, 5),
      });
      groups.set(key, list);
    }

    for (const [groupKey, items] of groups.entries()) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];
          const sharesCountry = Array.from(a.countries).some((c) => b.countries.has(c));
          const maxSim = sharesCountry ? 0.42 : 0.25;
          const sim = computeJaccardSimilarity(a.shingles, b.shingles);
          expect(
            sim,
            `${groupKey} pair ${a.slug} <-> ${b.slug} (${(sim * 100).toFixed(1)}% > ${(maxSim * 100).toFixed(0)}%)`,
          ).toBeLessThanOrEqual(maxSim);
        }
      }
    }
  });

  it("renders direct links to all 1,007 localized guides from /en/guidance and includes Article.image JSON-LD", async () => {
    const hubHtml = renderToStaticMarkup(
      await GuidanceHubPage({ params: Promise.resolve({ lang: "en" }) }),
    );
    const params = publishedCorridorGuideStaticParams();
    expect(params).toHaveLength(1007);
    for (const { lang, slug } of params) {
      expect(hubHtml, `missing link for /${lang}/guide/${slug}`).toContain(
        `href="${corridorGuidePath(slug, lang)}"`,
      );
    }

    const guideHtml = renderToStaticMarkup(
      await CorridorGuidePage({
        params: Promise.resolve({ lang: "en", slug: "us-bereavement-checklist" }),
      }),
    );
    const match = guideHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    const parsed = JSON.parse(match![1]) as { "@graph": Array<Record<string, unknown>> };
    const article = parsed["@graph"].find((node) => node["@type"] === "Article");
    expect(article?.image).toBe("https://clarvia.org/og-image.png");
    expect(article?.datePublished).toBe("2026-10-31");
    expect(article?.dateModified).not.toBe("2026-10-31");
    expect(
      getGuidePublishedDate({ lastReviewed: "2026-12-15", subdivisionCode: "TX" }),
    ).toBe("2026-12-08");
    expect(
      getGuidePublishedDate({ lastReviewed: "2026-10-15" }),
    ).toBe("2026-10-15");

    // Verify /es/guidance and /ar/guidance hubs render localized UI, RTL, and native links
    const esHubHtml = renderToStaticMarkup(
      await GuidanceHubPage({ params: Promise.resolve({ lang: "es" }) }),
    );
    expect(esHubHtml).toContain('lang="es"');
    expect(esHubHtml).toContain("Guías ante un fallecimiento");
    expect(esHubHtml).toContain('href="/ask?lang=es"');
    expect(esHubHtml).toContain('href="/es/guide/peru-bereavement-checklist"');

    const arHubHtml = renderToStaticMarkup(
      await GuidanceHubPage({ params: Promise.resolve({ lang: "ar" }) }),
    );
    expect(arHubHtml).toContain('lang="ar"');
    expect(arHubHtml).toContain('dir="rtl"');
    expect(arHubHtml).toContain("أدلة إجراءات الوفاة والمرض الخطير");
    expect(arHubHtml).toContain('href="/ask?lang=ar"');
    expect(arHubHtml).toContain('href="/ar/guide/algeria-bereavement-checklist"');

    // Verify ES/AR guide chrome routes breadcrumbs to native guidance hub and Ask CTA to guide locale
    const esPeruHtml = renderToStaticMarkup(
      await CorridorGuidePage({
        params: Promise.resolve({ lang: "es", slug: "peru-bereavement-checklist" }),
      }),
    );
    expect(esPeruHtml).toContain('href="/es/guidance"');
    expect(esPeruHtml).toContain('href="/ask?lang=es"');
    expect(esPeruHtml).toContain("Preguntar a Clarvia");

    const arAlgeriaHtml = renderToStaticMarkup(
      await CorridorGuidePage({
        params: Promise.resolve({ lang: "ar", slug: "algeria-bereavement-checklist" }),
      }),
    );
    expect(arAlgeriaHtml).toContain('href="/ar/guidance"');
    expect(arAlgeriaHtml).toContain('href="/ask?lang=ar"');
    expect(arAlgeriaHtml).toContain("اسأل كلارفيا");

    // Verify Arabic & Spanish search folding and placeholder topic matching
    const sampleBereavementCard: GuidanceCardItem = {
      slug: "oman-bereavement-checklist",
      href: "/ar/guide/oman-bereavement-checklist",
      targetLang: "ar",
      localLabel: "العربية",
      category: "domestic-bereavement",
      macroRegion: "mea",
      countryOfDeath: "عُمان",
      countryOfDeathEn: "Oman",
      countryOfDeathCode: "OM",
      citizenshipCountry: "عُمان",
      citizenshipCountryEn: "Oman",
      citizenshipCountryCode: "OM",
      title: "ماذا تفعل عند وفاة شخص في عُمان",
      cardSummary: "خطوات عملية بعد الوفاة في عُمان.",
    };
    const sampleUaeCard: GuidanceCardItem = {
      ...sampleBereavementCard,
      slug: "uae-bereavement-checklist",
      href: "/ar/guide/uae-bereavement-checklist",
      countryOfDeath: "الإمارات العربية المتحدة",
      countryOfDeathEn: "United Arab Emirates",
      countryOfDeathCode: "AE",
      citizenshipCountry: "الإمارات العربية المتحدة",
      citizenshipCountryEn: "United Arab Emirates",
      citizenshipCountryCode: "AE",
    };
    const sampleJordanCard: GuidanceCardItem = {
      ...sampleBereavementCard,
      slug: "jordan-bereavement-checklist",
      href: "/ar/guide/jordan-bereavement-checklist",
      countryOfDeath: "الأردن",
      countryOfDeathEn: "Jordan",
      countryOfDeathCode: "JO",
      citizenshipCountry: "الأردن",
      citizenshipCountryEn: "Jordan",
      citizenshipCountryCode: "JO",
    };
    expect(matchesGuidanceSearch(sampleBereavementCard, foldSearchText("الميراث"))).toBe(true);
    expect(matchesGuidanceSearch(sampleBereavementCard, foldSearchText("شهادة الوفاة"))).toBe(true);
    expect(matchesGuidanceSearch(sampleBereavementCard, foldSearchText("عمان"))).toBe(true);
    expect(matchesGuidanceSearch(sampleUaeCard, foldSearchText("الامارات"))).toBe(true);
    expect(matchesGuidanceSearch(sampleJordanCard, foldSearchText("الاردن"))).toBe(true);
    expect(matchesGuidanceSearch(sampleBereavementCard, foldSearchText("acta de defunción"))).toBe(true);

    // Verify reverse-corridor callout & directional arrow on cross-border guides
    const inUkGuide = getCorridorGuideBySlug("india-uk-bereavement-checklist", "en")!;
    expect(getReverseCorridorGuide(inUkGuide, "en")?.guide.slug).toBe(
      "uk-india-bereavement-checklist",
    );
    const inUkHtml = renderToStaticMarkup(
      await CorridorGuidePage({
        params: Promise.resolve({ lang: "en", slug: "india-uk-bereavement-checklist" }),
      }),
    );
    const inUkBreadcrumb = inUkHtml.match(/<nav[^>]*aria-label="Breadcrumb"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
    expect(inUkBreadcrumb).not.toContain("Looking for the opposite direction");
    expect(inUkHtml.split("Looking for the opposite direction").length - 1).toBe(1);
    expect(inUkHtml).toContain('href="/en/guide/uk-india-bereavement-checklist"');

    // Verify Georgia disambiguation banner appears exactly once outside breadcrumb
    const geHtml = renderToStaticMarkup(
      await CorridorGuidePage({
        params: Promise.resolve({ lang: "en", slug: "georgia-bereavement-checklist" }),
      }),
    );
    const geBreadcrumb = geHtml.match(/<nav[^>]*aria-label="Breadcrumb"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
    expect(geBreadcrumb).not.toContain("Georgia (the country in the Caucasus)");
    expect(geHtml.split("Georgia (the country in the Caucasus)").length - 1).toBe(1);

    // Verify cross-border terminal-illness reverse banner avoids death/repatriation wording
    const deEsTerminalEn = renderToStaticMarkup(
      await CorridorGuidePage({
        params: Promise.resolve({ lang: "en", slug: "germany-spain-terminal-illness-checklist" }),
      }),
    );
    expect(deEsTerminalEn).toContain("Looking for the opposite direction (care in Spain, home country Germany)?");
    expect(deEsTerminalEn).not.toContain("(death in ");

    const deEsTerminalDe = renderToStaticMarkup(
      await CorridorGuidePage({
        params: Promise.resolve({ lang: "de", slug: "germany-spain-terminal-illness-checklist" }),
      }),
    );
    expect(deEsTerminalDe).toContain("Suchen Sie die umgekehrte Richtung (Versorgung in Spanien, Heimatland Deutschland)?");
    expect(deEsTerminalDe).not.toContain("Todesfall in ");
    expect(deEsTerminalDe).not.toContain("Rückführung nach ");

    // Verify expanded U.S. state checklists meet depth target (>= 1,200 words)
    for (const stateSlug of [
      "texas-bereavement-checklist",
      "florida-bereavement-checklist",
      "new-york-bereavement-checklist",
      "pennsylvania-bereavement-checklist",
    ]) {
      const st = getCorridorGuideBySlug(stateSlug, "en")!;
      const words = (
        st.introHtml +
        " " +
        st.steps.map((s) => `${s.title} ${s.html}`).join(" ")
      )
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .split(" ").length;
      expect(words, `${stateSlug} word count`).toBeGreaterThanOrEqual(1200);
    }

    // Verify single-country EN domestic and terminal guides link to employer leave & matching atlas
    expect(guideHtml).toContain('href="/en/resources/global-employer-bereavement-caregiver-leave"');
    expect(guideHtml).toContain('href="/en/research/global-post-death-civil-registration-atlas"');

    const tiUkHtml = renderToStaticMarkup(
      await CorridorGuidePage({
        params: Promise.resolve({ lang: "en", slug: "terminal-illness-admin-uk" }),
      }),
    );
    expect(tiUkHtml).toContain('href="/en/resources/global-employer-bereavement-caregiver-leave"');
    expect(tiUkHtml).toContain('href="/en/research/global-advance-directives-incapacity-mandates-atlas"');
  });
});
