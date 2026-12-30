import { NEW_COPY_TRANSLATIONS } from "../content/new-copy-translations";

export const LANGUAGES = ["en", "fr", "de", "lu"] as const;
export type Lang = (typeof LANGUAGES)[number];

/** Locales with dedicated /[lang]/guidance directory hubs (4 core UI locales + ES & AR). */
export const GUIDANCE_HUB_LANGUAGES = ["en", "fr", "de", "lu", "es", "ar"] as const;
export type GuidanceHubLang = (typeof GUIDANCE_HUB_LANGUAGES)[number];

export function isGuidanceHubLang(value: string): value is GuidanceHubLang {
  return (GUIDANCE_HUB_LANGUAGES as readonly string[]).includes(value);
}

/** Resolves the best matching guidance hub / chrome locale for any guide route locale. */
export function guidanceHubLang(rawLang: string): GuidanceHubLang {
  if (rawLang === "lb") return "lu";
  if (isGuidanceHubLang(rawLang)) return rawLang;
  return "en";
}

/** Language codes Google Ads / hreflang use. Luxembourgish is `lb`; the site path is `/lu`. */
export const ADS_LANGUAGES = ["en", "fr", "de", "lb"] as const;
export type AdsLanguage = (typeof ADS_LANGUAGES)[number];

export const COUNTRIES = {
  luxembourg: {
    dataDir: "lu",
    label: { en: "Luxembourg", fr: "Luxembourg", de: "Luxemburg", lu: "Lëtzebuerg" },
    languages: ["en", "fr", "de", "lu"] as const,
  },
} as const;

export type CountrySlug = keyof typeof COUNTRIES;

export function isLang(value: string): value is Lang {
  return (LANGUAGES as readonly string[]).includes(value);
}

export function generateSiteLangStaticParams(): Array<{ lang: Lang }> {
  return LANGUAGES.map((lang) => ({ lang }));
}

/** Google Ads / HTML language code for a site prefix (`lu` → `lb`). */
export function adsLanguageCode(lang: Lang): AdsLanguage {
  return lang === "lu" ? "lb" : lang;
}

export function l(lang: Lang, en: string, fr: string, de: string, lu?: string): string {
  if (lang === "lu") return lu || fr || en;
  return lang === "fr" ? fr : lang === "de" ? de : en;
}

/** Copy introduced with the Ad Grants information architecture. */
export function tr(lang: Lang, en: string): string {
  if (lang === "en") return en;
  return NEW_COPY_TRANSLATIONS[en]?.[lang] ?? en;
}

/** hreflang only for locales whose page body is actually translated. */
export function hreflangForLocales(
  pathAfterLang: string,
  locales: readonly Lang[],
): Record<string, string> {
  const suffix = pathAfterLang ? `/${pathAfterLang}` : "";
  const languages: Record<string, string> = {};
  for (const code of locales) {
    languages[code === "lu" ? "lb" : code] = `${SITE_URL}/${code}${suffix}`;
  }
  languages["x-default"] = `${SITE_URL}/en${suffix}`;
  return languages;
}

const SITE_URL = "https://clarvia.org";

export type AdsCampaignKind = "ask" | "support" | "membership";

/** Final URLs to paste into Google Ads. Luxembourgish campaigns must use `/lu`, not `/en` or `/lb`. */
export function adsFinalUrl(kind: AdsCampaignKind, adsLanguage: AdsLanguage): string {
  const pathLang = adsLanguage === "lb" ? "lu" : adsLanguage;
  if (kind === "support") return `${SITE_URL}/${pathLang}/support`;
  if (kind === "membership") return `${SITE_URL}/${pathLang}/membership`;
  return `${SITE_URL}/${pathLang}`;
}

export const ADS_FINAL_URLS = {
  ask: {
    en: adsFinalUrl("ask", "en"),
    fr: adsFinalUrl("ask", "fr"),
    de: adsFinalUrl("ask", "de"),
    lb: adsFinalUrl("ask", "lb"),
  },
  support: {
    en: adsFinalUrl("support", "en"),
    fr: adsFinalUrl("support", "fr"),
    de: adsFinalUrl("support", "de"),
    lb: adsFinalUrl("support", "lb"),
  },
  membership: {
    en: adsFinalUrl("membership", "en"),
    fr: adsFinalUrl("membership", "fr"),
    de: adsFinalUrl("membership", "de"),
    lb: adsFinalUrl("membership", "lb"),
  },
} as const;

/**
 * `/lb` is the ISO / Google Ads code; the live site prefix is `/lu`.
 * Without this, a `/lb` visit can fall through to English.
 */
export const LANGUAGE_REDIRECTS = [
  { source: "/lb", destination: "/lu", permanent: true },
  { source: "/lb/:path*", destination: "/lu/:path*", permanent: true },
] as const;

/** Exact /{site-lang}/ask → canonical family entry. Does not match /{lang}/ask/sent. */
export const ASK_PATH_REDIRECTS = [
  { source: "/en/ask", destination: "/ask?lang=en", permanent: false },
  { source: "/fr/ask", destination: "/ask?lang=fr", permanent: false },
  { source: "/de/ask", destination: "/ask?lang=de", permanent: false },
  { source: "/lu/ask", destination: "/ask?lang=lb", permanent: false },
] as const;

/**
 * Permanent 308 redirects from the retired June 2026 `/[lang]/guidance/lu/[slug]` pages
 * to the comprehensive Luxembourg Single-Country Bereavement Hub (`/fr/guide/...` or `/en/guide/...`).
 */
export const LEGACY_GUIDANCE_REDIRECTS = [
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
] as const;

/**
 * Research publications are canonical in English under `/en/research/*`.
 * Redirect bare `/research*` and localized `/fr|de|lu/research*` permanently to `/en/research*`.
 */
export const RESEARCH_REDIRECTS = [
  { source: "/research", destination: "/en/research", permanent: true },
  { source: "/research/:slug*", destination: "/en/research/:slug*", permanent: true },
  { source: "/fr/research", destination: "/en/research", permanent: true },
  { source: "/fr/research/:slug*", destination: "/en/research/:slug*", permanent: true },
  { source: "/de/research", destination: "/en/research", permanent: true },
  { source: "/de/research/:slug*", destination: "/en/research/:slug*", permanent: true },
  { source: "/lu/research", destination: "/en/research", permanent: true },
  { source: "/lu/research/:slug*", destination: "/en/research/:slug*", permanent: true },
] as const;

/**
 * B2B practitioner resources are canonical in English under `/en/resources/*`.
 * Redirect bare `/resources` and localized `/fr|de|lu/resources*` permanently.
 */
export const RESOURCES_REDIRECTS = [
  { source: "/resources", destination: "/en/for-institutions", permanent: true },
  { source: "/en/resources", destination: "/en/for-institutions", permanent: true },
  { source: "/resources/:slug*", destination: "/en/resources/:slug*", permanent: true },
  { source: "/fr/resources", destination: "/fr/for-institutions", permanent: true },
  { source: "/fr/resources/:slug*", destination: "/en/resources/:slug*", permanent: true },
  { source: "/de/resources", destination: "/de/for-institutions", permanent: true },
  { source: "/de/resources/:slug*", destination: "/en/resources/:slug*", permanent: true },
  { source: "/lu/resources", destination: "/lu/for-institutions", permanent: true },
  { source: "/lu/resources/:slug*", destination: "/en/resources/:slug*", permanent: true },
] as const;

export const SERVICES_REDIRECTS = [
  { source: "/services", destination: "/en/services", permanent: true },
] as const;

export const MEMBERSHIP_REDIRECTS = [
  { source: "/membership", destination: "/en/membership", permanent: true },
] as const;

/**
 * Clarvia Care Wave 1 launches in English under `/en/care*`.
 * Redirect bare `/care*` permanently and non-EN `/:lang/care*` temporarily to `/en/care*`.
 */
export const CARE_REDIRECTS = [
  { source: "/care", destination: "/en/care", permanent: true },
  { source: "/care/:slug*", destination: "/en/care/:slug*", permanent: true },
  { source: "/fr/care", destination: "/en/care", permanent: false },
  { source: "/fr/care/:slug*", destination: "/en/care/:slug*", permanent: false },
  { source: "/de/care", destination: "/en/care", permanent: false },
  { source: "/de/care/:slug*", destination: "/en/care/:slug*", permanent: false },
  { source: "/lu/care", destination: "/en/care", permanent: false },
  { source: "/lu/care/:slug*", destination: "/en/care/:slug*", permanent: false },
] as const;

/** hreflang map for a path after the language prefix (`""` for home, `"contact"` for /{lang}/contact). */
export function hreflangLanguages(pathAfterLang = ""): Record<string, string> {
  const suffix = pathAfterLang ? `/${pathAfterLang}` : "";
  const languages: Record<string, string> = {};
  for (const code of LANGUAGES) {
    languages[code === "lu" ? "lb" : code] = `${SITE_URL}/${code}${suffix}`;
  }
  languages["x-default"] = `${SITE_URL}/en${suffix}`;
  return languages;
}

/** Reciprocal 6-locale hreflang map for the /[lang]/guidance hub pages. */
export function guidanceHubHreflangLanguages(): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const code of GUIDANCE_HUB_LANGUAGES) {
    languages[code === "lu" ? "lb" : code] = `${SITE_URL}/${code}/guidance`;
  }
  languages["x-default"] = `${SITE_URL}/en/guidance`;
  return languages;
}
