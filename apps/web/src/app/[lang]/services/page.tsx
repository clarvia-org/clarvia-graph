import { type Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import PatronCtaLink from "@/components/PatronCtaLink";
import { type Lang, LANGUAGES, adsLanguageCode } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import { headlineStyle } from "../data";
import FooterSection from "../sections/FooterSection";
import { SERVICES_COPY } from "./services-data";

const BASE_URL = "https://clarvia.org";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  const copy = SERVICES_COPY[lang];

  return pageMetadata({
    lang,
    pathAfterLang: "services",
    title: copy.metaTitle,
    description: copy.metaDescription,
    translated: true,
  });
}

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  const copy = SERVICES_COPY[lang];
  const canonicalUrl = `${BASE_URL}/${lang}/services`;
  const bcp47Lang = adsLanguageCode(lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Clarvia",
            item: `${BASE_URL}/${lang}`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: copy.breadcrumbLabel,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": canonicalUrl,
        name: copy.metaTitle,
        description: copy.metaDescription,
        url: canonicalUrl,
        inLanguage: bcp47Lang,
        isPartOf: {
          "@id": "https://clarvia.org/#website",
        },
        about: {
          "@id": "https://clarvia.org/#organization",
        },
        publisher: {
          "@id": "https://clarvia.org/#organization",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Header lang={lang} />

      <main
        id="main-content"
        className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 relative z-10"
      >
        <span className="badge badge-build mb-4">{copy.badge}</span>

        <h1
          className="text-4xl sm:text-5xl font-semibold tracking-tight mb-6 text-balance break-words"
          style={headlineStyle}
        >
          {copy.h1}
        </h1>

        <div className="space-y-4 text-lg text-calm-blue-700 leading-relaxed mb-10 text-pretty">
          {copy.introParagraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-4" style={headlineStyle}>
            {copy.offeringsHeading}
          </h2>
          <ul className="space-y-4">
            {copy.offerings.map((item) => (
              <li
                key={item.title}
                className="glass-panel p-5 border border-white/75"
              >
                <h3 className="text-base font-semibold text-calm-blue-800 mb-1.5">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-calm-blue-600 leading-relaxed">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-3" style={headlineStyle}>
            {copy.eligibilityHeading}
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed mb-4">
            {copy.eligibilityLead}
          </p>
          <ul className="list-disc pl-5 space-y-2.5 text-base text-calm-blue-600 leading-relaxed">
            {copy.eligibilityPoints.map((point) => (
              <li key={point.label}>
                <span className="font-semibold text-calm-blue-800">{point.label}:</span>{" "}
                {point.body}
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-4" style={headlineStyle}>
            {copy.detailsHeading}
          </h2>
          <dl className="glass-panel p-5 border border-white/75 space-y-3 text-sm sm:text-base">
            {copy.details.map((row) => (
              <div
                key={row.label}
                className="flex flex-col sm:flex-row sm:gap-4"
              >
                <dt className="font-semibold text-calm-blue-800 sm:w-44 shrink-0">
                  {row.label}
                </dt>
                <dd className="text-calm-blue-600 leading-relaxed">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-calm-blue-600 leading-relaxed mt-4">
            {copy.fundingNote}
          </p>
          <div className="mt-6">
            <Link
              href={`/${lang}/contact?topic=services#contact`}
              className="btn-primary inline-flex items-center justify-center px-6 py-3 min-h-11 text-base text-center"
            >
              {copy.ctaLabel}
            </Link>
          </div>
        </section>

        <aside
          aria-labelledby="services-patron-heading"
          className="glass-panel p-6 border border-white/75 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <h2
              id="services-patron-heading"
              className="text-base font-semibold text-calm-blue-800"
            >
              {copy.patronHeading}
            </h2>
            <p className="text-sm text-calm-blue-600 leading-relaxed">
              {copy.patronBody}
            </p>
          </div>
          <PatronCtaLink
            href={`/${lang}/membership?type=org&billing=annual`}
            sourceSurface="services_page"
            targetType="organization"
            language={bcp47Lang}
            className="btn-secondary inline-flex items-center justify-center px-5 py-2.5 min-h-11 text-sm text-center shrink-0 sm:whitespace-nowrap"
          >
            {copy.patronCtaLabel}
          </PatronCtaLink>
        </aside>
      </main>

      <FooterSection lang={lang} />
    </>
  );
}

export const dynamicParams = false;
export { generateSiteLangStaticParams as generateStaticParams } from "@/lib/i18n";
