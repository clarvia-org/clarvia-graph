import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import PatronCtaLink from "@/components/PatronCtaLink";
import FooterSection from "../../sections/FooterSection";
import { headlineStyle } from "../../data";
import { pageMetadata } from "@/lib/page-meta";
import {
  corridorGuidePath,
  getCorridorGuideBySlug,
  shortGuideCardTitle,
} from "@/content/corridor-guides";
import WorkplaceKitCopyCard from "./WorkplaceKitCopyCard";

const CANONICAL_URL =
  "https://clarvia.org/en/resources/workplace-bereavement-kit";

const FEATURED_WORKPLACE_SLUGS = [
  "us-bereavement-checklist",
  "uk-bereavement-checklist",
  "germany-bereavement-checklist",
  "france-bereavement-checklist",
  "canada-bereavement-checklist",
  "australia-bereavement-checklist",
  "switzerland-bereavement-checklist",
  "luxembourg-bereavement-checklist",
  "singapore-bereavement-checklist",
  "japan-bereavement-checklist",
  "mexico-us-bereavement-checklist",
  "spain-uk-bereavement-checklist",
  "uae-india-bereavement-checklist",
  "morocco-france-bereavement-checklist",
  "turkey-germany-bereavement-checklist",
  "terminal-illness-admin-us",
  "terminal-illness-admin-uk",
  "terminal-illness-admin-germany",
  "terminal-illness-admin-france",
] as const;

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
    pathAfterLang: "resources/workplace-bereavement-kit",
    title:
      "Free Workplace Bereavement Resource Kit for Employers & HR | Clarvia",
    description:
      "Copy-paste intranet links, manager guidance notes, and curated 196-country & cross-border checklists for HR teams supporting bereaved or caregiving employees. Zero signup, zero ads.",
    translated: false,
  });
}

export default async function WorkplaceBereavementKitPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "en") notFound();

  const featuredGuides = FEATURED_WORKPLACE_SLUGS.map((slug) =>
    getCorridorGuideBySlug(slug, "en"),
  ).filter((g): g is NonNullable<typeof g> => Boolean(g));

  const domesticAndIllness = featuredGuides.filter(
    (g) => g.countryOfDeathCode === g.citizenshipCountryCode,
  );
  const crossBorder = featuredGuides.filter(
    (g) => g.countryOfDeathCode !== g.citizenshipCountryCode,
  );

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
            name: "Partners",
            item: "https://clarvia.org/en/partners",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "Workplace Bereavement Resource Kit",
            item: CANONICAL_URL,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": CANONICAL_URL,
        name: "Free Workplace Bereavement Resource Kit for Employers & HR",
        url: CANONICAL_URL,
        inLanguage: "en",
        publisher: { "@id": "https://clarvia.org/#organization" },
      },
    ],
  };

  return (
    <>
      <Header lang="en" />
      <main
        id="main-content"
        className="flex-grow w-full max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 relative z-10"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <nav className="text-sm text-calm-blue-500 mb-5" aria-label="Breadcrumb">
          <Link href="/en" className="underline hover:text-calm-blue-800">
            Home
          </Link>
          <span aria-hidden="true"> / </span>
          <Link
            href="/en/partners"
            className="underline hover:text-calm-blue-800"
          >
            For organisations
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-calm-blue-700 font-medium">
            Workplace Bereavement Kit
          </span>
        </nav>

        <div className="max-w-3xl mb-10">
          <span className="inline-flex items-center rounded-full bg-white/80 border border-calm-blue-200 px-3 py-1 text-xs font-semibold text-calm-blue-700 mb-4">
            HR, People Ops &amp; Employee Benefits · Free &amp; Ad-Free
          </span>
          <h1
            className="text-3xl sm:text-5xl font-semibold tracking-tight mb-5"
            style={headlineStyle}
          >
            Free workplace bereavement resource kit
          </h1>
          <p className="text-lg text-calm-blue-700 leading-relaxed">
            Ready-to-paste intranet blurbs, manager guidance notes, and direct
            official-source country checklists so employees facing a serious
            diagnosis or bereavement do not have to untangle administrative
            deadlines alone. No account, no widget, no employee tracking.
          </p>
        </div>

        {/* Copy-Paste Snippets */}
        <section aria-labelledby="snippets-heading" className="mb-12">
          <h2
            id="snippets-heading"
            className="text-2xl font-semibold text-calm-blue-800 mb-4"
            style={headlineStyle}
          >
            1. Copy-paste intranet &amp; manager templates
          </h2>
          <div className="grid grid-cols-1 gap-5">
            <WorkplaceKitCopyCard
              title="Company intranet / employee benefits handbook"
              description="Add directly to your leave, EAP, or wellbeing portal alongside bereavement and carer leave policies."
              snippet={
                "Practical administrative support during serious illness or bereavement: Clarvia ASBL is an independent nonprofit providing free, ad-free step-by-step checklists with official government and consular links across 196 countries (https://clarvia.org/en/guidance), plus free confidential email answers in 100+ languages (https://clarvia.org/ask). No account is required."
              }
            />
            <WorkplaceKitCopyCard
              title="Manager support note when an employee reports a family loss"
              description="Share a calm, zero-pressure link without asking the employee to disclose personal family or medical details."
              snippet={
                "Please take the time you need right now, and do not worry about work logistics. If administrative paperwork or cross-border formalities feel overwhelming, Clarvia (clarvia.org/en/guidance) is a free nonprofit directory of official civil-registry, consular, and probate steps across 196 countries."
              }
            />
            <WorkplaceKitCopyCard
              title="Global Mobility & expat onboarding packet"
              description="Include in international assignment welcome packs for employees and accompanying partners living away from home."
              snippet={
                "For employees and families living abroad: Clarvia publishes 200 bilateral cross-border guides covering consular death registration, Hague Apostilles, advance directives, and succession basics (https://clarvia.org/en/resources/cross-border-estate-apostille-reference and https://clarvia.org/en/guidance)."
              }
            />
          </div>
        </section>

        {/* Curated Checklist Links */}
        <section aria-labelledby="curated-guides-heading" className="mb-12 space-y-6">
          <div>
            <h2
              id="curated-guides-heading"
              className="text-2xl font-semibold text-calm-blue-800 mb-2"
              style={headlineStyle}
            >
              2. Direct links for major office hubs &amp; expat corridors
            </h2>
            <p className="text-sm text-calm-blue-600">
              All 196 countries and 200 cross-border corridors are indexed in{" "}
              <Link
                href="/en/guidance"
                className="underline font-medium text-calm-blue-800"
              >
                clarvia.org/en/guidance
              </Link>
              . Below are commonly bookmarked workplace hubs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {domesticAndIllness.map((guide) => (
              <Link
                key={guide.slug}
                href={corridorGuidePath(guide.slug, "en")}
                className="glass-panel p-4 hover:shadow-md transition-shadow block border border-white/80"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-calm-blue-500 block mb-1">
                  {guide.countryOfDeathCode} ·{" "}
                  {guide.category === "terminal-illness-admin"
                    ? "Serious illness"
                    : "Bereavement"}
                </span>
                <span className="text-sm font-semibold text-calm-blue-800 leading-snug block">
                  {shortGuideCardTitle(guide)}
                </span>
              </Link>
            ))}
          </div>

          <div>
            <h3 className="text-base font-semibold text-calm-blue-800 mb-3">
              Frequently linked cross-border corridors
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {crossBorder.map((guide) => (
                <Link
                  key={guide.slug}
                  href={corridorGuidePath(guide.slug, "en")}
                  className="glass-panel p-4 hover:shadow-md transition-shadow block border border-white/80"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-calm-blue-500 block mb-1">
                    {guide.countryOfDeathCode} ↔ {guide.citizenshipCountryCode}
                  </span>
                  <span className="text-sm font-semibold text-calm-blue-800 leading-snug block">
                    {shortGuideCardTitle(guide)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Scope & Privacy Guardrail */}
        <section
          aria-labelledby="kit-boundary-heading"
          className="mb-10 rounded-xl border border-calm-blue-200 bg-white/75 p-5 space-y-2 text-xs text-calm-blue-600 leading-relaxed"
        >
          <h2
            id="kit-boundary-heading"
            className="text-sm font-semibold text-calm-blue-800"
          >
            Scope &amp; privacy boundary for employers
          </h2>
          <p>
            Link out to clarvia.org rather than embedding or collecting an
            employee’s family details on internal HR forms. Clarvia ASBL is an
            independent nonprofit providing practical signposting to official
            sources, not legal, tax, medical, or psychological advice. See{" "}
            <Link href="/en/partners" className="underline font-medium">
              For organisations
            </Link>{" "}
            and{" "}
            <Link
              href="/en/resources/global-employer-bereavement-caregiver-leave"
              className="underline font-medium"
            >
              Global Employer Caregiver Leave Reference
            </Link>
            .
          </p>
        </section>

        {/* B2B Founding Patron CTA */}
        <div className="rounded-2xl border border-calm-lilac-300/80 bg-white/85 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-base font-semibold text-calm-blue-900">
              Support free workplace guidance worldwide
            </p>
            <p className="text-sm text-calm-blue-600 mt-1">
              Keep all 196-country guides free and ad-free for employees and
              families as an organisational Founding Patron (€480/year or
              €40/month, instant Stripe accounting invoice and optional company
              listing).
            </p>
          </div>
          <PatronCtaLink
            href="/en/membership?type=org&billing=annual"
            sourceSurface="resource_workplace_kit"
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
