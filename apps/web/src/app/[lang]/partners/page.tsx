import { type Metadata } from "next";
import Link from "next/link";
import { type Lang, LANGUAGES, adsLanguageCode, l, tr } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import Header from "@/components/Header";
import PatronCtaLink from "@/components/PatronCtaLink";
import FooterSection from "../sections/FooterSection";
import { headlineStyle } from "../data";
import PartnerLinkBuilder from "./PartnerLinkBuilder";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  return pageMetadata({
    lang,
    pathAfterLang: "partners",
    title: tr(lang, "Add Ask Clarvia to your website | Clarvia"),
    description: tr(
      lang,
      "Paste a short sentence and a link so families can ask Clarvia from your site or emails. No embed, signup, or custom branding.",
    ),
    translated: true,
  });
}

export default async function PartnersPage({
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
          {tr(lang, "Add Ask Clarvia to your website")}
        </h1>
        <p className="text-lg text-calm-blue-700 leading-relaxed mb-10">
          {tr(
            lang,
            "Families stay on Clarvia to write their question and email. Your organisation adds one sentence and one link beside existing family guidance, aftercare information, or in emails you already send.",
          )}
        </p>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-3" style={headlineStyle}>
            {tr(lang, "What to add")}
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed mb-4">
            {tr(
              lang,
              "Use the canonical link https://clarvia.org/ask. Optional parameters are ref (your organisation slug), market (aggregate geography only), and lang (a language hint). Language on the Ask page is chosen by a saved user choice, then the browser language, then your lang hint, then English. Do not treat language or market as the family’s country or legal situation.",
            )}
          </p>
          <PartnerLinkBuilder siteLang={lang} />
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-3" style={headlineStyle}>
            {tr(lang, "Where it belongs")}
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed">
            {tr(
              lang,
              "Place the sentence next to practical family guidance or aftercare information. The same link can go in emails you already send to families. There is no signup, widget, iframe, or custom branding.",
            )}
          </p>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-3" style={headlineStyle}>
            {tr(lang, "Rules")}
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-base text-calm-blue-600 leading-relaxed">
            <li>
              {tr(
                lang,
                "Do not collect the family’s question or email on your own forms, or put that information in a URL.",
              )}
            </li>
            <li>
              {tr(
                lang,
                "Do not embed or iframe clarvia.org. Link out. The site is not framed in other pages.",
              )}
            </li>
            <li>
              {tr(
                lang,
                "Do not present Clarvia as your legal, medical, or emergency service. Clarvia is a free nonprofit information service; Lex replies by email with sources.",
              )}
            </li>
            <li>
              {tr(
                lang,
                "Use a ref slug only if Clarvia has given you one. It is for aggregate attribution, not endorsement copy, and it must not change the family’s answer.",
              )}
            </li>
            <li>
              {tr(
                lang,
                "Paste text is available in English, French and German. Choose the text language separately from the Ask page language hint. Families see the Ask page in a supported language when their saved choice, browser or link hint matches.",
              )}
            </li>
          </ul>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-semibold text-calm-blue-800 mb-3" style={headlineStyle}>
            {tr(lang, "Limits")}
          </h2>
          <p className="text-base text-calm-blue-600 leading-relaxed">
            {tr(
              lang,
              "Ask Clarvia currently accepts up to ten questions per hour from the same network address, uses a bot check, and requires consent. Replies come from Lex at Clarvia, usually within a few minutes. If you plan to send the link to a large mailing list or a clinical network, contact Clarvia first.",
            )}
          </p>
        </section>

        <p className="text-base text-calm-blue-600 leading-relaxed mb-4">
          {tr(lang, "Questions about a partnership or a ref slug:")}{" "}
          <Link href={`/${lang}/contact`} className="underline font-medium text-calm-blue-700">
            {tr(lang, "Contact Clarvia")}
          </Link>.
        </p>

        <div className="rounded-xl border border-calm-blue-200 bg-white/75 p-4 mb-8 space-y-2 text-sm text-calm-blue-700">
          <p className="font-semibold text-calm-blue-800">
            Employer, HR &amp; legal practitioner references (EN)
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <Link href="/en/resources/workplace-bereavement-kit" className="underline font-medium hover:text-calm-blue-900">
                Free Workplace Bereavement Resource Kit (copy-paste intranet &amp; manager templates)
              </Link>
            </li>
            <li>
              <Link href="/en/resources/global-employer-bereavement-caregiver-leave" className="underline font-medium hover:text-calm-blue-900">
                Global Employer Bereavement &amp; Caregiver Leave Reference (196 Countries)
              </Link>
            </li>
            <li>
              <Link href="/en/resources/cross-border-estate-apostille-reference" className="underline font-medium hover:text-calm-blue-900">
                Cross-Border Estate, Probate &amp; Apostille Desk Reference
              </Link>
            </li>
          </ul>
        </div>

        <div className="glass-panel p-5 border border-white/75 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-calm-blue-600 leading-relaxed">
            {l(
              lang,
              "Fellow nonprofit, hospice, or foundation exploring practical AI, Google Ad Grants or Google Ads, reaching more languages, or a joint grant application? Clarvia sets aside a little remote time each month to help peers, and all revenue funds our free family guidance.",
              "Association, hospice ou fondation cherchant un coup de main concret en IA, Google Ad Grants ou Google Ads, diffusion multilingue ou candidature conjointe à une subvention ? Clarvia réserve un peu de temps à distance chaque mois pour aider ses pairs, et toutes les recettes financent nos guides gratuits.",
              "Gemeinnützige Organisation, Hospiz oder Stiftung mit Interesse an praxisnaher KI, Google Ad Grants oder Google Ads, mehrsprachigen Angeboten oder einem gemeinsamen Förderantrag? Clarvia reserviert monatlich etwas Remote-Zeit für Partnerorganisationen; sämtliche Einnahmen finanzieren unsere kostenlosen Familien-Leitfäden.",
              "Aner Non-Profit, Hospiz oder Fondatioun op der Sich no praktescher Hëllef bei KI, Google Ad Grants oder Google Ads, méisproochege Ressourcë oder enger gemeinsamer Subventiounsdemande? Clarvia reservéiert all Mount e bëssen Remote-Zäit fir Partnerorganisatiounen, an all Recetten finanzéieren eis gratis Famillje-Guiden.",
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

        <div className="glass-panel p-5 border border-white/75 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-calm-blue-600 leading-relaxed">
            {l(
              lang,
              "Organisations and CSR teams wishing to support Clarvia's free 196-country guidance library financially can join as Founding Patrons (€40/month or €480/year, non-voting Associate Member status with instant Stripe accounting receipt).",
              "Les organisations et équipes RSE souhaitant soutenir financièrement les guides gratuits de Clarvia dans 196 pays peuvent devenir mécènes fondateurs (40 €/mois ou 480 €/an, statut statutaire sans droit de vote et facture Stripe immédiate).",
              "Unternehmen und CSR-Teams, die Clarvias kostenlose Leitfäden in 196 Ländern finanziell fördern möchten, können als Gründungsförderer beitreten (40 €/Monat oder 480 €/Jahr, stimmrechtsloser Status mit sofortiger Stripe-Rechnung).",
              "Organisatiounen an CSR-Ekippen, déi d'gratis Guiden vu Clarvia an 196 Länner finanziell ënnerstëtze wëllen, kënnen als Grënnungsmäzen bäitrieden (40 €/Mount oder 480 €/Joer, ouni Stëmmrecht a mat direkter Stripe-Rechnung).",
            )}
          </p>
          <PatronCtaLink
            href={`/${lang}/membership?type=org&billing=annual`}
            sourceSurface="partners"
            targetType="organization"
            language={adsLanguageCode(lang)}
            className="btn-secondary inline-flex items-center justify-center px-5 py-2.5 text-sm shrink-0"
          >
            {l(
              lang,
              "Become a Founding Patron →",
              "Devenir mécène fondateur →",
              "Gründungsförderer werden →",
              "Grënnungsmäzen ginn →",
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
