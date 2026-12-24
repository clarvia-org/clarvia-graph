import { type Metadata } from "next";
import Link from "next/link";
import { type Lang, LANGUAGES, adsLanguageCode, l, tr } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import Header from "@/components/Header";
import PatronCtaLink from "@/components/PatronCtaLink";
import FooterSection from "../sections/FooterSection";
import { headlineStyle } from "../data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  return pageMetadata({
    lang,
    pathAfterLang: "for-institutions",
    title: tr(lang, "Open bereavement guidance infrastructure for public services | Clarvia"),
    description: tr(
      lang,
      "Inspect, reuse, and adapt Clarvia's bereavement tasks, open data, and schemas, with sources retained for verification.",
    ),
    translated: true,
  });
}

export default async function ForInstitutionsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = (rawLang as Lang) || "en";

  return (
    <>
      <Header lang={lang} />
      <main
        id="main-content"
        className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 relative z-10"
      >
        <h1
          className="text-4xl sm:text-5xl font-semibold tracking-tight mb-6"
          style={headlineStyle}
        >
          {tr(lang, "Open bereavement guidance infrastructure for public services")}
        </h1>
        <p className="text-lg text-calm-blue-700 leading-relaxed mb-10">
          {tr(
            lang,
            "Clarvia turns official rules into versioned, source-backed tasks that public-interest teams can inspect, reuse, and adapt.",
          )}
        </p>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-3" style={headlineStyle}>
            {tr(lang, "What you can reuse")}
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed">
            {tr(
              lang,
              "Clarvia Graph contains the provenance model, reviewed source assertions, task templates, validation tooling, static exports, and a public checklist implementation. The lex dataset provides current official legislation in normalized Markdown alongside retained official source files and checksums.",
            )}
          </p>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-3" style={headlineStyle}>
            {tr(lang, "Designed for reuse")}
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed">
            {tr(
              lang,
              "Clarvia maintains native schemas and compatibility views for CPSV-AP, CCCEV, ELI, and PROV-O. Code and data are published under open licenses stated in the repository; retained official legislation remains subject to its source-specific terms.",
            )}
          </p>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-3" style={headlineStyle}>
            {tr(lang, "Who it is for")}
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed mb-4">
            {tr(
              lang,
              "Public-interest teams can inspect, reuse, and adapt this infrastructure. Official source material remains subject to its own terms.",
            )}
          </p>
          <div className="rounded-xl border border-calm-blue-200 bg-white/75 p-4 space-y-2 text-sm text-calm-blue-700">
            <p className="font-semibold text-calm-blue-800">
              Practitioner &amp; HR desk references (English)
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <Link href="/en/resources/global-employer-bereavement-caregiver-leave" className="underline font-medium hover:text-calm-blue-900">
                  Global Employer Bereavement &amp; Caregiver Leave Reference (196 Countries)
                </Link>
              </li>
              <li>
                <Link href="/en/resources/cross-border-estate-apostille-reference" className="underline font-medium hover:text-calm-blue-900">
                  Cross-Border Estate, Probate &amp; Apostille Desk Reference (196 Countries &amp; 200 Corridors)
                </Link>
              </li>
              <li>
                <Link href="/en/resources/workplace-bereavement-kit" className="underline font-medium hover:text-calm-blue-900">
                  Free Workplace Bereavement Resource Kit for Employers &amp; HR
                </Link>
              </li>
            </ul>
          </div>
        </section>

        <div className="glass-panel p-5 border border-white/75 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-calm-blue-600 leading-relaxed">
            {l(
              lang,
              "Fellow nonprofit looking for hands-on help with practical AI, cutting repetitive admin, Google Ad Grants and Google Ads, or a joint grant application? We set aside a little remote time each month to help peers, and all revenue funds our free family guidance.",
              "Association cherchant un coup de main concret autour de l'IA, de la simplification administrative, de Google Ad Grants et Google Ads ou d'une demande de subvention conjointe ? Nous réservons un peu de temps à distance chaque mois pour aider nos pairs, et toutes les recettes financent nos guides gratuits.",
              "Gemeinnützige Organisation auf der Suche nach praktischer Hilfe bei KI, weniger Routinearbeit, Google Ad Grants und Google Ads oder einem gemeinsamen Förderantrag? Wir reservieren monatlich etwas Remote-Zeit für Partnerorganisationen; sämtliche Einnahmen finanzieren unsere kostenlosen Familien-Leitfäden.",
              "Non-Profit op der Sich no praktescher Hëllef bei KI, manner Routineaarbecht, Google Ad Grants a Google Ads oder enger gemeinsamer Subventiounsdemande? Mir reservéieren all Mount e bëssen Remote-Zäit fir Partnerorganisatiounen, an all Recetten finanzéieren eis gratis Famillje-Guiden.",
            )}
          </p>
          <Link
            href={`/${lang}/services`}
            className="btn-secondary inline-flex items-center justify-center px-5 py-2.5 min-h-11 text-sm text-center shrink-0 sm:whitespace-nowrap"
          >
            {l(
              lang,
              "Nonprofit services →",
              "Services aux associations →",
              "Angebote für Non-Profits →",
              "Servicer fir Non-Profits →",
            )}
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
          <Link href="/en/research" className="btn-secondary px-6 py-3 text-base text-center">
            {l(
              lang,
              "Read cross-border research",
              "Études transfrontalières (EN)",
              "Grenzüberschreitende Studien (EN)",
              "Grenziwwerschreidend Fuerschung (EN)",
            )}
          </Link>
          <a
            href="https://data.public.lu/en/organizations/clarvia-asbl/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary px-6 py-3 text-base text-center"
          >
            {tr(lang, "View the open dataset")}
          </a>
          <a
            href="https://github.com/clarvia-org/clarvia-graph"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary px-6 py-3 text-base text-center"
          >
            {tr(lang, "Explore Clarvia Graph")}
          </a>
          <Link href={`/${lang}/contact`} className="btn-primary px-6 py-3 text-base text-center">
            {tr(lang, "Discuss institutional reuse")}
          </Link>
          <PatronCtaLink
            href={`/${lang}/membership?type=org&billing=annual`}
            sourceSurface="for_institutions"
            targetType="organization"
            language={adsLanguageCode(lang)}
            className="btn-secondary px-6 py-3 text-base text-center"
          >
            {l(
              lang,
              "Become a Founding Patron",
              "Devenir mécène fondateur",
              "Gründungsförderer werden",
              "Grënnungsmäzen ginn",
            )}
          </PatronCtaLink>
        </div>
      </main>
      <FooterSection lang={lang} />
    </>
  );
}
export const dynamicParams = false;
export { generateSiteLangStaticParams as generateStaticParams } from '@/lib/i18n';
