export const CARE_PROGRAM_ID = "clarvia_care" as const;
export const CARE_ACCOUNTING_CODE = "7050" as const;
export const CARE_TERMS_VERSION = "clarvia-care-terms-v2" as const;
export const CARE_AI_CONSENT_VERSION = "clarvia-care-ai-v1" as const;
export const CARE_WITHDRAWAL_VERSION = "clarvia-care-withdrawal-v1" as const;
export const CARE_TRACKED_STORAGE_PREFIX = "clarvia-care-tracked-" as const;

export const CARE_INVOICE_FOOTER =
  "Clarvia ASBL | 46, Rue de la Lavande, L-1923 Luxembourg | R.C.S. Luxembourg F15680\n" +
  "VAT not applicable - Article 57bis of the amended Luxembourg VAT Law of 12 February 1979 " +
  "(TVA non applicable - Article 57bis de la loi modifiée du 12 février 1979)";

export function isCareEnrollmentPaused(
  env: Record<string, string | undefined> = process.env,
): boolean {
  const raw = env.CARE_ENROLLMENT_PAUSED?.trim().toLowerCase();
  return raw === "true" || raw === "1" || raw === "yes";
}

export const CARE_MIN_SITUATION_CHARS = 20;
export const CARE_MAX_SITUATION_CHARS = 10_000;

/**
 * Wave 1 English high-WTP markets where Clarvia Care is actively promoted on
 * English guidance pages. Anyone in any country whose needs Clarvia can support
 * in English may still evaluate or subscribe via /en/care.
 */
export const CARE_PILOT_COUNTRIES: ReadonlySet<string> = new Set([
  "US",
  "GB",
  "CA",
  "AU",
  "IE",
]);

export const CARE_CURRENCY_CODES = [
  "eur",
  "usd",
  "gbp",
  "cad",
  "aud",
  "chf",
] as const;

export type CareCurrencyCode = (typeof CARE_CURRENCY_CODES)[number];

export interface CareCurrencySpec {
  code: CareCurrencyCode;
  isoUpper: string;
  amountMajor: number;
  unitAmountMinor: number;
  formattedPrice: string;
  formattedMonthly: string;
  label: string;
  stripePriceEnvKey: string;
}

export const CARE_PRICING: Record<CareCurrencyCode, CareCurrencySpec> = {
  eur: {
    code: "eur",
    isoUpper: "EUR",
    amountMajor: 149,
    unitAmountMinor: 14_900,
    formattedPrice: "€149",
    formattedMonthly: "€149/month",
    label: "EUR · €149/month (Eurozone & international)",
    stripePriceEnvKey: "STRIPE_CARE_PRICE_EUR",
  },
  usd: {
    code: "usd",
    isoUpper: "USD",
    amountMajor: 159,
    unitAmountMinor: 15_900,
    formattedPrice: "$159",
    formattedMonthly: "$159/month",
    label: "USD · $159/month (United States)",
    stripePriceEnvKey: "STRIPE_CARE_PRICE_USD",
  },
  gbp: {
    code: "gbp",
    isoUpper: "GBP",
    amountMajor: 129,
    unitAmountMinor: 12_900,
    formattedPrice: "£129",
    formattedMonthly: "£129/month",
    label: "GBP · £129/month (United Kingdom)",
    stripePriceEnvKey: "STRIPE_CARE_PRICE_GBP",
  },
  cad: {
    code: "cad",
    isoUpper: "CAD",
    amountMajor: 219,
    unitAmountMinor: 21_900,
    formattedPrice: "CA$219",
    formattedMonthly: "CA$219/month",
    label: "CAD · CA$219/month (Canada)",
    stripePriceEnvKey: "STRIPE_CARE_PRICE_CAD",
  },
  aud: {
    code: "aud",
    isoUpper: "AUD",
    amountMajor: 249,
    unitAmountMinor: 24_900,
    formattedPrice: "A$249",
    formattedMonthly: "A$249/month",
    label: "AUD · A$249/month (Australia)",
    stripePriceEnvKey: "STRIPE_CARE_PRICE_AUD",
  },
  chf: {
    code: "chf",
    isoUpper: "CHF",
    amountMajor: 149,
    unitAmountMinor: 14_900,
    formattedPrice: "CHF 149",
    formattedMonthly: "CHF 149/month",
    label: "CHF · CHF 149/month (Switzerland)",
    stripePriceEnvKey: "STRIPE_CARE_PRICE_CHF",
  },
};

const COUNTRY_TO_CARE_CURRENCY: Record<string, CareCurrencyCode> = {
  US: "usd",
  GB: "gbp",
  CA: "cad",
  AU: "aud",
  CH: "chf",
  IE: "eur",
};

export const CARE_SITUATION_VALUES = [
  "after_death",
  "serious_illness",
  "both_or_unsure",
] as const;

export type CareSituationType = (typeof CARE_SITUATION_VALUES)[number];

export const CARE_SITUATION_OPTIONS: ReadonlyArray<{
  value: CareSituationType;
  label: string;
}> = [
  { value: "after_death", label: "After a death (bereavement administration)" },
  {
    value: "serious_illness",
    label: "Serious or terminal illness (preparing ahead)",
  },
  { value: "both_or_unsure", label: "Both / not sure where to start" },
];

export function isCarePilotGuide(
  guide: { countryOfDeathCode: string; citizenshipCountryCode: string },
  lang: string,
): boolean {
  if (lang !== "en") return false;
  return (
    CARE_PILOT_COUNTRIES.has(guide.countryOfDeathCode) ||
    CARE_PILOT_COUNTRIES.has(guide.citizenshipCountryCode)
  );
}

export function careCurrencyForGuide(guide: {
  countryOfDeathCode: string;
  citizenshipCountryCode: string;
}): CareCurrencyCode {
  const deathMatch = COUNTRY_TO_CARE_CURRENCY[guide.countryOfDeathCode.toUpperCase()];
  if (deathMatch) return deathMatch;
  const citizenMatch =
    COUNTRY_TO_CARE_CURRENCY[guide.citizenshipCountryCode.toUpperCase()];
  if (citizenMatch) return citizenMatch;
  return "eur";
}

export function parseCareCurrency(raw: unknown): CareCurrencyCode {
  if (typeof raw !== "string") return "eur";
  const normalized = raw.trim().toLowerCase();
  return (CARE_CURRENCY_CODES as readonly string[]).includes(normalized)
    ? (normalized as CareCurrencyCode)
    : "eur";
}

export function careHrefForGuide(guide: {
  slug: string;
  countryOfDeathCode: string;
  citizenshipCountryCode: string;
}): string {
  const currency = careCurrencyForGuide(guide);
  return `/en/care?from=${encodeURIComponent(guide.slug)}&currency=${currency}`;
}

export function formatCalendarQuarter(date: Date): string {
  const year = date.getUTCFullYear();
  const quarter = Math.floor(date.getUTCMonth() / 3) + 1;
  return `${year}-Q${quarter}`;
}

export function sanitizeCareSlugParam(raw: string | null | undefined): string {
  if (!raw) return "";
  const cleaned = raw.trim().toLowerCase();
  return /^[a-z0-9-]{2,100}$/.test(cleaned) ? cleaned : "";
}

const US_STATE_SLUGS: Record<string, string> = {
  california: "California, United States",
  florida: "Florida, United States",
  "new-york": "New York, United States",
  pennsylvania: "Pennsylvania, United States",
  texas: "Texas, United States",
};

const MULTI_WORD_SLUGS: ReadonlyArray<readonly [string, string]> = [
  ["dominican-republic", "Dominican Republic"],
  ["new-zealand", "New Zealand"],
  ["south-africa", "South Africa"],
  ["united-arab-emirates", "United Arab Emirates"],
  ["united-kingdom", "United Kingdom"],
  ["united-states", "United States"],
  ["saudi-arabia", "Saudi Arabia"],
  ["costa-rica", "Costa Rica"],
  ["hong-kong", "Hong Kong"],
  ["czech-republic", "Czech Republic"],
  ["puerto-rico", "Puerto Rico"],
  ["sri-lanka", "Sri Lanka"],
];

const SINGLE_TOKEN_LABELS: Record<string, string> = {
  us: "United States",
  uk: "United Kingdom",
  uae: "United Arab Emirates",
};

function formatSlugToken(token: string): string {
  if (SINGLE_TOKEN_LABELS[token]) return SINGLE_TOKEN_LABELS[token];
  return token.charAt(0).toUpperCase() + token.slice(1);
}

export function countryLabelFromGuideSlug(slug: string): string {
  const clean = sanitizeCareSlugParam(slug);
  if (!clean) return "";
  const trimmed = clean
    .replace(/^terminal-illness-admin-/, "")
    .replace(/-(?:bereavement|terminal-illness)-checklist$/, "");
  if (!trimmed || trimmed === clean) return "";
  if (US_STATE_SLUGS[trimmed]) return US_STATE_SLUGS[trimmed];

  let normalized = trimmed;
  const placeholders: Record<string, string> = {};
  MULTI_WORD_SLUGS.forEach(([key, label], idx) => {
    const token = `mw${idx}`;
    const re = new RegExp(`(^|-)${key}(?=-|$)`, "g");
    if (re.test(normalized)) {
      placeholders[token] = label;
      normalized = normalized.replace(re, `$1${token}`);
    }
  });

  return normalized
    .split("-")
    .filter(Boolean)
    .map((part) => placeholders[part] ?? formatSlugToken(part))
    .join(" / ");
}
