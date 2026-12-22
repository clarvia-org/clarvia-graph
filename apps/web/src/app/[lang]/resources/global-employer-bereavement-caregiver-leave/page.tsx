import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import PatronCtaLink from "@/components/PatronCtaLink";
import FooterSection from "../../sections/FooterSection";
import { headlineStyle } from "../../data";
import { pageMetadata } from "@/lib/page-meta";
import {
  MACRO_REGION_ORDER,
  getAdvanceDirectivesIncapacityStudy,
} from "@/content/research/advance-directives-incapacity-study";
import { getPostDeathCivilRegistrationStudy } from "@/content/research/post-death-civil-registration-study";
import EmployerCaregiverLeaveTable, {
  type EmployerLeaveRow,
} from "./EmployerCaregiverLeaveTable";

const CANONICAL_URL =
  "https://clarvia.org/en/resources/global-employer-bereavement-caregiver-leave";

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
    pathAfterLang: "resources/global-employer-bereavement-caregiver-leave",
    title:
      "Employer Bereavement & Caregiver Leave (196 Countries) | Clarvia",
    description:
      "Compare statutory caregiver leave protections, death registration windows, and official ministries across 196 countries for HR and Global Mobility teams.",
    translated: false,
  });
}

export default async function GlobalEmployerCaregiverLeavePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "en") notFound();

  const study3 = getAdvanceDirectivesIncapacityStudy();
  const study2 = getPostDeathCivilRegistrationStudy();

  const study2ByIso = new Map(
    study2.rows.map((row) => [row.countryCode, row]),
  );

  const rows: EmployerLeaveRow[] = study3.rows.map((row) => {
    const postDeath = study2ByIso.get(row.countryCode);
    const registrationWindowLabel =
      postDeath?.registrationWindowLabel ?? "See national guide";
    const apostilleStatusLabel =
      postDeath?.apostilleStatusLabel ?? row.apostilleStatusLabel;
    const searchText = [
      row.countryName,
      row.countryCode,
      row.macroRegion,
      row.caregiverProtectionLabel,
      row.advanceDirectiveLabel,
      registrationWindowLabel,
      row.primarySourceTitle,
    ]
      .join(" ")
      .toLowerCase();

    return {
      countryCode: row.countryCode,
      countryName: row.countryName,
      macroRegion: row.macroRegion,
      guideHref: row.guideHref,
      caregiverProtectionRegime: row.caregiverProtectionRegime,
      caregiverProtectionLabel: row.caregiverProtectionLabel,
      advanceDirectiveLabel: row.advanceDirectiveLabel,
      registrationWindowLabel,
      apostilleStatusLabel,
      primarySourceTitle: row.primarySourceTitle,
      primarySourceUrl: row.primarySourceUrl,
      searchText,
    };
  });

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
            name: "Global Employer Bereavement & Caregiver Leave Reference",
            item: CANONICAL_URL,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": CANONICAL_URL,
        name: "Global Employer Bereavement & Caregiver Leave Reference (196 Countries)",
        url: CANONICAL_URL,
        inLanguage: "en",
        publisher: { "@id": "https://clarvia.org/#organization" },
      },
      {
        "@type": "Dataset",
        "@id": `${CANONICAL_URL}#dataset`,
        name: "Global Employer Bereavement & Caregiver Leave Reference (196 Countries)",
        description:
          "Structured comparative reference covering statutory caregiver and palliative leave regimes, death registration windows, and official ministries across 196 countries for HR and Global Mobility teams.",
        url: CANONICAL_URL,
        inLanguage: "en",
        license: "https://creativecommons.org/licenses/by/4.0/",
        isAccessibleForFree: true,
        creator: { "@id": "https://clarvia.org/#organization" },
        publisher: { "@id": "https://clarvia.org/#organization" },
        keywords: [
          "statutory bereavement leave",
          "caregiver leave",
          "palliative leave",
          "death registration deadlines",
          "global mobility HR reference",
        ],
        isBasedOn: [
          "https://clarvia.org/en/research/global-post-death-civil-registration-atlas",
          "https://clarvia.org/en/research/global-advance-directives-incapacity-mandates-atlas",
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
            Employer Caregiver Leave Reference
          </span>
        </nav>

        <div className="max-w-3xl mb-10">
          <span className="inline-flex items-center rounded-full bg-white/80 border border-calm-blue-200 px-3 py-1 text-xs font-semibold text-calm-blue-700 mb-4">
            HR, People Ops &amp; Global Mobility · {study3.totalCountries} Countries
          </span>
          <h1
            className="text-3xl sm:text-5xl font-semibold tracking-tight mb-5"
            style={headlineStyle}
          >
            Global employer bereavement &amp; caregiver leave reference
          </h1>
          <p className="text-lg text-calm-blue-700 leading-relaxed">
            Built directly from Clarvia’s verified{" "}
            {study3.totalCountries}-country statutory corpus (snapshot{" "}
            {study3.verifySnapshot}), this reference helps HR, People Operations,
            and Global Mobility teams see where employees have paid caregiver or
            palliative leave versus unpaid job-protected leave or patient-only
            benefits, alongside statutory post-death registration timelines.
          </p>
        </div>

        {/* Summary Stat Strip */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
          <div className="rounded-xl border border-calm-blue-200 bg-white/80 p-4">
            <dt className="text-xs text-calm-blue-600">
              Paid caregiver / palliative leave
            </dt>
            <dd className="text-2xl font-semibold text-calm-blue-900 tabular-nums mt-1">
              {study3.paidCaregiverLeavePct.toFixed(1)}%
            </dd>
          </div>
          <div className="rounded-xl border border-calm-blue-200 bg-white/80 p-4">
            <dt className="text-xs text-calm-blue-600">
              States with paid carer leave
            </dt>
            <dd className="text-2xl font-semibold text-calm-blue-900 tabular-nums mt-1">
              {study3.paidCaregiverLeaveCount} / {study3.totalCountries}
            </dd>
          </div>
          <div className="rounded-xl border border-calm-blue-200 bg-white/80 p-4">
            <dt className="text-xs text-calm-blue-600">
              Auto-digital death registration
            </dt>
            <dd className="text-2xl font-semibold text-calm-blue-900 tabular-nums mt-1">
              {study2.automaticDigitalCount} / {study2.totalCountries}
            </dd>
          </div>
          <div className="rounded-xl border border-calm-blue-200 bg-white/80 p-4">
            <dt className="text-xs text-calm-blue-600">
              Official source links
            </dt>
            <dd className="text-2xl font-semibold text-calm-blue-900 tabular-nums mt-1">
              100% cited
            </dd>
          </div>
        </dl>

        <EmployerCaregiverLeaveTable rows={rows} regions={MACRO_REGION_ORDER} />

        {/* Concise HR Policy Checklist */}
        <section
          aria-labelledby="hr-checklist-heading"
          className="max-w-3xl mb-10 rounded-2xl border border-calm-blue-200 bg-white/85 p-6 space-y-3"
        >
          <h2
            id="hr-checklist-heading"
            className="text-xl font-semibold text-calm-blue-800"
            style={headlineStyle}
          >
            What international employers should document before an employee crisis
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-calm-blue-700 leading-relaxed">
            <li>
              <strong>Separate statutory minimums from company policy:</strong>{" "}
              In jurisdictions coded as patient-sick-only or allowance-only,
              families often lose income the day caregiving begins unless
              company leave bridges the gap.
            </li>
            <li>
              <strong>Account for short civil-registration windows:</strong>{" "}
              When an employee dies abroad or loses a relative abroad, local
              registrars frequently require filing within 24 hours to 7 days
              before consular reporting or repatriation can start.
            </li>
            <li>
              <strong>Give managers a neutral resource link:</strong> Point
              employees to{" "}
              <Link
                href="/en/resources/workplace-bereavement-kit"
                className="underline font-semibold text-calm-blue-800"
              >
                Clarvia’s Workplace Bereavement Kit
              </Link>{" "}
              or{" "}
              <Link
                href="/en/guidance"
                className="underline font-semibold text-calm-blue-800"
              >
                1,000+ free country &amp; cross-border checklists
              </Link>{" "}
              without collecting sensitive family health details in HR tickets.
            </li>
          </ul>
          <p className="text-xs text-calm-blue-500 pt-2 border-t border-calm-blue-100">
            Informational scope: Clarvia ASBL compiles official public rules for
            reference and signposting; this table does not replace local labour
            law counsel or statutory payroll verification.
          </p>
        </section>

        {/* B2B Founding Patron CTA */}
        <div className="rounded-2xl border border-calm-lilac-300/80 bg-white/85 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-base font-semibold text-calm-blue-900">
              Support free guidance for international employees worldwide
            </p>
            <p className="text-sm text-calm-blue-600 mt-1">
              Keep all 196-country guides free and ad-free as a Founding Patron
              (€480/year or €40/month, instant Stripe accounting invoice and
              optional company listing on clarvia.org).
            </p>
          </div>
          <PatronCtaLink
            href="/en/membership?type=org&billing=annual"
            sourceSurface="resource_hr_leave"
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
