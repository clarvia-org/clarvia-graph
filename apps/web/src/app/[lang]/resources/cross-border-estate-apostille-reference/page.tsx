import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import PatronCtaLink from "@/components/PatronCtaLink";
import FooterSection from "../../sections/FooterSection";
import { headlineStyle } from "../../data";
import { pageMetadata } from "@/lib/page-meta";
import { getCrossBorderIntegrationStudy } from "@/content/research/cross-border-integration-study";
import {
  MACRO_REGION_ORDER,
  getPostDeathCivilRegistrationStudy,
} from "@/content/research/post-death-civil-registration-study";
import EstateApostilleDeskTable, {
  type EstateCorridorDeskRow,
  type EstateCountryDeskRow,
} from "./EstateApostilleDeskTable";

const CANONICAL_URL =
  "https://clarvia.org/en/resources/cross-border-estate-apostille-reference";

export const dynamicParams = false;

export function generateStaticParams(): Array<{ lang: string }> {
  return [{ lang: "en" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "en") return {};
  return pageMetadata({
    lang: "en",
    pathAfterLang: "resources/cross-border-estate-apostille-reference",
    title:
      "Cross-Border Estate, Probate & Apostille Reference | Clarvia",
    description:
      "Probate and notary gatekeepers, 1961 Hague Apostille status, EU Reg. 650/2012, and Form C exemptions across 196 countries and 200 corridors.",
    translated: false,
  });
}

export default async function CrossBorderEstateApostillePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "en") notFound();

  const study2 = getPostDeathCivilRegistrationStudy();
  const study1 = getCrossBorderIntegrationStudy();

  const countryRows: EstateCountryDeskRow[] = study2.rows.map((row) => ({
    countryCode: row.countryCode,
    countryName: row.countryName,
    macroRegion: row.macroRegion,
    guideHref: row.guideHref,
    estateGatekeeper: row.estateGatekeeper,
    estateGatekeeperLabel: row.estateGatekeeperLabel,
    apostilleStatus: row.apostilleStatus,
    apostilleStatusLabel: row.apostilleStatusLabel,
    registrationWindowLabel: row.registrationWindowLabel,
    primarySourceTitle: row.primarySourceTitle,
    primarySourceUrl: row.primarySourceUrl,
    searchText: [
      row.countryName,
      row.countryCode,
      row.macroRegion,
      row.estateGatekeeperLabel,
      row.apostilleStatusLabel,
      row.primarySourceTitle,
    ]
      .join(" ")
      .toLowerCase(),
  }));

  const corridorRows: EstateCorridorDeskRow[] = study1.rows.map((row) => ({
    id: row.id,
    corridorLabel: row.corridorLabel,
    trackLabel: row.trackLabel,
    guideHref: row.guideHref,
    countryOfDeathCode: row.countryOfDeathCode,
    citizenshipCountryCode: row.citizenshipCountryCode,
    docBridgeLabel: row.docBridge.label,
    docBridgeCode: row.docBridge.code,
    continuityBridgeLabel: row.continuityBridge.label,
    repatriationBridgeLabel: row.repatriationBridge.label,
    compositeScore: row.compositeScore,
    searchText: row.searchText,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://clarvia.org/en",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "For institutions",
            item: "https://clarvia.org/en/for-institutions",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "Cross-Border Estate, Probate & Apostille Desk Reference",
            item: CANONICAL_URL,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": CANONICAL_URL,
        name: "Cross-Border Estate, Probate & Apostille Desk Reference",
        url: CANONICAL_URL,
        inLanguage: "en",
        publisher: { "@id": "https://clarvia.org/#organization" },
      },
      {
        "@type": "Dataset",
        "@id": `${CANONICAL_URL}#dataset`,
        name: "Cross-Border Estate, Probate & Apostille Reference (196 Countries & 200 Corridors)",
        description:
          "Structured reference comparing probate and civil-law notary gatekeepers, 1961 Hague Apostille status, EU Succession Regulation 650/2012 coverage, and CIEC Form C exemptions across 196 countries and 200 cross-border corridors.",
        url: CANONICAL_URL,
        inLanguage: "en",
        license: "https://creativecommons.org/licenses/by/4.0/",
        isAccessibleForFree: true,
        creator: { "@id": "https://clarvia.org/#organization" },
        publisher: { "@id": "https://clarvia.org/#organization" },
        keywords: [
          "1961 Hague Apostille",
          "EU Succession Regulation 650/2012",
          "CIEC Form C",
          "probate gatekeeper",
          "civil-law notary",
          "cross-border estate administration",
        ],
        isBasedOn: [
          "https://clarvia.org/en/research/cross-border-bereavement-integration-index",
          "https://clarvia.org/en/research/global-post-death-civil-registration-atlas",
        ],
      },
    ],
  };

  return (
    <>
      <Header lang="en" />
      <main
        id="main-content"
        className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 relative z-10"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />

        <nav className="text-sm text-calm-blue-500 mb-5" aria-label="Breadcrumb">
          <Link href="/en" className="underline hover:text-calm-blue-800">
            Home
          </Link>
          <span aria-hidden="true"> / </span>
          <Link
            href="/en/for-institutions"
            className="underline hover:text-calm-blue-800"
          >
            For institutions
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-calm-blue-700 font-medium">
            Estate &amp; Apostille Desk Reference
          </span>
        </nav>

        <div className="max-w-3xl mb-10">
          <span className="inline-flex items-center rounded-full bg-white/80 border border-calm-blue-200 px-3 py-1 text-xs font-semibold text-calm-blue-700 mb-4">
            Private Client, Legal &amp; Advisory · {study2.totalCountries}{" "}
            Countries &amp; {study1.totalCorridors} Corridors
          </span>
          <h1
            className="text-3xl sm:text-5xl font-semibold tracking-tight mb-5"
            style={headlineStyle}
          >
            Cross-border estate, probate &amp; apostille desk reference
          </h1>
          <p className="text-lg text-calm-blue-700 leading-relaxed">
            Built for private-client lawyers, notaries, cross-border tax
            advisors, and family offices from Clarvia’s verified statutory
            corpus (snapshot {study2.verifySnapshot}). Quickly verify estate
            gatekeeper models, HCCH #12 Apostille reach, EU Succession
            Regulation 650/2012 coverage, and bilateral treaty scores.
          </p>
        </div>

        {/* Summary Stat Strip */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
          <div className="rounded-xl border border-calm-blue-200 bg-white/80 p-4">
            <dt className="text-xs text-calm-blue-600">
              Hague Apostille in force
            </dt>
            <dd className="text-2xl font-semibold text-calm-blue-900 tabular-nums mt-1">
              {study2.apostilleInForceCount} / {study2.totalCountries}
            </dd>
          </div>
          <div className="rounded-xl border border-calm-blue-200 bg-white/80 p-4">
            <dt className="text-xs text-calm-blue-600">
              Corridors Apostille / exempt
            </dt>
            <dd className="text-2xl font-semibold text-calm-blue-900 tabular-nums mt-1">
              {study1.apostilleOrExemptPct.toFixed(1)}%
            </dd>
          </div>
          <div className="rounded-xl border border-calm-blue-200 bg-white/80 p-4">
            <dt className="text-xs text-calm-blue-600">
              Global corridor treaty score
            </dt>
            <dd className="text-2xl font-semibold text-calm-blue-900 tabular-nums mt-1">
              {study1.overallMeanScore.toFixed(2)} / 4.00
            </dd>
          </div>
          <div className="rounded-xl border border-calm-blue-200 bg-white/80 p-4">
            <dt className="text-xs text-calm-blue-600">
              Consular-only jurisdictions
            </dt>
            <dd className="text-2xl font-semibold text-calm-blue-900 tabular-nums mt-1">
              {study2.consularOnlyCount} states
            </dd>
          </div>
        </dl>

        <EstateApostilleDeskTable
          countryRows={countryRows}
          corridorRows={corridorRows}
          regions={MACRO_REGION_ORDER}
        />

        <p className="text-xs text-calm-blue-600 leading-relaxed mb-10 max-w-3xl">
          Administrative guidance boundary: this desk reference summarizes
          public-law treaty status and registry/gatekeeper categories from
          Clarvia’s open research datasets (
          <Link href="/en/research" className="underline font-medium">
            CC BY 4.0
          </Link>
          ). It does not constitute legal, notarial, tax, or conflict-of-law
          advice for a specific estate.
        </p>

        {/* B2B Founding Patron CTA */}
        <div className="rounded-2xl border border-calm-lilac-300/80 bg-white/85 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-base font-semibold text-calm-blue-900">
              List your practice and sustain free 196-country legal signposting
            </p>
            <p className="text-sm text-calm-blue-600 mt-1">
              Join Clarvia as an organisational Founding Patron (€480/year or
              €40/month) with instant Stripe invoice/receipt, optional company
              logo listing on clarvia.org, and a LinkedIn welcome from Clarvia’s
              President.
            </p>
          </div>
          <PatronCtaLink
            href="/en/membership?type=org&billing=annual"
            sourceSurface="resource_estate_apostille"
            targetType="organization"
            language="en"
            className="btn-primary px-5 py-3 text-sm inline-flex items-center justify-center shrink-0 whitespace-nowrap"
          >
            Become a Founding Patron (€480/yr) →
          </PatronCtaLink>
        </div>
      </main>
      <FooterSection lang="en" />
    </>
  );
}
