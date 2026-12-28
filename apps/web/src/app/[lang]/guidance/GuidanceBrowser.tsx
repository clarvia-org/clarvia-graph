"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { siteAskHref } from "@/lib/ask-entry";
import { type GuidanceHubLang, l, tr } from "@/lib/i18n";
import { headlineStyle } from "../data";

function gl(
  lang: GuidanceHubLang,
  en: string,
  fr: string,
  de: string,
  lu: string,
  es: string,
  ar: string,
): string {
  if (lang === "es") return es;
  if (lang === "ar") return ar;
  return l(lang, en, fr, de, lu);
}

function guidanceAskHref(lang: GuidanceHubLang): string {
  if (lang === "es" || lang === "ar") return `/ask?lang=${lang}`;
  return siteAskHref(lang);
}

function guidanceAskLabel(lang: GuidanceHubLang): string {
  if (lang === "es") return "Preguntar a Clarvia";
  if (lang === "ar") return "اسأل كلارفيا";
  return tr(lang, "Ask Clarvia");
}

export type MacroRegion = "europe" | "americas" | "asia_pacific" | "mea";

export type GuidanceCardAlternateLink = {
  lang: string;
  label: string;
  href: string;
};

export type GuidanceCardItem = {
  slug: string;
  href: string;
  targetLang: string;
  localLabel: string | null;
  alternateLinks?: GuidanceCardAlternateLink[];
  category:
    | "domestic-bereavement"
    | "terminal-illness-admin"
    | "cross-border-bereavement"
    | "cross-border-terminal-illness";
  macroRegion: MacroRegion;
  countryOfDeath: string;
  countryOfDeathEn?: string;
  countryOfDeathCode: string;
  subdivisionCode?: string;
  subdivisionName?: string;
  citizenshipCountry: string;
  citizenshipCountryEn?: string;
  citizenshipCountryCode: string;
  title: string;
  cardSummary: string;
};

export type GuidanceCountryOption = {
  code: string;
  label: string;
  labelEn: string;
  macroRegion: MacroRegion;
};

type SituationFilter = "all" | "bereavement" | "terminal" | "cross_border";

const QUICK_COUNTRY_CODES_BY_LANG: Record<GuidanceHubLang, readonly string[]> = {
  en: ["US", "GB", "CA", "AU", "IN", "FR", "DE", "ES", "IT", "MX"],
  fr: ["FR", "CA", "US", "GB", "DE", "ES", "IT", "AU", "IN", "MX"],
  de: ["DE", "US", "GB", "FR", "ES", "IT", "CA", "AU", "IN", "MX"],
  lu: ["LU", "FR", "DE", "GB", "US", "ES", "IT", "CA", "AU", "IN"],
  es: ["MX", "CO", "ES", "AR", "PE", "VE", "EC", "DO", "BO", "US"],
  ar: ["EG", "DZ", "MA", "SA", "AE", "JO", "OM", "TN", "IQ", "FR"],
};

export const COUNTRY_SEARCH_ALIASES: Record<string, string> = {
  AE: "uae u.a.e. united arab emirates dubai abu dhabi emirats arabes unis vereinigte arabische emirate",
  AT: "austria autriche osterreich",
  BE: "belgium belgique belgien belsch",
  CH: "switzerland suisse schweiz confederation helvetique",
  CI: "cote d'ivoire cote divoire ivory coast elfenbeinkuste",
  CD: "drc dr congo democratic republic of the congo congo-kinshasa rdc",
  CG: "republic of the congo congo-brazzaville",
  CV: "cape verde cabo verde cap-vert kap verde",
  CZ: "czechia czech republic tchequie tschechien",
  DE: "germany deutschland allemagne daitschland",
  DK: "denmark danemark",
  ES: "spain espagne spanien spuenien",
  FR: "france frankreich frankraich",
  GB: "uk u.k. united kingdom great britain britain england scotland wales northern ireland royaume-uni grande-bretagne angleterre grossbritannien",
  GR: "greece grece griechenland",
  IT: "italy italie italien",
  KP: "north korea dprk coree du nord nordkorea",
  KR: "south korea rok republic of korea coree du sud sudkorea",
  LU: "luxembourg luxemburg letzebuerg",
  MA: "morocco maroc marokko",
  MK: "north macedonia macedonia macedoine du nord nordmazedonien",
  MM: "myanmar burma birmanie",
  NL: "holland netherlands the netherlands pays-bas niederlande",
  NZ: "new zealand nz nouvelle-zelande neuseeland",
  PL: "poland pologne polen",
  PT: "portugal",
  RO: "romania roumanie rumanien",
  RU: "russia russian federation russie russland",
  SA: "saudi arabia ksa arabie saoudite saudi-arabien",
  SE: "sweden suede schweden",
  SZ: "eswatini swaziland",
  TL: "timor-leste east timor timor oriental osttimor",
  TR: "turkey turkiye turquie turkei",
  TW: "taiwan roc",
  UA: "ukraine",
  US: "usa u.s. u.s.a. united states united states of america america etats-unis etats unis vereinigte staaten amerika",
  VN: "vietnam viet nam",
  ZA: "south africa rsa afrique du sud sudafrika",
};

const BEREAVEMENT_TOPIC_PHRASES: readonly string[] = [
  "after a death",
  "after death",
  "death certificate",
  "death registration",
  "funeral director",
  "next of kin",
  "survivor pension",
  "acte de deces",
  "certificat de deces",
  "certificado de defuncion",
  "acta de defuncion",
  "partida de defuncion",
  "certificato di morte",
  "certidao de obito",
  "akt zgonu",
  "olum belgesi",
  "veraset vergisi",
  "شهادة الوفاة",
  "تسجيل الوفاة",
  "اعلام الوراثة",
  "حصر الارث",
  "معاش الوفاة",
];

const BEREAVEMENT_TOPIC_TOKENS: readonly string[] = [
  "bereavement",
  "death",
  "funeral",
  "burial",
  "cremation",
  "probate",
  "estate",
  "inheritance",
  "succession",
  "widow",
  "widower",
  "coroner",
  "sterbeurkunde",
  "bestattung",
  "nachlass",
  "erbschaft",
  "todesfall",
  "hinterbliebenenrente",
  "deces",
  "obseques",
  "enterrement",
  "heritage",
  "notaire",
  "doud",
  "doudesfall",
  "ierfschaft",
  "herencia",
  "defuncion",
  "fallecimiento",
  "testamento",
  "successione",
  "overlijdensakte",
  "erfenis",
  "spadek",
  "heranca",
  "veraset",
  "cenaze",
  "وفاة",
  "الوفاة",
  "ميراث",
  "الميراث",
  "ارث",
  "الارث",
  "تركة",
  "التركة",
  "جنازة",
  "الجنازة",
  "دفن",
  "الدفن",
  "معاش",
];

const CROSS_BORDER_BEREAVEMENT_PHRASES: readonly string[] = [
  ...BEREAVEMENT_TOPIC_PHRASES,
  "cross border",
  "cross-border",
  "formul c",
  "cenaze nakli",
  "نقل الجثمان",
  "ترحيل الجثمان",
  "الوفاة في الخارج",
];

const CROSS_BORDER_BEREAVEMENT_TOKENS: readonly string[] = [
  ...BEREAVEMENT_TOPIC_TOKENS,
  "international",
  "abroad",
  "overseas",
  "repatriation",
  "consular",
  "embassy",
  "apostille",
  "leichenpass",
  "rapatriement",
  "consulat",
  "ambassade",
  "ausland",
  "uberfuhrung",
  "uberfuehrung",
  "repatriacion",
  "konsolosluk",
  "جثمان",
  "الجثمان",
  "قنصلية",
  "القنصلية",
  "سفارة",
  "السفارة",
  "ابوستيل",
  "الخارج",
];

const TERMINAL_TOPIC_PHRASES: readonly string[] = [
  "end of life",
  "end-of-life",
  "serious illness",
  "terminal illness",
  "advance directive",
  "advance care",
  "living will",
  "power of attorney",
  "healthcare proxy",
  "estate planning",
  "directives anticipees",
  "personne de confiance",
  "mandat de protection future",
  "soins palliatifs",
  "fin de vie",
  "testamento vital",
  "instrucciones previas",
  "poder notarial",
  "disposizioni anticipate",
  "مرض خطير",
  "المرض الخطير",
  "مرض عضال",
  "رعاية تلطيفية",
  "الرعاية التلطيفية",
  "توجيه مسبق",
  "التوجيه المسبق",
  "توكيل رسمي",
];

const TERMINAL_TOPIC_TOKENS: readonly string[] = [
  "terminal",
  "palliative",
  "hospice",
  "incapacity",
  "guardianship",
  "testament",
  "patientenverfugung",
  "patientenverfuegung",
  "vorsorgevollmacht",
  "betreuungsverfugung",
  "betreuungsverfuegung",
  "palliativ",
  "vorsorge",
  "levenstestament",
  "volmacht",
  "wilsverklaring",
  "virsuerg",
  "وصية",
  "الوصية",
  "توكيل",
  "التوكيل",
  "تلطيفية",
  "عضال",
];

const CROSS_BORDER_TERMINAL_PHRASES: readonly string[] = [
  ...TERMINAL_TOPIC_PHRASES,
  "cross border",
  "cross-border",
];

const CROSS_BORDER_TERMINAL_TOKENS: readonly string[] = [
  ...TERMINAL_TOPIC_TOKENS,
  "international",
  "abroad",
  "overseas",
  "expat",
  "consular",
  "embassy",
  "ausland",
  "etranger",
];

export const TOPIC_SEARCH_ALIASES: Record<
  GuidanceCardItem["category"],
  { phrases: readonly string[]; tokens: readonly string[] }
> = {
  "domestic-bereavement": {
    phrases: BEREAVEMENT_TOPIC_PHRASES,
    tokens: BEREAVEMENT_TOPIC_TOKENS,
  },
  "cross-border-bereavement": {
    phrases: CROSS_BORDER_BEREAVEMENT_PHRASES,
    tokens: CROSS_BORDER_BEREAVEMENT_TOKENS,
  },
  "terminal-illness-admin": {
    phrases: TERMINAL_TOPIC_PHRASES,
    tokens: TERMINAL_TOPIC_TOKENS,
  },
  "cross-border-terminal-illness": {
    phrases: CROSS_BORDER_TERMINAL_PHRASES,
    tokens: CROSS_BORDER_TERMINAL_TOKENS,
  },
};

const COMPILED_TOPIC_ALIASES: Record<
  GuidanceCardItem["category"],
  { phraseRes: readonly RegExp[]; tokens: readonly string[] }
> = {
  "domestic-bereavement": compileTopicAliases(TOPIC_SEARCH_ALIASES["domestic-bereavement"]),
  "cross-border-bereavement": compileTopicAliases(TOPIC_SEARCH_ALIASES["cross-border-bereavement"]),
  "terminal-illness-admin": compileTopicAliases(TOPIC_SEARCH_ALIASES["terminal-illness-admin"]),
  "cross-border-terminal-illness": compileTopicAliases(TOPIC_SEARCH_ALIASES["cross-border-terminal-illness"]),
};

function compileTopicAliases(entry: {
  phrases: readonly string[];
  tokens: readonly string[];
}): { phraseRes: readonly RegExp[]; tokens: readonly string[] } {
  return {
    phraseRes: entry.phrases.map((phrase) => {
      const folded = foldSearchText(phrase);
      const escaped = folded.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "gu");
    }),
    tokens: entry.tokens.map(foldSearchText),
  };
}

const QUERY_SPLIT_RE = /[\s,;?!:()[\]"،؟]+/;

const DISPLAY_NAMES_CACHE: Record<string, string> = {};
const INTL_LOCALES = ["en", "fr", "de", "es", "ar"] as const;
const INTL_FORMATTERS =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames !== "undefined"
    ? INTL_LOCALES.map(
        (loc) => new Intl.DisplayNames([loc], { type: "region" }),
      )
    : [];

export function foldSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[’‘`]/g, "'")
    .toLowerCase()
    .trim();
}

function getMultilingualCountryAliases(code: string): string {
  const cached = DISPLAY_NAMES_CACHE[code];
  if (cached !== undefined) return cached;
  const parts: string[] = [COUNTRY_SEARCH_ALIASES[code] ?? ""];
  for (const fmt of INTL_FORMATTERS) {
    try {
      const name = fmt.of(code);
      if (name && name !== code) parts.push(name);
    } catch {
      // Ignore unsupported region code
    }
  }
  const built = foldSearchText(parts.join(" "));
  DISPLAY_NAMES_CACHE[code] = built;
  return built;
}

function matchesTokenInText(tok: string, text: string): boolean {
  if (tok.length <= 3) {
    const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(text);
  }
  return text.includes(tok);
}

function stripTopicPhrases(
  category: GuidanceCardItem["category"],
  normalizedQuery: string,
): { remainingQuery: string; matchedTopicPhrase: boolean } {
  const compiledTopics = COMPILED_TOPIC_ALIASES[category];
  let remainingQuery = normalizedQuery;
  let matchedTopicPhrase = false;

  for (const phraseRe of compiledTopics.phraseRes) {
    const next = remainingQuery.replace(phraseRe, " ").trim();
    if (next !== remainingQuery) {
      matchedTopicPhrase = true;
      remainingQuery = next;
    }
  }

  return { remainingQuery, matchedTopicPhrase };
}

export function matchesGuidanceSearch(
  item: GuidanceCardItem,
  rawQuery: string,
): boolean {
  const normalizedQuery = foldSearchText(rawQuery);
  if (!normalizedQuery) return true;

  const haystack = foldSearchText(
    `${item.countryOfDeath} ${item.countryOfDeathEn ?? ""} ${item.countryOfDeathCode} ${item.subdivisionName ?? ""} ${item.subdivisionCode ?? ""} ${getMultilingualCountryAliases(item.countryOfDeathCode)} ${item.citizenshipCountry} ${item.citizenshipCountryEn ?? ""} ${item.citizenshipCountryCode} ${getMultilingualCountryAliases(item.citizenshipCountryCode)} ${item.title} ${item.cardSummary}`,
  );

  const compiledTopics = COMPILED_TOPIC_ALIASES[item.category];
  const { remainingQuery, matchedTopicPhrase } = stripTopicPhrases(
    item.category,
    normalizedQuery,
  );

  const tokens = remainingQuery.split(QUERY_SPLIT_RE).filter(Boolean);
  if (tokens.length === 0) return matchedTopicPhrase;

  return tokens.every(
    (tok) =>
      matchesTokenInText(tok, haystack) ||
      (tok.length >= 4 &&
        compiledTopics.tokens.some(
          (alias) => alias === tok || (tok.length >= 6 && alias.startsWith(tok)),
        )),
  );
}

/**
 * Returns how many search tokens match the item's country names/codes/aliases directly
 * (so country hits rank ahead of incidental summary text hits).
 */
export function countryMatchScore(
  item: GuidanceCardItem,
  rawQuery: string,
): number {
  const normalizedQuery = foldSearchText(rawQuery);
  if (!normalizedQuery) return 0;
  const { remainingQuery } = stripTopicPhrases(item.category, normalizedQuery);
  if (!remainingQuery) return 0;
  const countryHaystack = foldSearchText(
    `${item.countryOfDeath} ${item.countryOfDeathEn ?? ""} ${item.countryOfDeathCode} ${item.subdivisionName ?? ""} ${item.subdivisionCode ?? ""} ${getMultilingualCountryAliases(item.countryOfDeathCode)} ${item.citizenshipCountry} ${item.citizenshipCountryEn ?? ""} ${item.citizenshipCountryCode} ${getMultilingualCountryAliases(item.citizenshipCountryCode)}`,
  );
  const tokens = remainingQuery.split(QUERY_SPLIT_RE).filter(Boolean);
  let score = 0;
  for (const tok of tokens) {
    if (matchesTokenInText(tok, countryHaystack)) {
      score += 1;
    }
  }
  return score;
}

function macroRegionOrderForLang(lang: GuidanceHubLang): MacroRegion[] {
  if (lang === "es") return ["americas", "europe", "mea", "asia_pacific"];
  if (lang === "ar") return ["mea", "europe", "americas", "asia_pacific"];
  return ["europe", "americas", "mea", "asia_pacific"];
}

function macroRegionLabel(region: MacroRegion, lang: GuidanceHubLang): string {
  switch (region) {
    case "europe":
      return gl(lang, "Europe", "Europe", "Europa", "Europa", "Europa", "أوروبا");
    case "americas":
      return gl(
        lang,
        "Americas & Caribbean",
        "Amériques et Caraïbes",
        "Amerika & Karibik",
        "Amerika & Karibik",
        "América y el Caribe",
        "الأمريكتان والكاريبي",
      );
    case "mea":
      return gl(
        lang,
        "Middle East & Africa",
        "Moyen-Orient et Afrique",
        "Naher Osten & Afrika",
        "Noen Osten & Afrika",
        "Oriente Medio y África",
        "الشرق الأوسط وأفريقيا",
      );
    case "asia_pacific":
      return gl(
        lang,
        "Asia-Pacific",
        "Asie-Pacifique",
        "Asien-Pazifik",
        "Asien-Pazifik",
        "Asia-Pacífico",
        "آسيا والمحيط الهادئ",
      );
  }
}

function categoryBadgeLabel(
  category: GuidanceCardItem["category"],
  lang: GuidanceHubLang,
): string {
  switch (category) {
    case "domestic-bereavement":
      return gl(
        lang,
        "After a death",
        "Après un décès",
        "Nach einem Todesfall",
        "No engem Doudesfall",
        "Tras un fallecimiento",
        "بعد الوفاة",
      );
    case "terminal-illness-admin":
      return gl(
        lang,
        "Serious or terminal illness",
        "Maladie grave ou fin de vie",
        "Schwere Krankheit & Vorsorge",
        "Schwéier Krankheet & Virsuerg",
        "Enfermedad grave o terminal",
        "مرض خطير أو عضال",
      );
    case "cross-border-bereavement":
      return gl(
        lang,
        "Cross-border · After a death",
        "International · Après un décès",
        "Grenzüberschreitend · Todesfall",
        "Grenzüberschreidend · Doudesfall",
        "Internacional · Fallecimiento",
        "عابر للحدود · بعد الوفاة",
      );
    case "cross-border-terminal-illness":
      return gl(
        lang,
        "Cross-border · Serious illness",
        "International · Maladie grave",
        "Grenzüberschreitend · Vorsorge",
        "Grenzüberschreidend · Virsuerg",
        "Internacional · Enfermedad grave",
        "عابر للحدود · مرض خطير",
      );
  }
}

function languageBadgeInfo(
  item: GuidanceCardItem,
  siteLang: GuidanceHubLang,
): { text: string; isNativeMatch: boolean } | null {
  if (
    siteLang === "fr" ||
    siteLang === "de" ||
    siteLang === "lu" ||
    siteLang === "es" ||
    siteLang === "ar"
  ) {
    if (item.targetLang === siteLang) {
      return {
        text:
          siteLang === "fr"
            ? "Français"
            : siteLang === "de"
              ? "Deutsch"
              : siteLang === "lu"
                ? "Lëtzebuergesch"
                : siteLang === "es"
                  ? "Español"
                  : "العربية",
        isNativeMatch: true,
      };
    }
    return {
      text: gl(
        siteLang,
        "English",
        "En anglais",
        "Auf Englisch",
        "Op Englesch",
        "En inglés",
        "بالإنجليزية",
      ),
      isNativeMatch: false,
    };
  }
  if (item.localLabel) {
    return {
      text: `EN + ${item.localLabel}`,
      isNativeMatch: false,
    };
  }
  return null;
}

function matchesSituation(
  item: GuidanceCardItem,
  situation: SituationFilter,
): boolean {
  if (situation === "all") return true;
  if (situation === "bereavement") {
    return (
      item.category === "domestic-bereavement" ||
      item.category === "cross-border-bereavement"
    );
  }
  if (situation === "terminal") {
    return (
      item.category === "terminal-illness-admin" ||
      item.category === "cross-border-terminal-illness"
    );
  }
  return item.countryOfDeathCode !== item.citizenshipCountryCode;
}

function GuideCard({ item, lang }: { item: GuidanceCardItem; lang: GuidanceHubLang }) {
  const isCrossBorder = item.countryOfDeathCode !== item.citizenshipCountryCode;
  const isTerminal =
    item.category === "terminal-illness-admin" ||
    item.category === "cross-border-terminal-illness";
  const langBadge = languageBadgeInfo(item, lang);
  const dirArrow = lang === "ar" ? "←" : "→";

  return (
    <article className="glass-panel p-5 sm:p-6 hover:shadow-md transition-shadow flex flex-col justify-between">
      <Link href={item.href} className="block flex-grow focus:outline-none focus-visible:ring-2 focus-visible:ring-calm-blue-400 rounded-lg">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
              {isCrossBorder
                ? `${item.countryOfDeath} (${item.countryOfDeathCode}) ${dirArrow} ${item.citizenshipCountry} (${item.citizenshipCountryCode})`
                : item.subdivisionName && item.subdivisionCode
                  ? `${item.subdivisionName}, ${item.countryOfDeath} (${item.subdivisionCode})`
                  : `${item.countryOfDeath} (${item.countryOfDeathCode})`}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                  isTerminal
                    ? "bg-amber-50/80 text-amber-900 border-amber-200"
                    : "bg-calm-blue-50 text-calm-blue-700 border-calm-blue-200"
                }`}
              >
                {categoryBadgeLabel(item.category, lang)}
              </span>
              {langBadge ? (
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                    langBadge.isNativeMatch
                      ? "bg-emerald-50/90 text-emerald-800 border-emerald-200 font-semibold"
                      : "bg-white/80 text-calm-blue-600 border-calm-blue-200"
                  }`}
                >
                  {langBadge.text}
                </span>
              ) : null}
            </div>
          </div>
          <h3 className="text-lg font-semibold text-calm-blue-800 mb-2 leading-snug">
            {item.title}
          </h3>
        </div>
        <p className="text-sm text-calm-blue-600 leading-relaxed">
          {item.cardSummary}
        </p>
      </Link>
      {item.alternateLinks && item.alternateLinks.length > 0 ? (
        <div className="mt-3 pt-2.5 border-t border-calm-blue-100/80 flex flex-wrap items-center gap-1.5">
          {item.alternateLinks.map((alt) => (
            <Link
              key={alt.href}
              href={alt.href}
              hrefLang={alt.lang}
              lang={alt.lang}
              className="text-[11px] font-medium text-calm-blue-700 hover:text-calm-blue-900 bg-calm-blue-50/80 hover:bg-calm-blue-100 border border-calm-blue-200/80 rounded-full px-2.5 py-0.5 transition-colors"
            >
              {alt.label} {dirArrow}
            </Link>
          ))}
        </div>
      ) : null}
    </article>
  );
}

export default function GuidanceBrowser({
  lang,
  countries,
  items,
}: {
  lang: GuidanceHubLang;
  countries: GuidanceCountryOption[];
  items: GuidanceCardItem[];
}) {
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [situation, setSituation] = useState<SituationFilter>("all");

  const selectedCountry = useMemo(
    () =>
      selectedCountryCode === "all"
        ? undefined
        : countries.find((c) => c.code === selectedCountryCode),
    [countries, selectedCountryCode],
  );

  const quickCountries = useMemo(() => {
    const codes = QUICK_COUNTRY_CODES_BY_LANG[lang] ?? QUICK_COUNTRY_CODES_BY_LANG.en;
    return codes
      .map((code) => countries.find((c) => c.code === code))
      .filter((c): c is GuidanceCountryOption => Boolean(c));
  }, [countries, lang]);

  const normalizedQuery = foldSearchText(searchQuery);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (!matchesSituation(item, situation)) return false;

      if (selectedCountryCode !== "all") {
        const matchesCountry =
          item.countryOfDeathCode === selectedCountryCode ||
          item.citizenshipCountryCode === selectedCountryCode;
        if (!matchesCountry) return false;
      }

      if (!normalizedQuery) return true;

      return matchesGuidanceSearch(item, normalizedQuery);
    });
  }, [items, normalizedQuery, selectedCountryCode, situation]);

  const sortLocale = lang === "lu" ? "fr" : lang;
  const macroRegionOrder = useMemo(() => macroRegionOrderForLang(lang), [lang]);
  const singleCountryItems = useMemo(
    () =>
      filteredItems
        .filter((i) => i.countryOfDeathCode === i.citizenshipCountryCode)
        .sort((a, b) => {
          if (normalizedQuery) {
            const scoreDiff =
              countryMatchScore(b, normalizedQuery) -
              countryMatchScore(a, normalizedQuery);
            if (scoreDiff !== 0) return scoreDiff;
          }
          const aNative = a.targetLang === lang ? 0 : 1;
          const bNative = b.targetLang === lang ? 0 : 1;
          if (aNative !== bNative) return aNative - bNative;
          const cmp = a.countryOfDeath.localeCompare(b.countryOfDeath, sortLocale);
          if (cmp !== 0) return cmp;
          return a.category === "domestic-bereavement" ? -1 : 1;
        }),
    [filteredItems, lang, normalizedQuery, sortLocale],
  );

  const nationalItems = useMemo(
    () => singleCountryItems.filter((i) => !i.subdivisionCode),
    [singleCountryItems],
  );

  const stateItems = useMemo(
    () =>
      singleCountryItems
        .filter((i) => Boolean(i.subdivisionCode))
        .sort((a, b) =>
          (a.subdivisionName ?? a.title).localeCompare(
            b.subdivisionName ?? b.title,
            sortLocale,
          ),
        ),
    [singleCountryItems, sortLocale],
  );

  const crossBorderItems = useMemo(
    () =>
      filteredItems
        .filter((i) => i.countryOfDeathCode !== i.citizenshipCountryCode)
        .sort((a, b) => {
          const aNative = a.targetLang === lang ? 0 : 1;
          const bNative = b.targetLang === lang ? 0 : 1;
          if (aNative !== bNative) return aNative - bNative;

          if (normalizedQuery) {
            const scoreDiff =
              countryMatchScore(b, normalizedQuery) -
              countryMatchScore(a, normalizedQuery);
            if (scoreDiff !== 0) return scoreDiff;
          }

          if (selectedCountryCode !== "all") {
            const aOutbound = a.countryOfDeathCode === selectedCountryCode ? 0 : 1;
            const bOutbound = b.countryOfDeathCode === selectedCountryCode ? 0 : 1;
            if (aOutbound !== bOutbound) return aOutbound - bOutbound;
          }

          const aBereavement = a.category.includes("bereavement") ? 0 : 1;
          const bBereavement = b.category.includes("bereavement") ? 0 : 1;
          if (aBereavement !== bBereavement) return aBereavement - bBereavement;

          return a.countryOfDeath.localeCompare(b.countryOfDeath, sortLocale);
        }),
    [filteredItems, lang, normalizedQuery, selectedCountryCode, sortLocale],
  );

  const hasActiveFilter =
    selectedCountryCode !== "all" ||
    normalizedQuery.length > 0 ||
    situation !== "all";

  return (
    <div className="space-y-10">
      {/* Unified Country Selector + Search + Situation Filter Panel */}
      <section
        aria-label={gl(
          lang,
          "Find checklists by country or situation",
          "Rechercher un guide par pays ou par situation",
          "Checklisten nach Land oder Situation finden",
          "Checklëschten no Land oder Situatioun fannen",
          "Buscar guías por país o situación",
          "ابحث عن الأدلة حسب الدولة أو الحالة",
        )}
        className="glass-panel p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Country Selector Dropdown (All 196 Sovereign Jurisdictions) */}
          <div>
            <label
              htmlFor="guidance-country"
              className="block text-sm font-semibold text-calm-blue-800 mb-2"
            >
              {gl(
                lang,
                tr("en", "Country"),
                tr("fr", "Country"),
                tr("de", "Country"),
                tr("lu", "Country"),
                "País",
                "الدولة",
              )}{" "}
              <span className="font-normal text-calm-blue-500">
                ({countries.length})
              </span>
            </label>
            <select
              id="guidance-country"
              value={selectedCountryCode}
              onChange={(event) => setSelectedCountryCode(event.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-calm-blue-200 bg-white text-base text-calm-blue-800 focus:outline-none focus:ring-2 focus:ring-calm-blue-400"
            >
              <option value="all">
                {gl(
                  lang,
                  `All countries (${countries.length})`,
                  `Tous les pays (${countries.length})`,
                  `Alle Länder (${countries.length})`,
                  `All Länner (${countries.length})`,
                  `Todos los países (${countries.length})`,
                  `جميع الدول (${countries.length})`,
                )}
              </option>
              {countries.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label} ({item.code})
                </option>
              ))}
            </select>
          </div>

          {/* Instant Search Input */}
          <div>
            <label
              htmlFor="guidance-search"
              className="block text-sm font-semibold text-calm-blue-800 mb-2"
            >
              {gl(
                lang,
                "Search by country or topic",
                "Rechercher par pays ou par sujet",
                "Suche nach Land oder Thema",
                "Sich no Land oder Thema",
                "Buscar por país o tema",
                "البحث حسب الدولة أو الموضوع",
              )}
            </label>
            <div className="relative">
              <input
                id="guidance-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={gl(
                  lang,
                  "e.g. United States, UK Spain, probate, pension…",
                  "ex. France, Maroc, Royaume-Uni, succession, pension…",
                  "z. B. Deutschland, Österreich, Nachlass, Rente…",
                  "z. B. Lëtzebuerg, Frankräich, Ierfschaft, Pensioun…",
                  "ej. México, Perú, España, acta de defunción, herencia…",
                  "مثل: مصر، الجزائر، المغرب، شهادة الوفاة، الميراث…",
                )}
                className="w-full px-4 py-3 rounded-xl border border-calm-blue-200 bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-blue-400"
              />
            </div>
          </div>
        </div>

        {/* Quick-Jump Country Chips (Major Global Jurisdictions) */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-calm-blue-500 mr-1">
            {gl(
              lang,
              "Quick select:",
              "Accès rapide :",
              "Schnellauswahl:",
              "Schnellauswiel:",
              "Acceso rápido:",
              "اختيار سريع:",
            )}
          </span>
          {quickCountries.map((c) => {
            const active = selectedCountryCode === c.code;
            return (
              <button
                key={c.code}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setSelectedCountryCode(active ? "all" : c.code)
                }
                className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
                  active
                    ? "bg-calm-blue-700 text-white border-calm-blue-700"
                    : "bg-white/80 text-calm-blue-700 border-calm-blue-200 hover:bg-calm-blue-50"
                }`}
              >
                {c.label} ({c.code})
              </button>
            );
          })}
        </div>

        {/* Situation Filter Pills + Reset */}
        <div className="mt-5 pt-4 border-t border-calm-blue-100 flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={gl(
              lang,
              "Filter by situation",
              "Filtrer par situation",
              "Nach Situation filtern",
              "No Situatioun filteren",
              "Filtrar por situación",
              "تصفية حسب الحالة",
            )}
          >
            {(
              [
                {
                  id: "all",
                  label: gl(
                    lang,
                    "All guides",
                    "Tous les guides",
                    "Alle Leitfäden",
                    "All Guiden",
                    "Todas las guías",
                    "جميع الأدلة",
                  ),
                },
                {
                  id: "bereavement",
                  label: gl(
                    lang,
                    "After a death",
                    "Après un décès",
                    "Nach einem Todesfall",
                    "No engem Doudesfall",
                    "Tras un fallecimiento",
                    "بعد الوفاة",
                  ),
                },
                {
                  id: "terminal",
                  label: gl(
                    lang,
                    "Serious or terminal illness",
                    "Maladie grave & fin de vie",
                    "Schwere Krankheit & Vorsorge",
                    "Schwéier Krankheet & Virsuerg",
                    "Enfermedad grave o terminal",
                    "مرض خطير أو عضال",
                  ),
                },
                {
                  id: "cross_border",
                  label: gl(
                    lang,
                    "Cross-border (two countries)",
                    "International (deux pays)",
                    "Grenzüberschreitend (zwei Länder)",
                    "Grenzüberschreidend (zwee Länner)",
                    "Internacional (dos países)",
                    "عابر للحدود (دولتان)",
                  ),
                },
              ] as const
            ).map((tab) => {
              const active = situation === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSituation(tab.id)}
                  className={`text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-full border transition-colors ${
                    active
                      ? "bg-calm-blue-800 text-white border-calm-blue-800"
                      : "bg-white text-calm-blue-700 border-calm-blue-200 hover:bg-calm-blue-50"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={() => {
                setSelectedCountryCode("all");
                setSearchQuery("");
                setSituation("all");
              }}
              className="text-xs font-semibold text-calm-blue-700 underline hover:text-calm-blue-900"
            >
              {gl(
                lang,
                "Reset filters",
                "Réinitialiser les filtres",
                "Filter zurücksetzen",
                "Filter zrécksetzen",
                "Restablecer filtros",
                "إعادة ضبط التصفية",
              )}
            </button>
          ) : null}
        </div>
      </section>

      {/* CASE 1: Specific Country Selected from Dropdown or Quick Chip */}
      {selectedCountry ? (
        <section aria-live="polite" className="space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-calm-blue-100 pb-3">
            <h2
              className="text-2xl sm:text-3xl font-semibold text-calm-blue-800"
              style={headlineStyle}
            >
              {selectedCountry.label} ({selectedCountry.code})
            </h2>
            <span className="text-sm text-calm-blue-600">
              {gl(
                lang,
                `${filteredItems.length} published guide${filteredItems.length === 1 ? "" : "s"}`,
                `${filteredItems.length} guide${filteredItems.length === 1 ? "" : "s"} publié${filteredItems.length === 1 ? "" : "s"}`,
                `${filteredItems.length} veröffentlichte Leitfäden`,
                `${filteredItems.length} publizéiert Guiden`,
                `${filteredItems.length} guía${filteredItems.length === 1 ? "" : "s"} publicada${filteredItems.length === 1 ? "" : "s"}`,
                `${filteredItems.length} دليل منشور`,
              )}
            </span>
          </div>

          {nationalItems.length > 0 ? (
            <div>
              <h3 className="text-lg font-semibold text-calm-blue-800 mb-3">
                {gl(
                  lang,
                  `National Checklists for ${selectedCountry.label}`,
                  `Guides nationaux — ${selectedCountry.label}`,
                  `Nationale Checklisten — ${selectedCountry.label}`,
                  `National Checklëschten — ${selectedCountry.label}`,
                  `Guías nacionales — ${selectedCountry.label}`,
                  `الأدلة الوطنية — ${selectedCountry.label}`,
                )}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {nationalItems.map((item) => (
                  <GuideCard key={item.slug} item={item} lang={lang} />
                ))}
              </div>
            </div>
          ) : null}

          {stateItems.length > 0 ? (
            <div>
              <h3 className="text-lg font-semibold text-calm-blue-800 mb-3">
                {gl(
                  lang,
                  `State Checklists (${stateItems.length})`,
                  `Guides par État (${stateItems.length})`,
                  `Checklisten nach Bundesstaat (${stateItems.length})`,
                  `Checklëschten no Bundesstaat (${stateItems.length})`,
                  `Guías por estado (${stateItems.length})`,
                  `أدلة الولايات (${stateItems.length})`,
                )}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {stateItems.map((item) => (
                  <GuideCard key={item.slug} item={item} lang={lang} />
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="text-lg font-semibold text-calm-blue-800 mb-2">
              {gl(
                lang,
                `Cross-Border Guides Involving ${selectedCountry.label}`,
                `Guides internationaux impliquant ${selectedCountry.label}`,
                `Grenzüberschreitende Leitfäden mit Bezug zu ${selectedCountry.label}`,
                `Grenzüberschreidend Guide mat Bezug op ${selectedCountry.label}`,
                `Guías internacionales relacionadas con ${selectedCountry.label}`,
                `الأدلة العابرة للحدود المرتبطة بـ ${selectedCountry.label}`,
              )}
            </h3>
            {crossBorderItems.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-3">
                {crossBorderItems.map((item) => (
                  <GuideCard key={item.slug} item={item} lang={lang} />
                ))}
              </div>
            ) : (
              <div className="glass-panel p-6">
                <p className="text-sm text-calm-blue-700 leading-relaxed mb-3">
                  {gl(
                    lang,
                    `Need cross-border guidance connecting ${selectedCountry.label} with another country (repatriation, foreign death certificate recognition, or international estate settlement)? Start with the ${selectedCountry.label} checklist above or ask Clarvia directly about your two-country situation.`,
                    `Vous avez besoin d'informations internationales reliant ${selectedCountry.label} à un autre pays (rapatriement, reconnaissance d'acte de décès étranger ou succession internationale) ? Consultez le guide national ci-dessus ou posez votre question à Ask Clarvia.`,
                    `Benötigen Sie grenzüberschreitende Orientierung zwischen ${selectedCountry.label} und einem anderen Staat (Überführung, Anerkennung ausländischer Sterbeurkunden oder internationaler Nachlass)? Nutzen Sie die obige nationale Checkliste oder wenden Sie sich direkt an Ask Clarvia.`,
                    `Braucht Dir grenzüberschreidend Orientéierung tëscht ${selectedCountry.label} an engem anere Land? Kuckt d'national Checklëscht hei uewen oder stellt Är Fro direkt un Ask Clarvia.`,
                    `¿Necesita orientación internacional que conecte ${selectedCountry.label} con otro país (repatriación, apostilla o sucesión internacional)? Empiece por la guía nacional anterior o consulte directamente a Ask Clarvia.`,
                    `هل تحتاج إلى إرشادات عابرة للحدود تربط ${selectedCountry.label} بدولة أخرى (نقل الجثمان أو تصديق شهادة الوفاة أو الميراث الدولي)؟ ابدأ بالدليل الوطني أعلاه أو اسأل كلارفيا مباشرة.`,
                  )}
                </p>
                <Link
                  href={guidanceAskHref(lang)}
                  className="text-sm font-semibold text-calm-blue-700 underline hover:text-calm-blue-900"
                >
                  {guidanceAskLabel(lang)} {lang === "ar" ? "←" : "→"}
                </Link>
              </div>
            )}
          </div>
        </section>
      ) : normalizedQuery.length > 0 || situation !== "all" ? (
        /* CASE 2: Search Query or Situation Tab Active across All Countries */
        <section aria-live="polite" className="space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-calm-blue-100 pb-3">
            <h2
              className="text-2xl font-semibold text-calm-blue-800"
              style={headlineStyle}
            >
              {gl(
                lang,
                `Matching Guides (${filteredItems.length})`,
                `Guides correspondants (${filteredItems.length})`,
                `Passende Leitfäden (${filteredItems.length})`,
                `Passend Guiden (${filteredItems.length})`,
                `Guías coincidentes (${filteredItems.length})`,
                `الأدلة المطابقة (${filteredItems.length})`,
              )}
            </h2>
          </div>

          {filteredItems.length === 0 ? (
            <div className="glass-panel p-6 sm:p-8">
              <p className="text-base text-calm-blue-700 leading-relaxed mb-4">
                {gl(
                  lang,
                  "No pre-published checklist matched that exact filter. You can reset the filter above or ask Clarvia directly about your specific country or cross-border situation.",
                  "Aucun guide pré-publié ne correspond exactement à cette recherche. Vous pouvez réinitialiser les filtres ou poser directement votre question à Ask Clarvia.",
                  "Keine veröffentlichte Checkliste entspricht genau diesem Filter. Setzen Sie den Filter zurück oder schildern Sie Ihre Situation direkt bei Ask Clarvia.",
                  "Keng publizéiert Checklëscht entsprécht genee dësem Filter. Setzt de Filter zréck oder stellt Är Fro direkt bei Ask Clarvia.",
                  "Ninguna guía publicada coincide exactamente con ese filtro. Puede restablecer los filtros arriba o consultar directamente a Ask Clarvia sobre su país o caso internacional.",
                  "لا يوجد دليل منشور يطابق هذا البحث تماماً. يمكنك إعادة ضبط التصفية أعلاه أو سؤال كلارفيا مباشرة عن بلدك أو حالتك.",
                )}
              </p>
              <Link
                href={guidanceAskHref(lang)}
                className="text-calm-blue-700 font-semibold underline"
              >
                {guidanceAskLabel(lang)} {lang === "ar" ? "←" : "→"}
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              {nationalItems.length > 0 ? (
                <div>
                  <h3 className="text-lg font-semibold text-calm-blue-800 mb-3">
                    {gl(
                      lang,
                      `National Checklists (${nationalItems.length})`,
                      `Guides nationaux (${nationalItems.length})`,
                      `Nationale Checklisten (${nationalItems.length})`,
                      `National Checklëschten (${nationalItems.length})`,
                      `Guías nacionales (${nationalItems.length})`,
                      `الأدلة الوطنية (${nationalItems.length})`,
                    )}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {nationalItems.map((item) => (
                      <GuideCard key={item.slug} item={item} lang={lang} />
                    ))}
                  </div>
                </div>
              ) : null}

              {stateItems.length > 0 ? (
                <div>
                  <h3 className="text-lg font-semibold text-calm-blue-800 mb-3">
                    {gl(
                      lang,
                      `State Checklists (${stateItems.length})`,
                      `Guides par État (${stateItems.length})`,
                      `Checklisten nach Bundesstaat (${stateItems.length})`,
                      `Checklëschten no Bundesstaat (${stateItems.length})`,
                      `Guías por estado (${stateItems.length})`,
                      `أدلة الولايات (${stateItems.length})`,
                    )}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {stateItems.map((item) => (
                      <GuideCard key={item.slug} item={item} lang={lang} />
                    ))}
                  </div>
                </div>
              ) : null}

              {crossBorderItems.length > 0 ? (
                <div>
                  <h3 className="text-lg font-semibold text-calm-blue-800 mb-3">
                    {gl(
                      lang,
                      `Cross-Border Guides (${crossBorderItems.length})`,
                      `Guides internationaux (${crossBorderItems.length})`,
                      `Grenzüberschreitende Leitfäden (${crossBorderItems.length})`,
                      `Grenzüberschreidend Guiden (${crossBorderItems.length})`,
                      `Guías internacionales (${crossBorderItems.length})`,
                      `الأدلة العابرة للحدود (${crossBorderItems.length})`,
                    )}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {crossBorderItems.map((item) => (
                      <GuideCard key={item.slug} item={item} lang={lang} />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </section>
      ) : (
        /* CASE 3: Default View — Clean Collapsible Regional Accordions (<details>) */
        <section
          aria-labelledby="regional-directory-heading"
          className="space-y-4"
        >
          <div className="mb-4">
            <h2
              id="regional-directory-heading"
              className="text-2xl font-semibold text-calm-blue-800 mb-1"
              style={headlineStyle}
            >
              {gl(
                lang,
                "Browse All 196 Countries & Cross-Border Guides by Region",
                "Parcourir les 196 pays et guides internationaux par région",
                "Alle 196 Länder & grenzüberschreitenden Leitfäden nach Region",
                "All 196 Länner & grenzüberschreidend Guiden no Regioun",
                "Explorar los 196 países y guías internacionales por región",
                "تصفح جميع الدول الـ 196 والأدلة العابرة للحدود حسب المنطقة",
              )}
            </h2>
            <p className="text-sm text-calm-blue-600 leading-relaxed">
              {gl(
                lang,
                "Select a country above for instant access, or expand a region below to browse national checklists and two-country cross-border guides.",
                "Sélectionnez un pays ci-dessus pour un accès immédiat, ou ouvrez une région ci-dessous pour parcourir les guides nationaux et internationaux.",
                "Wählen Sie oben ein Land für den Direktzugriff oder klappen Sie unten eine Region auf, um nationale Checklisten und grenzüberschreitende Leitfäden zu durchsuchen.",
                "Wielt uewen e Land fir den direkten Zougrëff oder klappt ënnen eng Regioun op.",
                "Seleccione un país arriba para acceder al instante, o despliegue una región abajo para ver las guías nacionales e internacionales.",
                "اختر دولة أعلاه للوصول الفوري، أو افتح إحدى المناطق أدناه لتصفح الأدلة الوطنية والعابرة للحدود.",
              )}
            </p>
          </div>

          {macroRegionOrder.map((region, idx) => {
            const regionSingle = nationalItems.filter(
              (i) => i.macroRegion === region,
            );
            const regionState = stateItems.filter(
              (i) => i.macroRegion === region,
            );
            const regionCorridors = crossBorderItems.filter(
              (i) => i.macroRegion === region,
            );
            const regionCountryCount = new Set(
              regionSingle.map((i) => i.countryOfDeathCode),
            ).size;
            const totalRegionGuides =
              regionSingle.length + regionState.length + regionCorridors.length;

            return (
              <details
                key={region}
                open={idx === 0}
                className="glass-panel group overflow-hidden"
              >
                <summary className="cursor-pointer list-none px-6 py-5 flex flex-wrap items-center justify-between gap-3 hover:bg-calm-blue-50/40 transition-colors">
                  <div>
                    <h3
                      className="text-xl font-semibold text-calm-blue-800 inline"
                      style={headlineStyle}
                    >
                      {macroRegionLabel(region, lang)}
                    </h3>
                    <p className="text-xs sm:text-sm text-calm-blue-600 mt-0.5">
                      {gl(
                        lang,
                        `${regionCountryCount} countries (${regionSingle.length} national checklists + ${regionCorridors.length} cross-border guides)`,
                        `${regionCountryCount} pays (${regionSingle.length} guides nationaux + ${regionCorridors.length} guides internationaux)`,
                        `${regionCountryCount} Länder (${regionSingle.length} nationale Checklisten + ${regionCorridors.length} grenzüberschreitende Leitfäden)`,
                        `${regionCountryCount} Länner (${regionSingle.length} national Checklëschten + ${regionCorridors.length} grenzüberschreidend Guiden)`,
                        `${regionCountryCount} países (${regionSingle.length} guías nacionales + ${regionCorridors.length} guías internacionales)`,
                        `${regionCountryCount} دولة (${regionSingle.length} دليل وطني + ${regionCorridors.length} دليل عابر للحدود)`,
                      )}
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-calm-blue-50 text-calm-blue-700 border border-calm-blue-200">
                    {totalRegionGuides}{" "}
                    {gl(lang, "guides", "guides", "Leitfäden", "Guiden", "guías", "دليل")}
                  </span>
                </summary>

                <div className="px-6 pb-6 pt-2 border-t border-calm-blue-100 space-y-8">
                  <div>
                    <h4 className="text-base font-semibold text-calm-blue-800 mb-3">
                      {gl(
                        lang,
                        `National Checklists (${regionSingle.length})`,
                        `Guides nationaux (${regionSingle.length})`,
                        `Nationale Checklisten (${regionSingle.length})`,
                        `National Checklëschten (${regionSingle.length})`,
                        `Guías nacionales (${regionSingle.length})`,
                        `الأدلة الوطنية (${regionSingle.length})`,
                      )}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {regionSingle.map((item) => (
                        <GuideCard key={item.slug} item={item} lang={lang} />
                      ))}
                    </div>
                  </div>

                  {regionState.length > 0 ? (
                    <div>
                      <h4 className="text-base font-semibold text-calm-blue-800 mb-3">
                        {gl(
                          lang,
                          `U.S. State Checklists (${regionState.length})`,
                          `Guides par État américain (${regionState.length})`,
                          `US-Bundesstaaten (${regionState.length})`,
                          `US-Bundesstaaten (${regionState.length})`,
                          `Guías por estado de EE. UU. (${regionState.length})`,
                          `أدلة الولايات الأمريكية (${regionState.length})`,
                        )}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {regionState.map((item) => (
                          <GuideCard key={item.slug} item={item} lang={lang} />
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {regionCorridors.length > 0 ? (
                    <div>
                      <h4 className="text-base font-semibold text-calm-blue-800 mb-3">
                        {gl(
                          lang,
                          `Cross-Border Guides (${regionCorridors.length})`,
                          `Guides internationaux (${regionCorridors.length})`,
                          `Grenzüberschreitende Leitfäden (${regionCorridors.length})`,
                          `Grenzüberschreidend Guiden (${regionCorridors.length})`,
                          `Guías internacionales (${regionCorridors.length})`,
                          `الأدلة العابرة للحدود (${regionCorridors.length})`,
                        )}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {regionCorridors.map((item) => (
                          <GuideCard key={item.slug} item={item} lang={lang} />
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </details>
            );
          })}
        </section>
      )}
    </div>
  );
}
