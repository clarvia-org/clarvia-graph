import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteAskHref } from "@/lib/ask-entry";
import {
  GUIDANCE_HUB_LANGUAGES,
  type GuidanceHubLang,
  type Lang,
  LANGUAGES,
  adsLanguageCode,
  guidanceHubHreflangLanguages,
  isGuidanceHubLang,
  l,
  tr,
} from "@/lib/i18n";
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

const BASE_URL = "https://clarvia.org";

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

const COUNTRY_NAME_OVERRIDES: Partial<Record<GuidanceHubLang, Record<string, string>>> = {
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
  es: { XK: "Kosovo" },
  ar: { XK: "كوسوفو" },
};

function localizedCountryName(
  code: string,
  fallbackEn: string,
  lang: GuidanceHubLang,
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

function guidanceMeta(hubLang: GuidanceHubLang): { title: string; description: string } {
  if (hubLang === "es") {
    return {
      title: "Qué hacer cuando fallece un familiar: guías de 196 países | Clarvia",
      description:
        "Guías gratuitas en 5 pasos para trámites tras un fallecimiento, acta de defunción, repatriación y enfermedad grave en 196 países y 200 corredores.",
    };
  }
  if (hubLang === "ar") {
    return {
      title: "ماذا تفعل عند وفاة أحد الأقارب: أدلة 196 دولة | Clarvia",
      description:
        "أدلة مجانية في 5 خطوات لإجراءات ما بعد الوفاة، شهادة الوفاة، نقل الجثمان والمرض الخطير في 196 دولة و200 مسار عابر للحدود مع مصادر رسمية.",
    };
  }
  return {
    title: tr(hubLang, "What to Do When Someone Dies: Guides for 196 Countries | Clarvia"),
    description: tr(
      hubLang,
      "Free 5-step bereavement, death certificate, repatriation, and serious-illness checklists for 196 countries and 200 cross-border corridors with official sources.",
    ),
  };
}

function gh(
  hubLang: GuidanceHubLang,
  en: string,
  fr: string,
  de: string,
  lu: string,
  es: string,
  ar: string,
): string {
  if (hubLang === "es") return es;
  if (hubLang === "ar") return ar;
  return l(hubLang, en, fr, de, lu);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  if (!isGuidanceHubLang(rawLang)) return {};
  const meta = guidanceMeta(rawLang);
  const canonical = `${BASE_URL}/${rawLang}/guidance`;
  const locale = rawLang === "lu" ? "lb" : rawLang;

  return {
    title: meta.title,
    description: meta.description,
    robots: { index: true, follow: true },
    alternates: {
      canonical,
      languages: guidanceHubHreflangLanguages(),
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: canonical,
      siteName: "Clarvia",
      locale,
      type: "website",
      images: [{ url: `${BASE_URL}/og-image.png`, width: 1200, height: 630 }],
    },
  };
}

export default async function GuidanceHubPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  if (!isGuidanceHubLang(rawLang)) notFound();
  const hubLang: GuidanceHubLang = rawLang;
  const siteLang: Lang = LANGUAGES.includes(hubLang as Lang) ? (hubLang as Lang) : "en";

  const intlLocale = hubLang === "lu" ? "fr" : hubLang;
  const displayNames =
    hubLang === "en"
      ? null
      : new Intl.DisplayNames([intlLocale], { type: "region" });

  const enGuides = publishedCorridorGuides("en");
  const countryMap = new Map<string, GuidanceCountryOption>();

  const items: GuidanceCardItem[] = enGuides.map((enGuide) => {
    const preferredTargetLang =
      hubLang !== "en" && enGuide.locales.includes(hubLang)
        ? hubLang
        : "en";
    const localizedGuide =
      preferredTargetLang !== "en"
        ? (getCorridorGuideBySlug(enGuide.slug, preferredTargetLang) ?? enGuide)
        : enGuide;

    const codLabel = localizedCountryName(
      enGuide.countryOfDeathCode,
      enGuide.countryOfDeath,
      hubLang,
      displayNames,
    );
    const citLabel = localizedCountryName(
      enGuide.citizenshipCountryCode,
      enGuide.citizenshipCountry,
      hubLang,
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

  const canonicalUrl = `${BASE_URL}/${hubLang}/guidance`;
  const heading = gh(
    hubLang,
    "Bereavement & End-of-Life Guides (196 Countries)",
    "Guides décès et fin de vie (196 pays)",
    "Todesfall- & Vorsorge-Checklisten (196 Länder)",
    "Guiden am Doudesfall a bei schwéierer Krankheet (196 Länner)",
    "Guías ante un fallecimiento y enfermedad grave (196 países)",
    "أدلة إجراءات الوفاة والمرض الخطير (196 دولة)",
  );
  const meta = guidanceMeta(hubLang);
  const askHref =
    hubLang === "es" || hubLang === "ar" ? `/ask?lang=${hubLang}` : siteAskHref(siteLang);
  const askLabel = gh(
    hubLang,
    tr("en", "Ask Clarvia"),
    tr("fr", "Ask Clarvia"),
    tr("de", "Ask Clarvia"),
    tr("lu", "Ask Clarvia"),
    "Preguntar a Clarvia",
    "اسأل كلارفيا",
  );

  const guidanceJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: gh(hubLang, "Home", "Accueil", "Startseite", "Startsäit", "Inicio", "الرئيسية"),
            item: `${BASE_URL}/${siteLang}`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: gh(
              hubLang,
              tr("en", "Guidance"),
              tr("fr", "Guidance"),
              tr("de", "Guidance"),
              tr("lu", "Guidance"),
              "Guías prácticas",
              "الأدلة الإرشادية",
            ),
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#collection`,
        name: heading,
        description: meta.description,
        url: canonicalUrl,
        inLanguage: hubLang === "lu" ? "lb" : hubLang,
        publisher: { "@id": "https://clarvia.org/#organization" },
      },
    ],
  };

  return (
    <>
      <Header lang={siteLang} displayLang={hubLang} askLocale={hubLang} />
      <main
        id="main-content"
        lang={hubLang === "lu" ? "lb" : hubLang}
        dir={hubLang === "ar" ? "rtl" : undefined}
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
          {heading}
        </h1>
        <p className="text-lg text-calm-blue-700 leading-relaxed mb-5">
          {gh(
            hubLang,
            tr("en", "Browse practical guides prepared from reviewed information, with links to the official sources used. You can also ask Clarvia about your own situation."),
            tr("fr", "Browse practical guides prepared from reviewed information, with links to the official sources used. You can also ask Clarvia about your own situation."),
            tr("de", "Browse practical guides prepared from reviewed information, with links to the official sources used. You can also ask Clarvia about your own situation."),
            tr("lu", "Browse practical guides prepared from reviewed information, with links to the official sources used. You can also ask Clarvia about your own situation."),
            "Consulte guías prácticas elaboradas a partir de información revisada, con enlaces directos a las fuentes oficiales. Las guías disponibles en español aparecen en primer lugar; también puede escribir a Ask Clarvia sobre su caso.",
            "تصفح أدلة عملية مُعدّة من معلومات مراجَعة مع روابط مباشرة إلى المصادر الرسمية. تظهر الأدلة المتاحة باللغة العربية أولاً، ويمكنك أيضاً طرح سؤالك الخاص عبر اسأل كلارفيا.",
          )}
        </p>

        <nav
          aria-label={gh(
            hubLang,
            "Directory languages",
            "Langues du répertoire",
            "Verzeichnissprachen",
            "Sprooche vum Verzeechnes",
            "Idiomas del directorio",
            "لغات الدليل",
          )}
          className="mb-8 flex flex-wrap items-center gap-2 text-xs sm:text-sm"
        >
          {GUIDANCE_HUB_LANGUAGES.map((code) => {
            const active = code === hubLang;
            const label = GUIDE_LOCALE_LABELS[code as GuideLocale] ?? code.toUpperCase();
            return (
              <Link
                key={code}
                href={`/${code}/guidance`}
                hrefLang={code === "lu" ? "lb" : code}
                lang={code === "lu" ? "lb" : code}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 font-medium border transition-colors ${
                  active
                    ? "bg-calm-blue-800 text-white border-calm-blue-800"
                    : "bg-white/80 text-calm-blue-700 border-calm-blue-200 hover:bg-calm-blue-50"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <GuidanceBrowser lang={hubLang} countries={countries} items={items} />

        <section
          aria-labelledby="featured-guides-research-heading"
          className="mt-10 rounded-2xl border border-calm-blue-200 bg-white/75 p-5 sm:p-6 space-y-4"
        >
          <h2
            id="featured-guides-research-heading"
            className="text-lg font-semibold text-calm-blue-800"
            style={headlineStyle}
          >
            {gh(
              hubLang,
              "U.S. State Checklists & Comparative Research (EN)",
              "Guides par État américain & études comparatives (EN)",
              "US-Bundesstaaten & Vergleichsstudien (EN)",
              "US-Bundesstaaten & Vergläichsstudien (EN)",
              "Guías por estado de EE. UU. y estudios comparativos (EN)",
              "أدلة الولايات الأمريكية والدراسات المقارنة (EN)",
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
            href={askHref}
            className="text-calm-blue-700 font-medium underline"
          >
            {askLabel}
          </Link>
          <PatronCtaLink
            href={`/${siteLang}/membership?type=org&billing=annual`}
            sourceSurface="guidance_hub"
            targetType="organization"
            language={adsLanguageCode(siteLang)}
            className="text-sm text-calm-blue-600 hover:text-calm-blue-900 underline underline-offset-2"
          >
            {gh(
              hubLang,
              "Keep these 196-country guides free as a Founding Patron →",
              "Garder ces guides gratuits comme mécène fondateur →",
              "Diese Leitfäden als Gründungsförderer kostenlos halten →",
              "Dës Guiden als Grënnungsmäzen gratis halen →",
              "Ayude a mantener gratuitos estos 196 países como mecenas fundador →",
              "ساهم في إبقاء أدلة 196 دولة مجانية كداعم مؤسس ←",
            )}
          </PatronCtaLink>
        </div>
      </main>
      <FooterSection lang={siteLang} displayLang={hubLang} askLocale={hubLang} />
    </>
  );
}

export const dynamicParams = false;

export function generateStaticParams(): Array<{ lang: GuidanceHubLang }> {
  return GUIDANCE_HUB_LANGUAGES.map((lang) => ({ lang }));
}
