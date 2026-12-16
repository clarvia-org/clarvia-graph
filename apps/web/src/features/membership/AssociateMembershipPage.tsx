"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { headlineStyle } from "@/app/[lang]/data";
import FooterSection from "@/app/[lang]/sections/FooterSection";
import Header from "@/components/Header";
import TrustStrip from "@/features/donations/TrustStrip";
import BankTransferDetails from "@/features/donations/BankTransferDetails";
import {
  ASSOCIATE_ANNUAL_EUR,
  ASSOCIATE_MONTHLY_EUR,
  FOUNDING_COHORT_YEARS,
  type MemberKind,
} from "@/content/associate-members";
import { trackMembershipSepaExpand } from "@/lib/analytics";
import { type Lang, adsLanguageCode, l } from "@/lib/i18n";
import CohortShowcase from "./CohortShowcase";
import MembershipForm from "./MembershipForm";
import MembershipSuccessKit from "./MembershipSuccessKit";
import {
  getMembershipFaqs,
  getMembershipHighlights,
  getMembershipProofStats,
  getPatronTitle,
  type MembershipHighlightItem,
} from "./membership-copy";

const STRIPE_BILLING_PORTAL_URL =
  process.env.NEXT_PUBLIC_STRIPE_BILLING_PORTAL_URL ??
  "https://billing.stripe.com/p/login/cNieVd5j90I9dOs2d3b3q00";

function HighlightIcon({ id }: { id: MembershipHighlightItem["id"] }) {
  switch (id) {
    case "access":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current" fill="none" strokeWidth="1.9" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path strokeLinecap="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 000 18M12 3a14.5 14.5 0 010 18" />
        </svg>
      );
    case "recognition":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M19 3A2 2 0 0121 5v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      );
    case "receipts":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current" fill="none" strokeWidth="1.9" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path strokeLinecap="round" d="M8 9h8M8 13h8M8 17h5" />
        </svg>
      );
    case "governance":
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current" fill="none" strokeWidth="1.9" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v6c0 4.5-3 7.9-7 9-4-1.1-7-4.5-7-9V6l7-3z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
        </svg>
      );
  }
}

function DisclosureChevron() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="w-4 h-4 stroke-current disclosure-chevron text-calm-blue-500"
      fill="none"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 8l4 4 4-4" />
    </svg>
  );
}

export default function AssociateMembershipPage({ lang }: { lang: Lang }) {
  const [previewName, setPreviewName] = useState("");
  const [previewPublish, setPreviewPublish] = useState(false);
  const [previewKind, setPreviewKind] = useState<MemberKind>("individual");
  const sepaTrackedRef = useRef(false);

  const proofStats = getMembershipProofStats(lang);
  const highlights = getMembershipHighlights(lang);
  const faqs = getMembershipFaqs(lang);
  const patronTitle = getPatronTitle(lang);

  const isOrgPreview = previewKind === "organization";
  const displayPreviewName =
    previewName.trim() ||
    (isOrgPreview
      ? l(lang, "Nordisk Care Group", "Groupe Nordisk Care", "Nordisk Care GmbH", "Nordisk Care S.A.")
      : l(lang, "Dr. Claire Martin", "Dr Claire Martin", "Dr. Claire Martin", "Dr. Claire Martin"));

  return (
    <>
      <Header lang={lang} />

      <main
        id="main-content"
        className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 relative z-10"
      >
        <MembershipSuccessKit lang={lang} />

        {/* SECTION 1: Above-the-fold Value, Visual Deliverables Preview & Enrollment Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start no-print">
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-3">
              <span className="badge badge-build">
                {l(
                  lang,
                  `Registered Nonprofit Organization · Founding Patrons ${FOUNDING_COHORT_YEARS}`,
                  `Association à but non lucratif · Mécènes fondateurs ${FOUNDING_COHORT_YEARS}`,
                  `Gemeinnützige Organisation · Gründungsförderer ${FOUNDING_COHORT_YEARS}`,
                  `Gemeinnëtzeg Organisatioun · Grënnungsmäzen ${FOUNDING_COHORT_YEARS}`,
                )}
              </span>

              <h1
                className="text-4xl sm:text-5xl font-semibold tracking-tight text-balance"
                style={headlineStyle}
              >
                {l(
                  lang,
                  "Become a Founding Patron of Clarvia",
                  "Devenir mécène fondateur de Clarvia",
                  "Gründungsförderer von Clarvia werden",
                  "Grënnungsmäzen vu Clarvia ginn",
                )}
              </h1>

              <p className="text-lg text-calm-blue-700 leading-relaxed font-medium text-pretty">
                {l(
                  lang,
                  `Keep 1,000+ official-source serious-illness and bereavement guides free and ad-free across 196 countries: €${ASSOCIATE_MONTHLY_EUR}/month or €${ASSOCIATE_ANNUAL_EUR}/year for individuals and organisations.`,
                  `Gardez plus de 1 000 guides vérifiés sur la maladie grave et le deuil gratuits et sans publicité dans 196 pays : ${ASSOCIATE_MONTHLY_EUR} €/mois ou ${ASSOCIATE_ANNUAL_EUR} €/an pour particuliers et organisations.`,
                  `Halten Sie über 1.000 amtlich belegte Leitfäden bei schwerer Krankheit und im Trauerfall in 196 Ländern kostenlos und werbefrei: ${ASSOCIATE_MONTHLY_EUR} €/Monat oder ${ASSOCIATE_ANNUAL_EUR} €/Jahr für Privatpersonen und Unternehmen.`,
                  `Haalt iwwer 1.000 offiziell beleet Guiden bei schwéierer Krankheet an am Trauerfall an 196 Länner gratis an ouni Reklamm: ${ASSOCIATE_MONTHLY_EUR} €/Mount oder ${ASSOCIATE_ANNUAL_EUR} €/Joer fir Privatpersounen an Entreprisen.`,
                )}
              </p>

              {/* Compact Factual Proof Strip */}
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {proofStats.map((stat) => (
                  <div
                    key={stat.value}
                    className="rounded-xl bg-white/75 border border-calm-blue-200/80 px-3 py-2.5 flex flex-col-reverse justify-end"
                  >
                    <dt className="text-[11px] text-calm-blue-600 leading-snug mt-0.5">
                      {stat.label}
                    </dt>
                    <dd className="text-base font-semibold text-calm-blue-800 leading-tight">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* 4 Crisp Highlights (Compact 2x2 Grid so previews stay above the fold) */}
            <ul
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              aria-label={l(lang, "What is included", "Ce qui est inclus", "Was enthalten ist", "Wat abegraff ass")}
            >
              {highlights.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-2.5 rounded-xl bg-white/75 border border-white/85 px-3 py-2.5"
                >
                  <div className="w-7 h-7 rounded-full bg-calm-blue-50 border border-calm-blue-200 text-calm-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                    <HighlightIcon id={item.id} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-calm-blue-800 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-calm-blue-600 leading-snug mt-0.5 text-pretty">
                      {item.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            {/* 2 Visual Previews of Instant Deliverables */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-calm-blue-600">
                {l(
                  lang,
                  "Preview what unlocks after checkout",
                  "Aperçu de ce que vous recevez immédiatement",
                  "Vorschau Ihrer sofortigen Unterlagen",
                  "Virschau vun deem wat direkt fräigeschalt gëtt",
                )}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Preview 1: Watermarked Sample Admission Certificate */}
                <div className="relative overflow-hidden rounded-2xl border border-calm-blue-200 bg-white/90 p-4 shadow-sm">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center"
                  >
                    <span className="-rotate-12 text-3xl font-bold tracking-widest uppercase text-calm-blue-300/35">
                      {l(lang, "SAMPLE", "EXEMPLE", "MUSTER", "BEISPILL")}
                    </span>
                  </div>
                  <div className="relative z-10 space-y-2">
                    <div className="flex items-center justify-between border-b border-calm-blue-100 pb-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-calm-lilac-600">
                        {l(
                          lang,
                          "Admission Certificate PDF",
                          "Certificat d'admission PDF",
                          "Aufnahmebestätigung PDF",
                          "Opnam-Zertifikat PDF",
                        )}
                      </span>
                      <span className="text-[10px] font-semibold text-calm-blue-500">
                        {FOUNDING_COHORT_YEARS}
                      </span>
                    </div>
                    <p
                      className="text-base font-semibold text-calm-blue-900 truncate"
                      style={{ fontFamily: headlineStyle.fontFamily }}
                    >
                      {displayPreviewName}
                    </p>
                    <p className="text-[11px] text-calm-blue-700 leading-snug">
                      {`${patronTitle} · Clarvia`}
                    </p>
                    <p className="text-[10px] text-calm-blue-500 leading-snug pt-1 border-t border-calm-blue-100">
                      {l(
                        lang,
                        "Non-voting statutory admission (Articles 7-8) · Instant print/PDF",
                        "Admission statutaire sans droit de vote (art. 7-8) · PDF immédiat",
                        "Stimmrechtslose Satzungsaufnahme (Art. 7-8) · Sofort als PDF",
                        "Statutaresch Opnam ouni Stëmmrecht (Art. 7-8) · Direkt als PDF",
                      )}
                    </p>
                  </div>
                </div>

                {/* Preview 2: Sample LinkedIn Affiliation & President Welcome */}
                <div className="rounded-2xl border border-calm-blue-200 bg-white/90 p-4 shadow-sm flex flex-col justify-between space-y-2.5">
                  <div className="flex items-center justify-between border-b border-calm-blue-100 pb-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-calm-blue-700">
                      {l(
                        lang,
                        "LinkedIn Title & President Welcome",
                        "Titre LinkedIn et mot d'accueil",
                        "LinkedIn-Titel & Begrüßung",
                        "LinkedIn-Titel & Begréissung",
                      )}
                    </span>
                    <span className="inline-flex items-center text-calm-blue-700" aria-hidden="true">
                      <HighlightIcon id="recognition" />
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-calm-blue-900 leading-snug">
                      {`${patronTitle} · Clarvia`}
                    </p>
                    <p className="text-[11px] text-calm-blue-600 leading-snug text-pretty">
                      {l(
                        lang,
                        `"Thank you and welcome to ${displayPreviewName} as a ${patronTitle} helping keep Clarvia free across 196 countries."`,
                        `« Merci et bienvenue à ${displayPreviewName} comme ${patronTitle} pour garder Clarvia gratuit dans 196 pays. »`,
                        `„Vielen Dank und willkommen ${displayPreviewName} als ${patronTitle} für kostenlose Hilfe in 196 Ländern.“`,
                        `„Merci a wëllkomm un ${displayPreviewName} als ${patronTitle} fir gratis Hëllef an 196 Länner.“`,
                      )}
                    </p>
                  </div>
                  <p className="text-[10px] text-calm-blue-500 pt-1 border-t border-calm-blue-100">
                    {l(
                      lang,
                      "Copy-ready profile credential + optional President welcome post",
                      "Mention prête à copier + accueil facultatif par le président",
                      "Kopierfertiger Eintrag + optionaler Begrüßungsbeitrag",
                      "Prett fir ze kopéieren + op Wonsch Begréissungspost",
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Sticky Enrollment Card & SEPA Bank Transfer */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-8">
            <div className="glass-panel p-6 border border-white/85 shadow-lg">
              <h2
                id="membership-form-heading"
                className="text-xl font-semibold text-calm-blue-800 mb-1 text-balance"
                style={{ fontFamily: headlineStyle.fontFamily }}
              >
                {l(
                  lang,
                  "Join Clarvia's Founding Patrons",
                  "Rejoindre les mécènes fondateurs",
                  "Gründungsförderer werden",
                  "Grënnungsmäzen ginn",
                )}
              </h2>
              <p className="text-xs text-calm-blue-600 mb-4">
                {l(
                  lang,
                  "Individuals & organisations · Instant online admission",
                  "Particuliers et organisations · Admission immédiate",
                  "Privatpersonen & Unternehmen · Sofortige Aufnahme",
                  "Privatpersounen & Entreprisen · Direkt Opnam",
                )}
              </p>

              <MembershipForm
                lang={lang}
                onNameChange={setPreviewName}
                onPublishChange={setPreviewPublish}
                onMemberKindChange={setPreviewKind}
              />

              <div className="mt-4 pt-3 border-t border-calm-blue-100/70 text-center">
                <p className="text-xs text-calm-blue-600">
                  {l(
                    lang,
                    "Already a Founding Patron?",
                    "Déjà mécène fondateur ?",
                    "Bereits Förderer?",
                    "Schonn Mäzen?",
                  )}{" "}
                  <a
                    href={STRIPE_BILLING_PORTAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-calm-lilac-600 hover:text-calm-blue-800 underline underline-offset-2 font-medium"
                  >
                    {l(
                      lang,
                      "Manage plan",
                      "Gérer mon soutien",
                      "Förderung verwalten",
                      "Mäzenat verwalten",
                    )}
                  </a>
                </p>
              </div>
            </div>

            <details
              className="glass-panel p-4 border border-white/65"
              onToggle={(e) => {
                if (e.currentTarget.open && !sepaTrackedRef.current) {
                  sepaTrackedRef.current = true;
                  trackMembershipSepaExpand({
                    value: ASSOCIATE_ANNUAL_EUR,
                    currency: "EUR",
                    language: adsLanguageCode(lang),
                  });
                }
              }}
            >
              <summary className="disclosure-summary text-sm font-medium text-calm-blue-700 hover:text-calm-blue-900">
                <DisclosureChevron />
                <span>
                  {l(
                    lang,
                    "Prefer annual SEPA bank transfer (€480)?",
                    "Vous préférez un virement SEPA annuel (480 €) ?",
                    "Lieber per jährlicher SEPA-Überweisung (480 €)?",
                    "Léiwer per jährlecher SEPA-Iwwerweisung (480 €)?",
                  )}
                </span>
              </summary>

              <div className="mt-3 pt-3 border-t border-calm-blue-100/60 text-left">
                <BankTransferDetails
                  lang={lang}
                  reference="CLARVIA-MEMBER"
                  showComfortNote
                  referenceNote={l(
                    lang,
                    "Use CLARVIA-MEMBER as the reference and send us your LinkedIn URL via the Contact form if you want to be listed publicly.",
                    "Indiquez CLARVIA-MEMBER en référence et envoyez-nous votre URL LinkedIn via le formulaire de contact si vous souhaitez être publié(e).",
                    "Geben Sie CLARVIA-MEMBER als Referenz an und senden Sie uns über das Kontaktformular Ihre LinkedIn-URL, falls Sie öffentlich genannt werden möchten.",
                    "Gitt CLARVIA-MEMBER als Referenz un a schéckt eis iwwer de Kontaktformulaire Är LinkedIn-URL, wann Dir ëffentlech genannt wëllt ginn.",
                  )}
                />
              </div>
            </details>

            <div className="text-center px-2">
              <p className="text-xs text-calm-blue-600 leading-relaxed">
                {l(
                  lang,
                  "Prefer a one-time gift?",
                  "Vous préférez un don ponctuel ?",
                  "Lieber einmalig unterstützen?",
                  "Léiwer eng Kéier spenden?",
                )}{" "}
                <Link
                  href={`/${lang}/support`}
                  className="text-calm-blue-700 hover:text-calm-blue-900 font-medium underline underline-offset-2"
                >
                  {l(
                    lang,
                    "Make a custom gift on our Support page →",
                    "Faire un don libre sur la page Soutenir →",
                    "Freie Einzelspende auf unserer Spendenseite →",
                    "Fräien Don op eiser Spendesäit →",
                  )}
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 2: Stewardship, Early Mission Supporters & Founding Patrons */}
        <CohortShowcase
          lang={lang}
          previewName={previewName}
          previewPublish={previewPublish}
          previewKind={previewKind}
        />

        {/* SECTION 3: Short Plain-English FAQ + TrustStrip */}
        <section
          aria-labelledby="membership-faq-heading"
          className="mt-14 pt-12 border-t border-calm-blue-200/50 no-print"
        >
          <h2
            id="membership-faq-heading"
            className="text-2xl font-semibold text-calm-blue-800 mb-6 text-balance"
            style={{ fontFamily: headlineStyle.fontFamily }}
          >
            {l(
              lang,
              "Frequently asked questions",
              "Questions fréquentes",
              "Häufig gestellte Fragen",
              "Dacks gestallte Froen",
            )}
          </h2>

          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="glass-panel p-5 border border-white/75"
              >
                <summary className="disclosure-summary text-base font-semibold text-calm-blue-800">
                  <DisclosureChevron />
                  <span>{faq.question}</span>
                </summary>
                <p className="mt-3 pl-6 text-sm text-calm-blue-600 leading-relaxed text-pretty">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <div className="mt-14 no-print">
          <TrustStrip lang={lang} />
        </div>
      </main>

      <FooterSection lang={lang} />
    </>
  );
}
