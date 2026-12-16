"use client";

import { useEffect, useId, useState, Suspense } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { headlineStyle } from "@/app/[lang]/data";
import { CLARVIA_LINKEDIN_URL } from "@/components/LinkedInLink";
import {
  classifyMembershipSessionResponse,
  FOUNDING_COHORT_YEARS,
  PATRON_PENDING_NAME_STORAGE_KEY,
} from "@/content/associate-members";
import { trackMembershipComplete } from "@/lib/analytics";
import { type Lang, l } from "@/lib/i18n";
import { getPatronTitle } from "./membership-copy";

export interface MembershipSuccessKitProps {
  lang: Lang;
}

type VerificationViewState =
  | { status: "idle" }
  | { status: "verifying" }
  | { status: "pending_settlement" }
  | { status: "paid"; admittedDate: string };

function MembershipSuccessKitInner({ lang }: MembershipSuccessKitProps) {
  const searchParams = useSearchParams();
  const certNameInputId = useId();
  const joined = searchParams.get("joined") === "true";
  const sessionId = searchParams.get("session_id")?.trim() || null;

  const [viewState, setViewState] = useState<VerificationViewState>({
    status: "idle",
  });
  const [certificateName, setCertificateName] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!joined || !sessionId) {
      setViewState({ status: "idle" });
      return;
    }

    let isMounted = true;
    setViewState({ status: "verifying" });

    const trackingKey = `clarvia-donation-tracked-${sessionId}`;

    fetch(`/api/donate?session_id=${encodeURIComponent(sessionId)}`)
      .then(async (res) => {
        const body = res.ok ? await res.json() : null;
        return classifyMembershipSessionResponse(res.ok, body);
      })
      .then((outcome) => {
        if (!isMounted) return;

        if (outcome.kind === "paid") {
          setViewState({
            status: "paid",
            admittedDate: outcome.admittedDate,
          });

          try {
            const pendingName = sessionStorage
              .getItem(PATRON_PENDING_NAME_STORAGE_KEY)
              ?.trim();
            if (pendingName) {
              setCertificateName((prev) => prev || pendingName);
              sessionStorage.removeItem(PATRON_PENDING_NAME_STORAGE_KEY);
            }
          } catch {
            // Ignore private-mode storage restrictions
          }

          let alreadyTracked = false;
          try {
            alreadyTracked = Boolean(localStorage.getItem(trackingKey));
          } catch {
            alreadyTracked = false;
          }

          if (!alreadyTracked) {
            trackMembershipComplete({
              value: outcome.amount,
              currency: outcome.currency,
              transaction_id: sessionId,
            });
            try {
              localStorage.setItem(trackingKey, "true");
            } catch {
              // Ignore private-mode storage restrictions
            }
          }
          return;
        }

        if (outcome.kind === "pending_settlement") {
          setViewState({ status: "pending_settlement" });
          return;
        }

        setViewState({ status: "idle" });
      })
      .catch((err) => {
        console.error("Membership verification error:", err);
        if (isMounted) {
          setViewState({ status: "idle" });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [joined, sessionId]);

  if (!joined || !sessionId || viewState.status === "idle") {
    return null;
  }

  if (viewState.status === "verifying") {
    return (
      <div
        role="status"
        className="mb-10 glass-panel p-5 border border-calm-blue-200 text-center text-sm text-calm-blue-700 no-print"
      >
        {l(
          lang,
          "Verifying your Founding Patron confirmation with Stripe...",
          "Vérification de votre confirmation auprès de Stripe...",
          "Ihre Bestätigung wird bei Stripe geprüft...",
          "Är Bestätegung gëtt bei Stripe iwwerpréift...",
        )}
      </div>
    );
  }

  if (viewState.status === "pending_settlement") {
    return (
      <div
        role="status"
        className="mb-10 glass-panel p-6 border border-calm-blue-300 bg-white/90 text-sm text-calm-blue-700 space-y-2 no-print"
      >
        <p className="font-semibold text-calm-blue-800">
          {l(
            lang,
            "Founding Patron registration received: awaiting payment settlement",
            "Enregistrement de mécène fondateur reçu : en attente de règlement bancaire",
            "Registrierung als Gründungsförderer eingegangen: Zahlungsausgleich ausstehend",
            "Registréierung als Grënnungsmäzen eragaangen: Bezuelung gëtt nach ofgewéckelt",
          )}
        </p>
        <p className="text-pretty">
          {l(
            lang,
            "Thank you. Stripe has recorded your mandate and will issue your invoice and confirmation once the bank transfer clears.",
            "Merci. Stripe a bien enregistré votre mandat et vous adressera votre facture et confirmation dès réception du règlement.",
            "Vielen Dank. Stripe hat Ihr Mandat erfasst und sendet Ihre Rechnung und Bestätigung, sobald die Zahlung abgeschlossen ist.",
            "Merci. Stripe huet Äert Mandat registréiert a schéckt Är Rechnung a Bestätegung, soubal d'Bezuelung ofgeschloss ass.",
          )}
        </p>
      </div>
    );
  }

  async function copySnippet(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Ignore clipboard failures
    }
  }

  const patronTitle = getPatronTitle(lang);
  const linkedinRoleTitle = `${patronTitle} · Clarvia (${FOUNDING_COHORT_YEARS})`;

  const linkedinProfileBio = l(
    lang,
    "Founding Patron of Clarvia, an independent nonprofit organization providing 1,000+ free, official-source serious-illness and bereavement guides across 196 countries and 14 languages (https://clarvia.org).",
    "Mécène fondateur de Clarvia, association à but non lucratif indépendante mettant à disposition plus de 1 000 guides gratuits et sourcés dans 196 pays et 14 langues (https://clarvia.org).",
    "Gründungsförderer von Clarvia, einer unabhängigen gemeinnützigen Organisation mit über 1.000 kostenlosen, amtlich belegten Leitfäden in 196 Ländern und 14 Sprachen (https://clarvia.org).",
    "Grënnungsmäzen vu Clarvia, enger onofhängeger gemeinnëtzeger Organisatioun mat iwwer 1.000 gratis, op offiziellen Quelle baséierte Guiden an 196 Länner a 14 Sproochen (https://clarvia.org).",
  );

  const postDraftOne = l(
    lang,
    "When a family faces serious illness or bereavement, especially across borders and languages, administrative deadlines start immediately.\n\nWe have joined Clarvia as a Founding Patron to help keep its 1,000+ official-source guide library across 196 countries 100% free and ad-free for families worldwide: https://clarvia.org/en/membership",
    "Lorsqu'une famille fait face à la maladie grave ou au décès d'un proche, en particulier entre plusieurs pays ou langues, les démarches administratives s'imposent immédiatement.\n\nNous avons rejoint Clarvia en tant que mécène fondateur pour contribuer à maintenir ses plus de 1 000 guides couvrant 196 pays 100 % gratuits et sans publicité : https://clarvia.org/fr/membership",
    "Wenn eine Familie mit schwerer Krankheit oder einem Todesfall konfrontiert wird, besonders über Ländergrenzen hinweg, beginnen behördliche Fristen sofort.\n\nWir unterstützen Clarvia als Gründungsförderer, damit über 1.000 amtlich belegte Leitfäden in 196 Ländern dauerhaft kostenlos und werbefrei für alle Familien bleiben: https://clarvia.org/de/membership",
    "Wann eng Famill mat schwéierer Krankheet oder engem Doudesfall konfrontéiert gëtt, besonnesch iwwer Landesgrenzen ewech, fänken déi administrativ Fristen direkt un.\n\nMir ënnerstëtze Clarvia als Grënnungsmäzen, fir ze hëllefen, iwwer 1.000 Guiden an 196 Länner fir all Famill gratis ze halen: https://clarvia.org/lu/membership",
  );

  const displayMemberName =
    certificateName.trim() ||
    l(
      lang,
      "Admitted Founding Patron",
      "Mécène fondateur admis",
      "Aufgenommener Gründungsförderer",
      "Opgeholle Grënnungsmäzen",
    );

  return (
    <section
      aria-labelledby="welcome-member-heading"
      className="mb-12 space-y-6"
    >
      {/* Confirmation Banner */}
      <div className="glass-panel p-6 sm:p-8 border-2 border-green-300 bg-white/90 no-print">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-green-100 text-green-900 border border-green-300 mb-3">
          {l(
            lang,
            "Admission Confirmed · Clarvia Non-Profit",
            "Admission confirmée · Clarvia",
            "Aufnahme bestätigt · Clarvia Non-Profit",
            "Opnam bestätegt · Clarvia Non-Profit",
          )}
        </span>
        <h2
          id="welcome-member-heading"
          className="text-2xl sm:text-3xl font-semibold text-calm-blue-800 mb-2 text-balance"
          style={headlineStyle}
        >
          {l(
            lang,
            "Welcome as a Founding Patron of Clarvia",
            "Bienvenue parmi les mécènes fondateurs de Clarvia",
            "Willkommen als Gründungsförderer von Clarvia",
            "Wëllkomm als Grënnungsmäzen vu Clarvia",
          )}
        </h2>
        <p className="text-sm sm:text-base text-calm-blue-600 leading-relaxed text-pretty">
          {l(
            lang,
            "Thank you for keeping Clarvia free for families worldwide. Stripe has emailed your invoice and receipt; if you opted in to public recognition, your card will go live and Clarvia's President will share a personal thank-you and welcome on LinkedIn within 1 to 2 business days.",
            "Merci de garder Clarvia gratuit dans le monde entier. Stripe vous a envoyé votre facture et reçu ; si vous avez choisi la mention publique, votre carte sera mise en ligne et le président de Clarvia vous adressera un mot de bienvenue sur LinkedIn sous 1 à 2 jours ouvrés.",
            "Vielen Dank für Ihre Unterstützung. Stripe hat Ihnen Rechnung und Beleg per E-Mail gesendet; bei aktivierter öffentlicher Nennung erscheint Ihre Karte innerhalb von 1 bis 2 Werktagen und Clarvias Präsident begrüßt Sie persönlich auf LinkedIn.",
            "Merci fir Är Ënnerstëtzung. Stripe huet Iech Är Rechnung a Quittung per E-Mail geschéckt; wann Dir d'ëffentlech Ernimmung gewielt hutt, geet Är Kaart bannent 1 bis 2 Aarbechtsdeeg online an de President begréisst Iech perséinlech op LinkedIn.",
          )}
        </p>

        {/* Patron LinkedIn Kit */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="rounded-xl border border-calm-blue-200 bg-calm-blue-50/60 p-4 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-calm-blue-800 mb-1">
                {l(
                  lang,
                  "1. LinkedIn Title (Personal or Company)",
                  "1. Mention LinkedIn (profil personnel ou entreprise)",
                  "1. LinkedIn-Eintrag (Person oder Unternehmen)",
                  "1. LinkedIn-Andrag (Persoun oder Entreprise)",
                )}
              </h3>
              <p className="text-xs text-calm-blue-600 mb-2">
                {l(
                  lang,
                  "Ready to copy for your profile, company page, or designated contact:",
                  "Prêt à copier sur votre profil, page entreprise ou contact désigné :",
                  "Zum Kopieren für Ihr Profil, Ihre Unternehmensseite oder Kontaktperson:",
                  "Prett fir op Äre Profil, Är Firmesäit oder eng Kontaktpersoun:",
                )}
              </p>
              <div className="rounded-lg bg-white border border-calm-blue-200/80 p-2.5 text-xs text-calm-blue-700 space-y-1">
                <p className="font-semibold">{linkedinRoleTitle}</p>
                <p className="text-[11px] text-calm-blue-600 leading-snug">
                  {linkedinProfileBio}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  copySnippet(
                    `${linkedinRoleTitle}\n\n${linkedinProfileBio}`,
                    "credential",
                  )
                }
                className="btn-secondary text-xs px-3.5 py-2 min-h-11"
              >
                {copiedKey === "credential"
                  ? l(lang, "Copied!", "Copié !", "Kopiert!", "Kopéiert!")
                  : l(
                      lang,
                      "Copy LinkedIn credential",
                      "Copier la mention LinkedIn",
                      "LinkedIn-Text kopieren",
                      "LinkedIn-Text kopéieren",
                    )}
              </button>
              <a
                href={CLARVIA_LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-calm-blue-700 hover:text-calm-blue-900 underline underline-offset-2 px-2 py-1"
              >
                {l(
                  lang,
                  "Clarvia LinkedIn page ↗",
                  "Page LinkedIn Clarvia ↗",
                  "Clarvia LinkedIn-Seite ↗",
                  "Clarvia LinkedIn-Säit ↗",
                )}
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-calm-blue-200 bg-calm-blue-50/60 p-4 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-calm-blue-800 mb-1">
                {l(
                  lang,
                  "2. Share With Your Network (Optional Draft)",
                  "2. Partager avec votre réseau (texte prêt à publier)",
                  "2. Im eigenen Netzwerk teilen (Textvorlage)",
                  "2. An Ärem Netzwierk deelen (Textvirschau)",
                )}
              </h3>
              <p className="text-[11px] text-calm-blue-600 whitespace-pre-line bg-white border border-calm-blue-200/80 rounded-lg p-2.5 leading-relaxed">
                {postDraftOne}
              </p>
            </div>
            <div className="mt-3">
              <button
                type="button"
                onClick={() => copySnippet(postDraftOne, "post")}
                className="btn-secondary text-xs px-3.5 py-2 min-h-11"
              >
                {copiedKey === "post"
                  ? l(lang, "Copied!", "Copié !", "Kopiert!", "Kopéiert!")
                  : l(
                      lang,
                      "Copy post text",
                      "Copier le message",
                      "Beitragstext kopieren",
                      "Post-Text kopéieren",
                    )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Official Certificate of Admission */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3 no-print">
          <div className="flex-grow max-w-sm">
            <label
              htmlFor={certNameInputId}
              className="block text-xs font-semibold text-calm-blue-700 mb-1"
            >
              {l(
                lang,
                "Patron or company name on your Admission Certificate",
                "Nom du mécène ou de l'entreprise sur le certificat",
                "Name oder Unternehmen auf dem Zertifikat",
                "Numm vum Mäzen oder der Entreprise um Zertifikat",
              )}
            </label>
            <input
              id={certNameInputId}
              type="text"
              autoComplete="name"
              placeholder={l(
                lang,
                "e.g. Dr. Claire Martin / Nordisk Care",
                "ex. Dr Claire Martin / Nordisk Care",
                "z. B. Dr. Claire Martin / Nordisk Care GmbH",
                "z. B. Dr. Claire Martin / Nordisk Care S.A.",
              )}
              value={certificateName}
              onChange={(e) => setCertificateName(e.target.value)}
              maxLength={120}
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-calm-blue-300 bg-white text-base text-calm-blue-800"
            />
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary text-sm px-5 py-2.5 min-h-11"
          >
            {l(
              lang,
              "Print / Save Certificate as PDF",
              "Imprimer / Enregistrer le certificat en PDF",
              "Zertifikat drucken / als PDF speichern",
              "Zertifikat drécken / als PDF späicheren",
            )}
          </button>
        </div>

        <div className="membership-certificate-print glass-panel p-8 sm:p-10 border-2 border-calm-blue-300 bg-white">
          <div className="flex items-center justify-between border-b border-calm-blue-200 pb-4 mb-6">
            <Image
              src="/clarvia-logo.webp"
              alt="Clarvia"
              width={128}
              height={56}
              unoptimized
              className="h-11 w-auto object-contain"
            />
            <div className="text-right text-xs text-calm-blue-600">
              <p className="font-semibold text-calm-blue-800">CLARVIA</p>
              <p>
                {l(
                  lang,
                  "Registered Non-Profit Organisation",
                  "Association enregistrée à but non lucratif",
                  "Eingetragene gemeinnützige Non-Profit-Organisation",
                  "Registréiert Non-Profit-Organisatioun",
                )}
              </p>
              <p>clarvia.org</p>
            </div>
          </div>

          <p className="text-xs font-semibold uppercase tracking-widest text-calm-lilac-600 mb-2">
            {l(
              lang,
              `Certificate of Admission · ${patronTitle} (${FOUNDING_COHORT_YEARS})`,
              `Certificat d'admission · ${patronTitle} (${FOUNDING_COHORT_YEARS})`,
              `Aufnahmebestätigung · ${patronTitle} (${FOUNDING_COHORT_YEARS})`,
              `Opnambestätegung · ${patronTitle} (${FOUNDING_COHORT_YEARS})`,
            )}
          </p>
          <h3
            className="text-2xl sm:text-3xl font-semibold text-calm-blue-900 mb-4"
            style={{ fontFamily: headlineStyle.fontFamily }}
          >
            {displayMemberName}
          </h3>
          <p className="text-sm text-calm-blue-700 leading-relaxed mb-6">
            {l(
              lang,
              `is hereby admitted as a ${patronTitle} of Clarvia, supporting free, multilingual serious-illness and bereavement guidance for families across 196 countries.`,
              `est admis(e) en qualité de ${patronTitle} de Clarvia, en soutien à un accompagnement administratif gratuit et multilingue pour les familles dans 196 pays.`,
              `wird hiermit als ${patronTitle} von Clarvia aufgenommen, zur Unterstützung kostenloser, mehrsprachiger Orientierung für Familien in 196 Ländern.`,
              `gëtt heimat als ${patronTitle} vu Clarvia opgeholl, fir gratis méisproocheg Orientéierung fir Familljen an 196 Länner z'ënnerstëtzen.`,
            )}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-calm-blue-200 text-xs text-calm-blue-600">
            <div>
              <p>
                <span className="font-semibold text-calm-blue-800">
                  {l(
                    lang,
                    "Date of admission:",
                    "Date d'admission :",
                    "Aufnahmedatum:",
                    "Opnamdatum:",
                  )}
                </span>{" "}
                {viewState.admittedDate}
              </p>
              <p className="mt-1">
                {l(
                  lang,
                  "Recorded in the statutory register as a non-voting Contributing Associate Member pursuant to Articles 7 and 8 of the Articles of Association (zero fiduciary liability).",
                  "Inscrit au registre statutaire en qualité de membre adhérent cotisant sans droit de vote conformément aux articles 7 et 8 des statuts (sans responsabilité).",
                  "Satzungsgemäß erfasst als beitragendes stimmrechtsloses assoziiertes Mitglied gemäß Artikel 7 und 8 der Satzung (ohne Haftung).",
                  "Statutaresch erfaasst als bäidroenden assoziéierte Member ouni Stëmmrecht geméiss Artikel 7 an 8 vun de Statuten (ouni Haftung).",
                )}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="font-semibold text-calm-blue-800">Tommi Lindfors</p>
              <p>
                {l(
                  lang,
                  "President & Co-Founder, Clarvia",
                  "Président et cofondateur, Clarvia",
                  "Präsident & Mitgründer, Clarvia",
                  "President & Matgrënner, Clarvia",
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function MembershipSuccessKit(props: MembershipSuccessKitProps) {
  return (
    <Suspense fallback={null}>
      <MembershipSuccessKitInner {...props} />
    </Suspense>
  );
}
