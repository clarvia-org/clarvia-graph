import { type Metadata } from "next";
import Link from "next/link";
import { siteAskHref } from "@/lib/ask-entry";
import { type Lang, LANGUAGES, adsLanguageCode, l, tr } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import Header from "@/components/Header";
import PatronCtaLink from "@/components/PatronCtaLink";
import FooterSection from "../sections/FooterSection";
import { headlineStyle } from "../data";
import {
  GUIDE_LOCALE_LABELS,
  type GuideLocale,
} from "@/content/corridor-guide-ui";
import {
  corridorGuidePath,
  getCorridorGuideBySlug,
  publishedCorridorGuides,
} from "@/content/corridor-guides";
import GuidanceBrowser, {
  type GuidanceCardItem,
  type GuidanceCountryOption,
  type MacroRegion,
} from "./GuidanceBrowser";

const EUROPE_CODES = new Set([
  "AD",
  "AL",
  "AT",
  "BA",
  "BE",
  "BG",
  "BY",
  "CH",
  "CY",
  "CZ",
  "DE",
  "DK",
  "EE",
  "ES",
  "FI",
  "FR",
  "GB",
  "GR",
  "HR",
  "HU",
  "IE",
  "IS",
  "IT",
  "LI",
  "LT",
  "LU",
  "LV",
  "MC",
  "MD",
  "ME",
  "MK",
  "MT",
  "NL",
  "NO",
  "PL",
  "PT",
  "RO",
  "RS",
  "RU",
  "SE",
  "SI",
  "SK",
  "SM",
  "TR",
  "UA",
  "XK",
]);

const AMERICAS_CODES = new Set([
  "AG",
  "AR",
  "BB",
  "BO",
  "BR",
  "BS",
  "BZ",
  "CA",
  "CL",
  "CO",
  "CR",
  "CU",
  "DM",
  "DO",
  "EC",
  "GD",
  "GT",
  "GY",
  "HN",
  "HT",
  "JM",
  "KN",
  "LC",
  "MX",
  "NI",
  "PA",
  "PE",
  "PY",
  "SR",
  "SV",
  "TT",
  "US",
  "UY",
  "VC",
  "VE",
]);

const ASIA_PACIFIC_CODES = new Set([
  "AF",
  "AM",
  "AU",
  "AZ",
  "BD",
  "BN",
  "BT",
  "CN",
  "FJ",
  "FM",
  "GE",
  "ID",
  "IN",
  "JP",
  "KG",
  "KH",
  "KI",
  "KP",
  "KR",
  "KZ",
  "LA",
  "LK",
  "MH",
  "MM",
  "MN",
  "MV",
  "MY",
  "NP",
  "NR",
  "NZ",
  "PG",
  "PH",
  "PK",
  "PW",
  "SB",
  "SG",
  "TH",
  "TJ",
  "TL",
  "TM",
  "TO",
  "TV",
  "TW",
  "UZ",
  "VN",
  "VU",
  "WS",
]);

function classifyMacroRegion(countryCode: string): MacroRegion {
  if (EUROPE_CODES.has(countryCode)) return "europe";
  if (AMERICAS_CODES.has(countryCode)) return "americas";
  if (ASIA_PACIFIC_CODES.has(countryCode)) return "asia_pacific";
  return "mea";
}

const COUNTRY_NAME_OVERRIDES: Partial<Record<Lang, Record<string, string>>> = {
  lu: {
    LU: "Lëtzebuerg",
    FR: "Frankräich",
    DE: "Däitschland",
    BE: "Belsch",
    PT: "Portugal",
    XK: "Kosovo",
  },
  en: { XK: "Kosovo" },
  fr: { XK: "Kosovo" },
  de: { XK: "Kosovo" },
};

function localizedCountryName(
  code: string,
  fallbackEn: string,
  lang: Lang,
  displayNames: Intl.DisplayNames | null,
): string {
  const override = COUNTRY_NAME_OVERRIDES[lang]?.[code];
  if (override) return override;
  if (lang === "en") return fallbackEn;
  try {
    const intlName = displayNames?.of(code);
    if (intlName && intlName !== code) return intlName;
  } catch {
    // Fallback to English label
  }
  return fallbackEn;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  return pageMetadata({
    lang,
    pathAfterLang: "guidance",
    title: tr(lang, "What to Do When Someone Dies: Guides for 196 Countries | Clarvia"),
    description: tr(
      lang,
      "Free 5-step bereavement, death certificate, repatriation, and serious-illness checklists for 196 countries and 200 cross-border corridors with official sources.",
    ),
    translated: true,
  });
}

export default async function GuidanceHubPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = (rawLang as Lang) || "en";

  const intlLocale = lang === "lu" ? "fr" : lang;
  const displayNames =
    lang === "en"
      ? null
      : new Intl.DisplayNames([intlLocale], { type: "region" });

  const enGuides = publishedCorridorGuides("en");
  const countryMap = new Map<string, GuidanceCountryOption>();

  const items: GuidanceCardItem[] = enGuides.map((enGuide) => {
    const preferredTargetLang =
      lang !== "en" && enGuide.locales.includes(lang)
        ? lang
        : "en";
    const localizedGuide =
      preferredTargetLang !== "en"
        ? (getCorridorGuideBySlug(enGuide.slug, preferredTargetLang) ?? enGuide)
        : enGuide;

    const codLabel = localizedCountryName(
      enGuide.countryOfDeathCode,
      enGuide.countryOfDeath,
      lang,
      displayNames,
    );
    const citLabel = localizedCountryName(
      enGuide.citizenshipCountryCode,
      enGuide.citizenshipCountry,
      lang,
      displayNames,
    );

    const macroRegion = classifyMacroRegion(enGuide.countryOfDeathCode);

    if (
      !enGuide.subdivisionCode &&
      enGuide.countryOfDeathCode === enGuide.citizenshipCountryCode &&
      !countryMap.has(enGuide.countryOfDeathCode)
    ) {
      countryMap.set(enGuide.countryOfDeathCode, {
        code: enGuide.countryOfDeathCode,
        label: codLabel,
        labelEn: enGuide.countryOfDeath,
        macroRegion,
      });
    }

    const nonEnLabels = enGuide.locales
      .filter((c) => c !== "en")
      .map(
        (c) =>
          GUIDE_LOCALE_LABELS[c as GuideLocale] ?? c.toUpperCase(),
      );
    const localLabel = nonEnLabels.length > 0 ? nonEnLabels.join(" + ") : null;

    const alternateLinks = enGuide.locales
      .filter((code) => code !== preferredTargetLang)
      .map((code) => ({
        lang: code === "lu" ? "lb" : code,
        label: GUIDE_LOCALE_LABELS[code as GuideLocale] ?? code.toUpperCase(),
        href: corridorGuidePath(enGuide.slug, code),
      }));

    return {
      slug: enGuide.slug,
      href: corridorGuidePath(enGuide.slug, preferredTargetLang),
      targetLang: preferredTargetLang,
      localLabel,
      ...(alternateLinks.length > 0 ? { alternateLinks } : {}),
      category: enGuide.category,
      macroRegion,
      countryOfDeath: codLabel,
      ...(codLabel !== enGuide.countryOfDeath
        ? { countryOfDeathEn: enGuide.countryOfDeath }
        : {}),
      countryOfDeathCode: enGuide.countryOfDeathCode,
      ...(enGuide.subdivisionCode
        ? { subdivisionCode: enGuide.subdivisionCode }
        : {}),
      ...(enGuide.subdivisionName
        ? { subdivisionName: enGuide.subdivisionName }
        : {}),
      citizenshipCountry: citLabel,
      ...(citLabel !== enGuide.citizenshipCountry
        ? { citizenshipCountryEn: enGuide.citizenshipCountry }
        : {}),
      citizenshipCountryCode: enGuide.citizenshipCountryCode,
      title: localizedGuide.title,
      cardSummary: localizedGuide.cardSummary,
    };
  });

  const countries = Array.from(countryMap.values()).sort((a, b) =>
    a.label.localeCompare(b.label, intlLocale),
  );

  const canonicalUrl = `https://clarvia.org/${lang}/guidance`;
  const guidanceJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: l(lang, "Home", "Accueil", "Startseite", "Startsäit"),
            item: `https://clarvia.org/${lang}`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: tr(lang, "Guidance"),
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#collection`,
        name: l(
          lang,
          "Bereavement & End-of-Life Guides (196 Countries)",
          "Guides décès et fin de vie (196 pays)",
          "Todesfall- & Vorsorge-Checklisten (196 Länder)",
          "Guiden am Doudesfall a bei schwéierer Krankheet (196 Länner)",
        ),
        description: tr(
          lang,
          "Free 5-step bereavement, death certificate, repatriation, and serious-illness checklists for 196 countries and 200 cross-border corridors with official sources.",
        ),
        url: canonicalUrl,
        inLanguage: lang === "lu" ? "lb" : lang,
        publisher: { "@id": "https://clarvia.org/#organization" },
      },
    ],
  };

  return (
    <>
      <Header lang={lang} />
      <main
        id="main-content"
        className="flex-grow w-full max-w-4xl mx-auto px-4 sm:px-6 py-16 relative z-10"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(guidanceJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <h1
          className="text-4xl sm:text-5xl font-semibold tracking-tight mb-6"
          style={headlineStyle}
        >
          {l(
            lang,
            "Bereavement & End-of-Life Guides (196 Countries)",
            "Guides décès et fin de vie (196 pays)",
            "Todesfall- & Vorsorge-Checklisten (196 Länder)",
            "Guiden am Doudesfall a bei schwéierer Krankheet (196 Länner)",
          )}
        </h1>
        <p className="text-lg text-calm-blue-700 leading-relaxed mb-8">
          {tr(
            lang,
            "Browse practical guides prepared from reviewed information, with links to the official sources used. You can also ask Clarvia about your own situation.",
          )}
        </p>

        <GuidanceBrowser lang={lang} countries={countries} items={items} />

        <section
          aria-labelledby="featured-guides-research-heading"
          className="mt-10 rounded-2xl border border-calm-blue-200 bg-white/75 p-5 sm:p-6 space-y-4"
        >
          <h2
            id="featured-guides-research-heading"
            className="text-lg font-semibold text-calm-blue-800"
            style={headlineStyle}
          >
            {l(
              lang,
              "U.S. State Checklists & Comparative Research (EN)",
              "Guides par État américain & études comparatives (EN)",
              "US-Bundesstaaten & Vergleichsstudien (EN)",
              "US-Bundesstaaten & Vergläichsstudien (EN)",
            )}
          </h2>
          <div className="flex flex-wrap gap-2 text-xs sm:text-sm">
            {[
              { href: "/en/guide/california-bereavement-checklist", label: "California" },
              { href: "/en/guide/texas-bereavement-checklist", label: "Texas" },
              { href: "/en/guide/florida-bereavement-checklist", label: "Florida" },
              { href: "/en/guide/new-york-bereavement-checklist", label: "New York" },
              { href: "/en/guide/pennsylvania-bereavement-checklist", label: "Pennsylvania" },
            ].map((stateLink) => (
              <Link
                key={stateLink.href}
                href={stateLink.href}
                className="rounded-full border border-calm-blue-200 bg-calm-blue-50/70 hover:bg-calm-blue-100 px-3 py-1.5 font-medium text-calm-blue-800 transition-colors"
              >
                {stateLink.label}
              </Link>
            ))}
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-calm-blue-700">
            <li>
              <Link
                href="/en/research/global-post-death-civil-registration-atlas"
                className="underline font-medium hover:text-calm-blue-900"
              >
                Global Post-Death Civil Registration Atlas (196 Countries, 2026)
              </Link>
            </li>
            <li>
              <Link
                href="/en/research/cross-border-bereavement-integration-index"
                className="underline font-medium hover:text-calm-blue-900"
              >
                Cross-Border Bereavement Integration Index (200 Corridors, 2026)
              </Link>
            </li>
            <li>
              <Link
                href="/en/resources/cross-border-estate-apostille-reference"
                className="underline font-medium hover:text-calm-blue-900"
              >
                Cross-Border Estate, Probate &amp; Apostille Reference
              </Link>
            </li>
          </ul>
        </section>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <Link
            href={siteAskHref(lang)}
            className="text-calm-blue-700 font-medium underline"
          >
            {tr(lang, "Ask Clarvia")}
          </Link>
          <PatronCtaLink
            href={`/${lang}/membership?type=org&billing=annual`}
            sourceSurface="guidance_hub"
            targetType="organization"
            language={adsLanguageCode(lang)}
            className="text-sm text-calm-blue-600 hover:text-calm-blue-900 underline underline-offset-2"
          >
            {l(
              lang,
              "Keep these 196-country guides free as a Founding Patron →",
              "Garder ces guides gratuits comme mécène fondateur →",
              "Diese Leitfäden als Gründungsförderer kostenlos halten →",
              "Dës Guiden als Grënnungsmäzen gratis halen →",
            )}
          </PatronCtaLink>
        </div>
      </main>
      <FooterSection lang={lang} />
    </>
  );
}

export const dynamicParams = false;
export { generateSiteLangStaticParams as generateStaticParams } from "@/lib/i18n";
