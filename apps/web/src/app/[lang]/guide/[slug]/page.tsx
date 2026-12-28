import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import FooterSection from "../../sections/FooterSection";
import { headlineStyle } from "../../data";
import { parseAskLocale, siteLangForAskLocale } from "@/lib/ask-entry";
import {
  GUIDE_LOCALE_LABELS,
  type GuideLocale,
  getGuideUiCopy,
} from "@/content/corridor-guide-ui";
import {
  corridorGuidePageHreflangAlternates,
  corridorGuidePath,
  formatGuideSeoDescription,
  formatGuideSeoTitle,
  getCorridorGuideBySlug,
  getCrossBorderSpokesForCountry,
  getGuidePublishedDate,
  getGuideSourcesVerifiedDate,
  getParentCountryHubForSubdivision,
  getParentSingleCountryHubsForCorridor,
  getReverseCorridorGuide,
  getSubdivisionSpokesForHub,
  isSubdivisionGuide,
  publishedCorridorGuideStaticParams,
  shortGuideCardTitle,
} from "@/content/corridor-guides";
import { getUsStateReferences } from "@/content/us-states-reference";
import GuideOutboundTracker from "@/components/GuideOutboundTracker";
import CareCtaLink from "@/components/CareCtaLink";
import GuideCareCard from "@/components/GuideCareCard";
import {
  CARE_PRICING,
  careCurrencyForGuide,
  careHrefForGuide,
  isCarePilotGuide,
} from "@/lib/care";
import { isPatronCalloutEligibleGuide } from "@/content/associate-members";
import { adsLanguageCode, guidanceHubLang, l } from "@/lib/i18n";
import PatronCtaLink from "@/components/PatronCtaLink";
import GuideCtaClient from "./GuideCtaClient";
import GuideShareLinkBox from "./GuideShareLinkBox";
import UsStateLookup from "./UsStateLookup";

const BASE_URL = "https://clarvia.org";

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const dynamicParams = false;

export function generateStaticParams() {
  return publishedCorridorGuideStaticParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const guide = getCorridorGuideBySlug(slug, lang);
  if (!guide) return {};

  const canonical = `${BASE_URL}${corridorGuidePath(guide.slug, lang)}`;
  const languages = corridorGuidePageHreflangAlternates(guide);
  const title = formatGuideSeoTitle(guide, lang);
  const description = formatGuideSeoDescription(guide, lang);

  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: {
      canonical,
      languages,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Clarvia",
      locale: lang === "lu" ? "lb" : lang,
      type: "article",
      images: [{ url: `${BASE_URL}/og-image.png`, width: 1200, height: 630 }],
    },
  };
}

export default async function CorridorGuidePage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const guide = getCorridorGuideBySlug(slug, lang);
  if (!guide) notFound();

  const siteLang = siteLangForAskLocale(parseAskLocale(lang) ?? "en");
  const hubLang = guidanceHubLang(lang);
  const ui = getGuideUiCopy(lang);
  const bcp47Lang = lang === "lu" ? "lb" : lang;
  const seoDescription = formatGuideSeoDescription(guide, lang);

  const relatedGuides = guide.relatedSlugs
    .map((relSlug) => {
      const sameLang = getCorridorGuideBySlug(relSlug, lang);
      if (sameLang) return { guide: sameLang, targetLang: lang };
      const enFallback = getCorridorGuideBySlug(relSlug, "en");
      return enFallback ? { guide: enFallback, targetLang: "en" } : null;
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const canonicalUrl = `${BASE_URL}${corridorGuidePath(guide.slug, lang)}`;
  const publishedDate = getGuidePublishedDate(guide);
  const sourcesVerifiedDate = getGuideSourcesVerifiedDate(guide);
  const showCareOffer = isCarePilotGuide(guide, lang);
  const careCurrency = showCareOffer ? careCurrencyForGuide(guide) : "eur";
  const carePrice = CARE_PRICING[careCurrency];
  const careHref = showCareOffer ? careHrefForGuide(guide) : "/en/care";
  const showPatronCallout = isPatronCalloutEligibleGuide(guide, lang);
  const isCrossBorder =
    guide.countryOfDeathCode !== guide.citizenshipCountryCode;
  const isSubdivision = isSubdivisionGuide(guide);
  const isUsHub =
    guide.slug === "us-bereavement-checklist" ||
    guide.slug === "terminal-illness-admin-us";
  const parentNationalHub = isSubdivision
    ? getParentCountryHubForSubdivision(guide, lang)
    : null;
  const usStates = isUsHub ? getUsStateReferences() : [];
  const usStateSpokes =
    guide.slug === "us-bereavement-checklist"
      ? getSubdivisionSpokesForHub(guide.slug, lang)
      : [];

  const breadcrumbItems =
    isSubdivision && parentNationalHub
      ? [
          {
            "@type": "ListItem",
            position: 1,
            name: ui.breadcrumbGuidance,
            item: `${BASE_URL}/${hubLang}/guidance`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: guide.countryOfDeath,
            item: `${BASE_URL}${corridorGuidePath(parentNationalHub.guide.slug, parentNationalHub.targetLang)}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: guide.subdivisionName ?? guide.title,
            item: canonicalUrl,
          },
        ]
      : [
          {
            "@type": "ListItem",
            position: 1,
            name: ui.breadcrumbGuidance,
            item: `${BASE_URL}/${hubLang}/guidance`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: guide.title,
            item: canonicalUrl,
          },
        ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbItems,
      },
      {
        "@type": "Article",
        "@id": `${canonicalUrl}#article`,
        headline: guide.title,
        description: seoDescription,
        url: canonicalUrl,
        image: `${BASE_URL}/og-image.png`,
        inLanguage: bcp47Lang,
        datePublished: publishedDate,
        dateModified: guide.lastReviewed,
        author: {
          "@id": "https://clarvia.org/#organization",
        },
        publisher: {
          "@id": "https://clarvia.org/#organization",
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonicalUrl,
        },
        citation: guide.sources.map((s) => ({
          "@type": "CreativeWork",
          name: s.title,
          publisher: {
            "@type": "Organization",
            name: s.publisher,
          },
          url: s.url,
        })),
      },
      {
        "@type": "HowTo",
        name: guide.title,
        description: seoDescription,
        inLanguage: bcp47Lang,
        dateModified: guide.lastReviewed,
        publisher: {
          "@id": "https://clarvia.org/#organization",
        },
        step: guide.steps.map((s) => ({
          "@type": "HowToStep",
          position: s.stepNumber,
          name: `${ui.stepPrefix} ${s.stepNumber}: ${s.title}`,
          text: stripHtmlTags(s.html),
          url: `${canonicalUrl}#step-${s.stepNumber}`,
        })),
      },
    ],
  };

  const crossBorderSpokes =
    !isCrossBorder && !isSubdivision
      ? getCrossBorderSpokesForCountry(
          guide.countryOfDeathCode,
          guide.category,
          lang,
        )
      : [];
  const parentCountryHubs = isCrossBorder
    ? getParentSingleCountryHubsForCorridor(guide, lang)
    : [];
  const reverseCorridor = isCrossBorder
    ? getReverseCorridorGuide(guide, lang)
    : null;
  const isGeorgiaCountryGuide =
    lang === "en" &&
    guide.countryOfDeathCode === "GE" &&
    guide.citizenshipCountryCode === "GE";

  const alternateLocales = guide.locales.filter((code) => code !== lang);

  return (
    <>
      <Header
        lang={siteLang}
        displayLang={hubLang}
        askLocale={lang}
        guideLocales={guide.locales}
      />
      <main
        id="main-content"
        lang={lang === "lu" ? "lb" : lang}
        dir={lang === "ar" ? "rtl" : undefined}
        className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 relative z-10"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <nav className="text-sm text-calm-blue-500 mb-5" aria-label="Breadcrumb">
          <Link
            href={`/${hubLang}/guidance`}
            className="underline hover:text-calm-blue-800"
          >
            {ui.breadcrumbGuidance}
          </Link>
          <span aria-hidden="true"> / </span>
          {isSubdivision && parentNationalHub ? (
            <>
              <Link
                href={corridorGuidePath(
                  parentNationalHub.guide.slug,
                  parentNationalHub.targetLang,
                )}
                className="underline hover:text-calm-blue-800"
              >
                {guide.countryOfDeath}
              </Link>
              <span aria-hidden="true"> / </span>
              <span className="text-calm-blue-700 font-medium">
                {guide.subdivisionName}
              </span>
            </>
          ) : (
            <>
              <span>{guide.region}</span>
              <span aria-hidden="true"> / </span>
              <span className="text-calm-blue-700 font-medium">
                {isCrossBorder
                  ? `${guide.countryOfDeath} & ${guide.citizenshipCountry}`
                  : guide.countryOfDeath}
              </span>
            </>
          )}
        </nav>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="inline-flex items-center rounded-full bg-white/80 border border-calm-blue-200 px-3 py-1 text-xs font-semibold text-calm-blue-800">
            {isCrossBorder
              ? ui.crossBorderBadge(
                  guide.countryOfDeath,
                  guide.countryOfDeathCode,
                  guide.citizenshipCountry,
                  guide.citizenshipCountryCode,
                )
              : isSubdivision && guide.subdivisionName && guide.subdivisionCode
                ? ui.jurisdictionBadge(
                    `${guide.subdivisionName}, ${guide.countryOfDeath}`,
                    guide.subdivisionCode,
                  )
                : ui.jurisdictionBadge(
                    guide.countryOfDeath,
                    guide.countryOfDeathCode,
                  )}
          </span>
          <time
            dateTime={sourcesVerifiedDate}
            className="inline-flex items-center rounded-full bg-white/80 border border-calm-blue-200 px-3 py-1 text-xs font-medium text-calm-blue-600"
          >
            {ui.sourcesVerifiedBadge(guide.sources.length, sourcesVerifiedDate)}
          </time>

          {alternateLocales.map((altCode) => {
            const altLabel =
              GUIDE_LOCALE_LABELS[altCode as GuideLocale] ?? altCode.toUpperCase();
            const currentLabel =
              GUIDE_LOCALE_LABELS[lang as GuideLocale] ?? lang.toUpperCase();
            const altUi = getGuideUiCopy(altCode);
            return (
              <Link
                key={altCode}
                href={corridorGuidePath(guide.slug, altCode)}
                className="inline-flex items-center gap-1.5 rounded-full bg-calm-blue-50 hover:bg-calm-blue-100 border border-calm-blue-200 px-3 py-1 text-xs font-semibold text-calm-blue-800 transition-colors"
              >
                <span>
                  {ui.languageSwitchLabel} {currentLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="underline">{altUi.readInOtherLang(altLabel)}</span>
              </Link>
            );
          })}
        </div>

        <h1
          className="text-3xl sm:text-4xl font-semibold tracking-tight mb-5"
          style={headlineStyle}
        >
          {guide.title}
        </h1>

        {/* Top Quick-Action CTA Box */}
        <div className="mb-8 rounded-xl border border-calm-blue-200 bg-white/75 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-calm-blue-800">
                {ui.topCtaTitle}
              </p>
              <p className="text-xs text-calm-blue-600 mt-0.5">
                {ui.topCtaSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="#ask-bridge"
                className="btn-primary text-sm px-4 py-2.5 min-h-11 inline-flex items-center whitespace-nowrap"
              >
                {ui.topCtaButton}
              </a>
            </div>
          </div>
          {showCareOffer ? (
            <p className="text-xs text-calm-blue-700 pt-2.5 border-t border-calm-blue-100">
              Prefer personal help with the paperwork research and
              administrative drafts?{" "}
              <CareCtaLink
                href={careHref}
                sourceSurface="guide_top_pointer"
                guideSlug={guide.slug}
                currency={careCurrency}
                className="font-semibold text-calm-blue-800 underline hover:text-calm-blue-900"
              >
                See Clarvia Care (free evaluation or {carePrice.formattedMonthly}) →
              </CareCtaLink>
            </p>
          ) : null}
        </div>

        {isGeorgiaCountryGuide ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50/75 p-4 text-sm text-amber-950 leading-relaxed">
            <p>
              This guide covers <strong>Georgia (the country in the Caucasus)</strong>. Looking for the U.S. State of Georgia?{" "}
              <Link
                href={
                  guide.category === "terminal-illness-admin"
                    ? "/en/guide/terminal-illness-admin-us#us-state-lookup"
                    : "/en/guide/us-bereavement-checklist#us-state-lookup"
                }
                className="font-semibold underline hover:text-amber-800"
              >
                View Georgia (GA) in our United States checklist →
              </Link>
            </p>
          </div>
        ) : null}

        {isCrossBorder && reverseCorridor ? (
          <div className="mb-6 rounded-xl border border-calm-blue-200 bg-calm-blue-50/65 px-4 py-3 text-sm text-calm-blue-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              {guide.category === "cross-border-terminal-illness"
                ? ui.reverseCorridorTerminalPrompt(
                    guide.citizenshipCountry,
                    guide.countryOfDeath,
                  )
                : ui.reverseCorridorPrompt(
                    guide.citizenshipCountry,
                    guide.countryOfDeath,
                  )}
            </span>
            <Link
              href={corridorGuidePath(
                reverseCorridor.guide.slug,
                reverseCorridor.targetLang,
              )}
              className="font-semibold underline text-calm-blue-800 hover:text-calm-blue-900 whitespace-nowrap shrink-0"
            >
              {ui.reverseCorridorLinkLabel(
                guide.citizenshipCountry,
                guide.countryOfDeath,
              )}
            </Link>
          </div>
        ) : null}

        {isSubdivision && parentNationalHub ? (
          <div className="mb-6 rounded-xl border border-calm-blue-200 bg-calm-blue-50/75 p-4 text-sm text-calm-blue-800 leading-relaxed">
            <p className="font-semibold mb-1">
              Federal U.S. Baseline &amp; National Benefits
            </p>
            <p className="text-calm-blue-700">
              Social Security, Veterans Affairs burial benefits, IRS Form 1040/1041 filings, and the FTC Funeral Rule apply uniformly nationwide. See the{" "}
              <Link
                href={corridorGuidePath(
                  parentNationalHub.guide.slug,
                  parentNationalHub.targetLang,
                )}
                className="font-semibold underline text-calm-blue-800 hover:text-calm-blue-900"
              >
                United States Federal Bereavement Hub
              </Link>{" "}
              for national steps and our 50-state comparison table.
            </p>
          </div>
        ) : null}

        {guide.introHtml ? (
          <div
            data-guide-intro="true"
            className="text-base text-calm-blue-700 leading-relaxed mb-8 space-y-3"
            dangerouslySetInnerHTML={{ __html: guide.introHtml }}
          />
        ) : null}

        {/* 5-Step Official Summary Checklist */}
        <section aria-labelledby="five-step-heading" className="mb-10">
          <div className="flex items-baseline justify-between mb-4 border-b border-calm-blue-200 pb-3">
            <h2
              id="five-step-heading"
              className="text-xl sm:text-2xl font-semibold text-calm-blue-800"
              style={headlineStyle}
            >
              {ui.fiveStepHeading}
            </h2>
            <span className="text-xs font-medium text-calm-blue-500">
              {ui.fiveStepSublabel}
            </span>
          </div>

          {/* Compact Jump-Link TOC for Google SERP Inline Sitelinks & Quick Navigation */}
          <nav
            aria-label={ui.fiveStepHeading}
            className="mb-5 flex flex-wrap gap-2"
          >
            {guide.steps.map((step) => (
              <a
                key={`jump-${step.stepNumber}`}
                href={`#step-${step.stepNumber}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-calm-blue-200 bg-white/80 hover:bg-calm-blue-50 px-2.5 py-1.5 text-xs font-medium text-calm-blue-800 transition-colors"
              >
                <span className="font-semibold text-calm-blue-600">
                  {step.stepNumber}.
                </span>
                <span>{step.title}</span>
              </a>
            ))}
            {guide.contacts.length > 0 ? (
              <a
                href="#official-contacts-heading"
                className="inline-flex items-center rounded-lg border border-calm-blue-200 bg-calm-blue-50/70 hover:bg-calm-blue-100/70 px-2.5 py-1.5 text-xs font-semibold text-calm-blue-800 transition-colors"
              >
                {ui.contactsHeading}
              </a>
            ) : null}
            <a
              href="#official-sources-heading"
              className="inline-flex items-center rounded-lg border border-calm-blue-200 bg-calm-blue-50/70 hover:bg-calm-blue-100/70 px-2.5 py-1.5 text-xs font-semibold text-calm-blue-800 transition-colors"
            >
              {ui.sourcesHeading} ({guide.sources.length})
            </a>
            {isUsHub ? (
              <a
                href="#us-state-lookup"
                className="inline-flex items-center rounded-lg border border-calm-blue-200 bg-calm-blue-50/70 hover:bg-calm-blue-100/70 px-2.5 py-1.5 text-xs font-semibold text-calm-blue-800 transition-colors"
              >
                U.S. State Lookup (50 States + DC)
              </a>
            ) : null}
          </nav>

          <ol className="space-y-6">
            {guide.steps.map((step) => (
              <li
                key={step.stepNumber}
                id={`step-${step.stepNumber}`}
                className="glass-panel p-5 sm:p-6 scroll-mt-24"
              >
                <div className="flex items-start gap-3.5 mb-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-calm-blue-800 text-white text-sm font-semibold">
                    {step.stepNumber}
                  </span>
                  <h3
                    className="text-lg sm:text-xl font-semibold text-calm-blue-800 pt-0.5"
                    style={headlineStyle}
                  >
                    {step.title}
                  </h3>
                </div>
                <div
                  className="text-base text-calm-blue-700 leading-relaxed space-y-3 pl-0 sm:pl-11"
                  dangerouslySetInnerHTML={{ __html: step.html }}
                />
              </li>
            ))}
          </ol>
        </section>

        {isUsHub ? (
          <UsStateLookup
            mode={
              guide.slug === "terminal-illness-admin-us"
                ? "terminal"
                : "bereavement"
            }
            states={usStates}
            stateGuides={usStateSpokes.map(({ guide: spoke }) => ({
              slug: spoke.slug,
              subdivisionName: spoke.subdivisionName ?? spoke.countryOfDeath,
              subdivisionCode: spoke.subdivisionCode ?? spoke.countryOfDeathCode,
              title: spoke.title,
              cardSummary: spoke.cardSummary,
            }))}
          />
        ) : null}

        {showCareOffer ? <GuideCareCard guide={guide} /> : null}

        {/* Structural SEO Hub Section: 'If the Deceased or an Heir Lives Abroad' */}
        {!isCrossBorder && !isSubdivision ? (
          <section
            id="if-deceased-or-heir-lives-abroad"
            aria-labelledby="abroad-hub-heading"
            className="mb-10 rounded-2xl border border-calm-blue-200 bg-white/85 p-5 sm:p-6 shadow-sm"
          >
            <h2
              id="abroad-hub-heading"
              className="text-xl sm:text-2xl font-semibold text-calm-blue-800 mb-3"
              style={headlineStyle}
            >
              {ui.abroadHubHeading}
            </h2>
            <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed mb-4">
              {ui.abroadHubIntro(guide.countryOfDeath)}
            </p>
            <ul className="space-y-2.5 text-sm text-calm-blue-700 mb-5 list-disc pl-5">
              {ui.abroadHubTriggers(guide.countryOfDeath).map((trigger, idx) => (
                <li key={idx} className="leading-relaxed">
                  {trigger}
                </li>
              ))}
            </ul>

            {crossBorderSpokes.length > 0 ? (
              <div className="mb-5">
                <h3 className="text-sm font-semibold text-calm-blue-800 mb-2.5">
                  {ui.abroadHubCorridorsLabel(guide.countryOfDeath)}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {crossBorderSpokes.map(({ guide: spoke, targetLang }) => (
                    <Link
                      key={`${targetLang}-${spoke.slug}`}
                      href={corridorGuidePath(spoke.slug, targetLang)}
                      className="rounded-xl border border-calm-blue-200 bg-calm-blue-50/60 hover:bg-calm-blue-100/70 px-3.5 py-2.5 transition-colors block"
                    >
                      <span className="text-xs font-semibold text-calm-blue-500 block">
                        {spoke.countryOfDeathCode} → {spoke.citizenshipCountryCode}
                      </span>
                      <span className="text-sm font-semibold text-calm-blue-800 leading-snug block">
                        {shortGuideCardTitle(spoke)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="pt-3 border-t border-calm-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-medium text-calm-blue-600">
                {ui.abroadHubCtaPrompt(guide.countryOfDeath)}
              </span>
              <a
                href="#ask-bridge"
                className="text-xs font-semibold text-calm-blue-800 underline hover:text-calm-blue-900"
              >
                {ui.abroadHubCtaButton}
              </a>
            </div>
          </section>
        ) : isSubdivision && parentNationalHub ? (
          <section
            id="if-deceased-or-heir-lives-abroad"
            aria-labelledby="abroad-hub-heading"
            className="mb-10 rounded-2xl border border-calm-blue-200 bg-white/85 p-5 shadow-sm"
          >
            <h2
              id="abroad-hub-heading"
              className="text-lg sm:text-xl font-semibold text-calm-blue-800 mb-2"
              style={headlineStyle}
            >
              {ui.abroadHubHeading}
            </h2>
            <p className="text-sm text-calm-blue-700 leading-relaxed mb-3">
              When the deceased held foreign citizenship, died outside the United States, or left heirs or assets abroad, consular death reporting, Hague Apostilles, and bilateral estate rules apply alongside {guide.subdivisionName} law.
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-semibold">
              <Link
                href={`${corridorGuidePath(parentNationalHub.guide.slug, parentNationalHub.targetLang)}#if-deceased-or-heir-lives-abroad`}
                className="text-calm-blue-800 underline hover:text-calm-blue-900"
              >
                Browse U.S. cross-border bereavement checklists →
              </Link>
              <a
                href="#ask-bridge"
                className="text-calm-blue-800 underline hover:text-calm-blue-900"
              >
                {ui.abroadHubCtaButton}
              </a>
            </div>
          </section>
        ) : null}

        {/* Mid-Page Institutional & Family Referral Banner */}
        {!showCareOffer ? (
          <div className="my-8 rounded-xl border border-calm-blue-200 bg-calm-blue-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-calm-blue-800">
                {ui.midCtaTitle}
              </p>
              <p className="text-xs text-calm-blue-600 mt-1">
                {ui.midCtaSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <a
                href="#ask-bridge"
                className="btn-primary text-sm px-4 py-2 min-h-11 inline-flex items-center"
              >
                {ui.midCtaPrimary}
              </a>
            </div>
          </div>
        ) : null}

        {/* Verified Official Authorities & Contacts */}
        {guide.contacts.length > 0 ? (
          <section aria-labelledby="official-contacts-heading" className="mb-10">
            <h2
              id="official-contacts-heading"
              className="text-xl font-semibold text-calm-blue-800 mb-4"
              style={headlineStyle}
            >
              {ui.contactsHeading}
            </h2>
            <div className="grid grid-cols-1 gap-3.5">
              {guide.contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="rounded-xl border border-calm-blue-100 bg-white/75 p-4 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="flex items-baseline gap-1.5">
                      <a
                        href={contact.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-calm-blue-800 underline hover:text-calm-blue-900"
                      >
                        {contact.name}
                      </a>
                      <span className="text-xs font-medium text-calm-blue-500">
                        [{contact.source_id}]
                      </span>
                    </div>
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-calm-blue-50 text-calm-blue-600 border border-calm-blue-100">
                      {contact.country_code} · {contact.kind.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-calm-blue-600 leading-relaxed">{contact.note}</p>
                  {contact.phone || contact.email ? (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-calm-blue-700 mt-2">
                      {contact.phone ? (
                        <span>
                          {ui.phoneLabel}: {contact.phone}
                        </span>
                      ) : null}
                      {contact.email ? (
                        <span>
                          {ui.emailLabel}: {contact.email}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Verified Official Sources */}
        <section aria-labelledby="official-sources-heading" className="mb-10">
          <h2
            id="official-sources-heading"
            className="text-xl font-semibold text-calm-blue-800 mb-3"
            style={headlineStyle}
          >
            {ui.sourcesHeading}
          </h2>
          <ol className="list-none space-y-2 text-sm text-calm-blue-700">
            {guide.sources.map((source) => (
              <li key={source.id} className="flex items-start gap-2">
                <span className="font-semibold text-calm-blue-500 shrink-0">
                  [{source.id}]
                </span>
                <div>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
                  >
                    {source.title}
                  </a>
                  <span className="text-calm-blue-600"> — {source.publisher}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {showPatronCallout ? (
          <div className="mb-8 rounded-xl border border-calm-blue-200/80 bg-white/75 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-calm-blue-700 leading-relaxed">
              {l(
                siteLang,
                "Using Clarvia for clients or international employees? Keep these 196-country guides free and ad-free as a Founding Patron (€40/mo or €480/yr).",
                "Vous utilisez Clarvia pour vos clients ou équipes internationales ? Gardez ces guides gratuits et sans publicité comme mécène fondateur (40 €/mois ou 480 €/an).",
                "Nutzen Sie Clarvia für Mandanten oder internationale Teams? Halten Sie diese Leitfäden in 196 Ländern als Gründungsförderer kostenlos (40 €/Mo. oder 480 €/Jahr).",
                "Benotzt Dir Clarvia fir Clienten oder international Ekippen? Haalt dës Guiden an 196 Länner als Grënnungsmäzen gratis (40 €/Mount oder 480 €/Joer).",
              )}
            </p>
            <PatronCtaLink
              href={`/${siteLang}/membership?type=org&billing=annual`}
              sourceSurface="guide_sources_callout"
              targetType="organization"
              guideSlug={guide.slug}
              language={adsLanguageCode(siteLang)}
              className="btn-secondary text-xs sm:text-sm px-4 py-2 min-h-11 inline-flex items-center justify-center shrink-0 whitespace-nowrap"
            >
              {l(
                siteLang,
                "Become a Founding Patron →",
                "Devenir mécène fondateur →",
                "Gründungsförderer werden →",
                "Grënnungsmäzen ginn →",
              )}
            </PatronCtaLink>
          </div>
        ) : null}

        {/* Prominent Pre-Filled Ask Clarvia Web-Form Funnel */}
        <GuideCtaClient
          slug={guide.slug}
          lang={lang}
          prefillQuestion={guide.prefillQuestion}
          closingQuestion={guide.closingQuestion}
          caseDependentItems={guide.caseDependentItems}
        />

        {/* Localized Trust & Provenance Block */}
        <div className="mt-10 p-5 rounded-xl bg-white/50 border border-calm-blue-100">
          <h2 className="text-base font-semibold text-calm-blue-800 mb-2" style={headlineStyle}>
            {ui.trustHeading}
          </h2>
          <p className="text-sm text-calm-blue-600 leading-relaxed">
            {ui.trustBody(guide.lastReviewed)}
          </p>
          {isCrossBorder && lang === "en" ? (
            <p className="text-xs text-calm-blue-600 leading-relaxed mt-3 pt-3 border-t border-calm-blue-100">
              Comparative treaty data:{" "}
              <Link
                href="/en/resources/cross-border-estate-apostille-reference"
                className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
              >
                Cross-Border Estate, Probate &amp; Apostille Reference
              </Link>
              {" · "}
              <Link
                href="/en/research/cross-border-bereavement-integration-index"
                className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
              >
                200-Corridor Integration Index (2026)
              </Link>
            </p>
          ) : null}
          {!isCrossBorder && !isSubdivision && lang === "en" ? (
            <p className="text-xs text-calm-blue-600 leading-relaxed mt-3 pt-3 border-t border-calm-blue-100">
              Comparative global data:{" "}
              <Link
                href="/en/resources/global-employer-bereavement-caregiver-leave"
                className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
              >
                196-Country Employer Bereavement &amp; Caregiver Leave Reference
              </Link>
              {" · "}
              {guide.category === "domestic-bereavement" ? (
                <Link
                  href="/en/research/global-post-death-civil-registration-atlas"
                  className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
                >
                  196-Country Death Registration Atlas (2026)
                </Link>
              ) : (
                <Link
                  href="/en/research/global-advance-directives-incapacity-mandates-atlas"
                  className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
                >
                  196-Country Advance Directives &amp; Incapacity Atlas (2026)
                </Link>
              )}
            </p>
          ) : null}
        </div>

        <GuideShareLinkBox
          slug={guide.slug}
          lang={lang}
          siteLang={siteLang}
          canonicalUrl={canonicalUrl}
          anchorTitle={shortGuideCardTitle(guide)}
        />

        {/* Parent Single-Country Hub Links (on Cross-Border Spoke Pages) */}
        {isCrossBorder && parentCountryHubs.length > 0 ? (
          <section aria-labelledby="parent-hubs-heading" className="mt-10">
            <h2
              id="parent-hubs-heading"
              className="text-lg font-semibold text-calm-blue-800 mb-3"
              style={headlineStyle}
            >
              {ui.parentHubsHeading}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {parentCountryHubs.map(({ guide: hub, targetLang }) => (
                <Link
                  key={`hub-${targetLang}-${hub.slug}`}
                  href={corridorGuidePath(hub.slug, targetLang)}
                  className="glass-panel p-4 hover:shadow-md transition-shadow block"
                >
                  <p className="text-xs font-semibold text-calm-blue-500 mb-1">
                    {hub.countryOfDeath} ({hub.countryOfDeathCode})
                  </p>
                  <p className="text-sm font-semibold text-calm-blue-800 leading-snug">
                    {shortGuideCardTitle(hub)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Hub-and-Spoke Related Corridor & Situation Guides */}
        {relatedGuides.length > 0 ? (
          <section aria-labelledby="related-guides-heading" className="mt-10">
            <h2
              id="related-guides-heading"
              className="text-lg font-semibold text-calm-blue-800 mb-3"
              style={headlineStyle}
            >
              {ui.relatedHeading}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {relatedGuides.map(({ guide: rel, targetLang }) => (
                <Link
                  key={`${targetLang}-${rel.slug}`}
                  href={corridorGuidePath(rel.slug, targetLang)}
                  className="glass-panel p-4 hover:shadow-md transition-shadow block"
                >
                  <p className="text-xs font-semibold text-calm-blue-500 mb-1">
                    {rel.countryOfDeathCode !== rel.citizenshipCountryCode
                      ? `${rel.countryOfDeathCode} → ${rel.citizenshipCountryCode}`
                      : rel.countryOfDeathCode}
                  </p>
                  <p className="text-sm font-semibold text-calm-blue-800 leading-snug">
                    {shortGuideCardTitle(rel)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <p className="mt-8">
          <Link
            href={`/${hubLang}/guidance`}
            className="text-sm font-medium text-calm-blue-600 underline hover:text-calm-blue-800"
          >
            {ui.backToGuidance}
          </Link>
        </p>
      </main>
      <GuideOutboundTracker slug={guide.slug} lang={lang} />
      <FooterSection lang={siteLang} displayLang={hubLang} askLocale={lang} />
    </>
  );
}
