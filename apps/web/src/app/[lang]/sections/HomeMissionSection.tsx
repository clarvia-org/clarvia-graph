import Link from "next/link";
import { type Lang, adsLanguageCode, l } from "@/lib/i18n";
import PatronCtaLink from "@/components/PatronCtaLink";
import { headlineStyle } from "../data";

export default function HomeMissionSection({ lang }: { lang: Lang }) {
  return (
    <section className="mb-16" aria-labelledby="who-we-are-heading">
      <h2
        id="who-we-are-heading"
        className="text-2xl sm:text-3xl font-semibold text-center mb-4"
        style={headlineStyle}
      >
        {l(
          lang,
          "Why Clarvia exists",
          "Un service gratuit d’intérêt général proposé par Clarvia ASBL",
          "Ein kostenloses gemeinnütziges Angebot von Clarvia ASBL",
          "E gratis Service am Déngscht vun der Allgemengheet vu Clarvia ASBL"
        )}
      </h2>
      <div className="glass-panel p-6 sm:p-8 max-w-3xl mx-auto space-y-4">
        <p className="text-base text-calm-blue-600 leading-relaxed">
          {l(
            lang,
            "Clarvia ASBL is a registered non-profit association in Luxembourg (R.C.S. Luxembourg F15680), dedicated to helping families navigate the administrative burden of a terminal illness diagnosis or the death of a loved one. Our public guides, checklist, and Ask Clarvia are free, multilingual, and open to everyone.",
            "Clarvia ASBL est une association sans but lucratif enregistrée au Luxembourg (R.C.S. Luxembourg F15680). Elle aide les familles à faire face aux démarches administratives liées au diagnostic d'une maladie grave ou au décès d'un proche. Nos guides publics, notre liste de démarches et Demandez à Clarvia sont gratuits, multilingues et ouverts à tous.",
            "Clarvia ASBL ist ein in Luxemburg eingetragener gemeinnütziger Verein (R.C.S. Luxembourg F15680). Wir unterstützen Familien dabei, die administrativen Aufgaben bei einer schweren Krankheitsdiagnose oder nach dem Tod eines nahestehenden Menschen zu bewältigen. Unsere öffentlichen Leitfäden, unsere Checkliste und Clarvia fragen sind kostenlos, mehrsprachig und für alle offen.",
            "Clarvia ASBL ass eng zu Lëtzebuerg registréiert Associatioun ouni Gewënnzweck (R.C.S. Luxembourg F15680). Si hëlleft Familljen, sech an den administrativen Demarchen bei enger schwéierer Krankheetsdiagnos oder nom Doud vun engem nooste Mënsch zurechtzefannen. Eis ëffentlech Guiden, eis Checklëscht a Frot Clarvia si gratis, méisproocheg a fir jiddereen oppen."
          )}
        </p>
        <p className="text-base text-calm-blue-700 font-medium leading-relaxed">
          {l(
            lang,
            "Clarvia is a small Luxembourg nonprofit. Our public guides and Ask Clarvia are free for everyone, with no paywalls, advertisements, or sale of personal data. For families who would like personal help with their paperwork, we offer Clarvia Care (in English) to a limited number of families at a time; subscriptions help cover our running costs and keep our free guidance available to everyone.",
            "Clarvia est une petite association luxembourgeoise sans but lucratif. Nos guides publics et Demandez à Clarvia sont gratuits pour tous, sans paywall, sans publicité et sans vente de données personnelles. Pour les familles qui souhaitent une aide administrative personnelle (en anglais), nous proposons Clarvia Care à un nombre limité de familles à la fois ; les abonnements aident à couvrir nos frais de fonctionnement et à maintenir nos ressources gratuites accessibles à tous.",
            "Clarvia ist ein kleiner gemeinnütziger Verein in Luxemburg. Unsere öffentlichen Leitfäden und Clarvia fragen sind für alle kostenlos, ohne Paywalls, Werbung oder den Verkauf personenbezogener Daten. Für Familien, die sich persönliche Unterstützung bei den Formalitäten wünschen (auf Englisch), bieten wir Clarvia Care für eine begrenzte Anzahl von Familien gleichzeitig an; Abonnements helfen, unsere laufenden Kosten zu decken und unsere kostenlosen Angebote für alle offen zu halten.",
            "Clarvia ass eng kleng lëtzebuergesch Associatioun ouni Gewënnzweck. Eis ëffentlech Guiden a Frot Clarvia si fir jiddereen gratis, ouni Paywall, ouni Reklamm an ouni Verkaf vu perséinlechen Donnéeën. Fir Familljen, déi sech perséinlech Hëllef bei de Formalitéite wënschen (op Englesch), bidde mir Clarvia Care fir eng begrenzt Zuel vu Famillje gläichzäiteg un; d'Abonnementer hëllefen, eis lafend Käschten ze decken an eis gratis Guiden oppen ze halen."
          )}
        </p>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href={`/${lang}/about`}
            className="text-calm-blue-700 font-medium hover:text-calm-blue-900 underline underline-offset-2 transition-colors"
          >
            {l(lang, "About Clarvia →", "À propos de Clarvia →", "Über Clarvia →", "Iwwer Clarvia →")}
          </Link>
          <PatronCtaLink
            href={`/${lang}/membership`}
            sourceSurface="home_mission"
            language={adsLanguageCode(lang)}
            className="text-calm-blue-700 font-medium hover:text-calm-blue-900 underline underline-offset-2 transition-colors"
          >
            {l(
              lang,
              "Support Clarvia as a Founding Patron →",
              "Soutenir Clarvia comme mécène fondateur →",
              "Clarvia als Gründungsförderer unterstützen →",
              "Clarvia als Grënnungsmäzen ënnerstëtzen →",
            )}
          </PatronCtaLink>
        </p>
      </div>
    </section>
  );
}
