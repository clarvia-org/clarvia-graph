"use client";

import { useEffect, useId, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  ASSOCIATE_ANNUAL_EUR,
  ASSOCIATE_MONTHLY_EUR,
  normalizeLinkedInProfileUrl,
  PATRON_PENDING_NAME_STORAGE_KEY,
  type MemberKind,
} from "@/content/associate-members";
import {
  trackBeginCheckout,
  trackMembershipFormInteract,
} from "@/lib/analytics";
import { type Lang, adsLanguageCode, l } from "@/lib/i18n";

export interface MembershipFormProps {
  lang: Lang;
  onNameChange?: (name: string) => void;
  onPublishChange?: (publish: boolean) => void;
  onMemberKindChange?: (kind: MemberKind) => void;
}

function parseInitialMemberKind(raw: string | null): MemberKind {
  const val = raw?.trim().toLowerCase();
  if (val === "org" || val === "organization" || val === "company") {
    return "organization";
  }
  return "individual";
}

function parseInitialFrequency(raw: string | null): "monthly" | "annual" {
  const val = raw?.trim().toLowerCase();
  if (val === "annual" || val === "year" || val === "yearly") {
    return "annual";
  }
  return "monthly";
}

function MembershipFormInner({
  lang,
  onNameChange,
  onPublishChange,
  onMemberKindChange,
}: MembershipFormProps) {
  const searchParams = useSearchParams();
  const baseId = useId();
  const nameId = `${baseId}-member-name`;
  const nameErrorId = `${baseId}-member-name-error`;
  const publishId = `${baseId}-publish`;
  const linkedinId = `${baseId}-linkedin`;
  const linkedinHintId = `${baseId}-linkedin-hint`;
  const linkedinErrorId = `${baseId}-linkedin-error`;

  const initialKind = parseInitialMemberKind(searchParams.get("type"));
  const initialFrequency = parseInitialFrequency(searchParams.get("billing"));

  const [memberKind, setMemberKind] = useState<MemberKind>(initialKind);
  const [frequency, setFrequency] = useState<"monthly" | "annual">(initialFrequency);
  const [memberName, setMemberName] = useState("");
  const [publishMember, setPublishMember] = useState(false);
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [nameEdited, setNameEdited] = useState(false);
  const [nameShowError, setNameShowError] = useState(false);
  const [linkedinEdited, setLinkedinEdited] = useState(false);
  const [linkedinShowError, setLinkedinShowError] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const nameRef = useRef<HTMLInputElement>(null);
  const linkedinRef = useRef<HTMLInputElement>(null);
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interactTrackedRef = useRef(false);

  const attribution = {
    source: searchParams.get("utm_source") || undefined,
    medium: searchParams.get("utm_medium") || undefined,
    campaign: searchParams.get("utm_campaign") || undefined,
    term: searchParams.get("utm_term") || undefined,
    content: searchParams.get("utm_content") || undefined,
    gclid: searchParams.get("gclid") || undefined,
  };

  useEffect(() => {
    if (initialKind === "organization") {
      onMemberKindChange?.("organization");
    }
  }, [initialKind, onMemberKindChange]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        setIsProcessing(false);
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (announceTimerRef.current) {
        clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  function trackInteractOnce(
    field: "member_kind" | "billing_frequency",
    value: string,
  ) {
    if (interactTrackedRef.current) return;
    interactTrackedRef.current = true;
    trackMembershipFormInteract({
      field,
      value,
      language: adsLanguageCode(lang),
    });
  }

  const isOrg = memberKind === "organization";
  const isNameValid =
    memberName.trim().length >= 2 && memberName.trim().length <= 120;
  const trimmedLinkedinUrl = linkedinUrl.trim();
  const normalizedLinkedIn = trimmedLinkedinUrl
    ? normalizeLinkedInProfileUrl(trimmedLinkedinUrl)
    : null;
  const isLinkedinValid =
    !publishMember || !trimmedLinkedinUrl || normalizedLinkedIn !== null;

  const errorLabelWord = l(lang, "Error", "Erreur", "Fehler", "Feeler");
  const nameErrorText = isOrg
    ? l(
        lang,
        "Please enter the company name or designated contact (2 to 120 characters).",
        "Veuillez saisir le nom de l'entreprise ou du contact désigné (2 à 120 caractères).",
        "Bitte geben Sie den Unternehmensnamen oder die Kontaktperson (2 bis 120 Zeichen) ein.",
        "Gitt wgl. den Numm vun der Entreprise oder der Kontaktpersoun (2 bis 120 Zeechen) un.",
      )
    : l(
        lang,
        "Please enter your full name (2 to 120 characters).",
        "Veuillez saisir votre nom complet (2 à 120 caractères).",
        "Bitte geben Sie Ihren vollständigen Namen (2 bis 120 Zeichen) ein.",
        "Gitt wgl. Äre ganzen Numm (2 bis 120 Zeechen) un.",
      );
  const linkedinErrorText = l(
    lang,
    "Enter a LinkedIn URL in the format https://www.linkedin.com/in/name or https://www.linkedin.com/company/name.",
    "Saisissez une URL LinkedIn au format https://www.linkedin.com/in/nom ou https://www.linkedin.com/company/nom.",
    "Geben Sie eine LinkedIn-URL im Format https://www.linkedin.com/in/name oder https://www.linkedin.com/company/name ein.",
    "Gitt eng LinkedIn-URL am Format https://www.linkedin.com/in/numm oder https://www.linkedin.com/company/numm un.",
  );

  function schedulePoliteAnnouncement(message: string) {
    if (announceTimerRef.current) {
      clearTimeout(announceTimerRef.current);
    }
    setLiveAnnouncement("");
    announceTimerRef.current = setTimeout(() => {
      setLiveAnnouncement(`${errorLabelWord}: ${message}`);
    }, 500);
  }

  function clearPoliteAnnouncement() {
    if (announceTimerRef.current) {
      clearTimeout(announceTimerRef.current);
    }
    setLiveAnnouncement("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);

    const nameFail = !isNameValid;
    setNameShowError(nameFail);

    if (nameFail) {
      clearPoliteAnnouncement();
      nameRef.current?.focus();
      return;
    }

    const amount =
      frequency === "annual" ? ASSOCIATE_ANNUAL_EUR : ASSOCIATE_MONTHLY_EUR;
    setIsProcessing(true);

    try {
      const res = await fetch("/api/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          program: "associate_membership",
          memberKind,
          type: frequency,
          lang,
          memberName: memberName.trim(),
          publishMember,
          linkedinWelcome: publishMember,
          linkedinUrl: publishMember ? normalizedLinkedIn : undefined,
          consentTextVersion: "founding-patron-v3",
          landingVariant: "membership",
          attribution,
        }),
      });

      const data = await res.json();
      if (res.ok && data.url) {
        try {
          sessionStorage.setItem(
            PATRON_PENDING_NAME_STORAGE_KEY,
            memberName.trim(),
          );
        } catch {
          // Ignore storage restrictions
        }

        await trackBeginCheckout({
          value: amount,
          currency: "EUR",
          frequency,
          landing_variant: "membership",
          item_category: "associate_membership",
        });

        window.location.href = data.url;
        return;
      }

      setServerError(
        data.error ||
          l(
            lang,
            "Something went wrong creating your session. Please try bank transfer below.",
            "Une erreur est survenue lors de la création de votre session. Veuillez utiliser le virement bancaire ci-dessous.",
            "Beim Erstellen Ihrer Zahlungssitzung ist ein Fehler aufgetreten. Bitte nutzen Sie die Banküberweisung unten.",
            "Eppes ass schifgaangen. Probéiert wgl. d'Bankiwwerweisung ënnen.",
          ),
      );
      setIsProcessing(false);
    } catch {
      setServerError(
        l(
          lang,
          "Could not connect to the payment service. Please try bank transfer below.",
          "Impossible de se connecter au service de paiement. Veuillez utiliser le virement bancaire ci-dessous.",
          "Die Verbindung zum Zahlungsdienst konnte nicht hergestellt werden. Bitte nutzen Sie die Banküberweisung unten.",
          "D'Verbindung mam Bezuelservice konnt net hiergestallt ginn. Probéiert wgl. d'Bankiwwerweisung ënnen.",
        ),
      );
      setIsProcessing(false);
    }
  }

  const nameInvalidActive = nameShowError && !isNameValid;
  const linkedinInvalidActive =
    publishMember && linkedinShowError && !isLinkedinValid;
  const displayAmount =
    frequency === "annual" ? ASSOCIATE_ANNUAL_EUR : ASSOCIATE_MONTHLY_EUR;

  return (
    <form
      method="POST"
      action="/api/donate"
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby="membership-form-heading"
      className="space-y-4"
    >
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {/* Member Kind Selector: Individual vs Company / Organisation */}
      <fieldset>
        <legend className="sr-only">
          {l(lang, "Supporter type", "Type de mécène", "Förderart", "Mäzenatentyp")}
        </legend>
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-calm-blue-100/70 border border-calm-blue-200/80">
          <div>
            <input
              type="radio"
              id={`${baseId}-kind-ind`}
              name="memberKind"
              value="individual"
              checked={memberKind === "individual"}
              onChange={() => {
                setMemberKind("individual");
                onMemberKindChange?.("individual");
                trackInteractOnce("member_kind", "individual");
              }}
              className="peer sr-only"
            />
            <label
              htmlFor={`${baseId}-kind-ind`}
              className="flex items-center justify-center min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold text-calm-blue-700 cursor-pointer select-none peer-checked:bg-white peer-checked:text-calm-blue-900 peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-calm-blue-500"
            >
              {l(lang, "Individual", "Particulier", "Einzelperson", "Privatpersoun")}
            </label>
          </div>
          <div>
            <input
              type="radio"
              id={`${baseId}-kind-org`}
              name="memberKind"
              value="organization"
              checked={memberKind === "organization"}
              onChange={() => {
                setMemberKind("organization");
                onMemberKindChange?.("organization");
                trackInteractOnce("member_kind", "organization");
              }}
              className="peer sr-only"
            />
            <label
              htmlFor={`${baseId}-kind-org`}
              className="flex items-center justify-center min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold text-calm-blue-700 cursor-pointer select-none peer-checked:bg-white peer-checked:text-calm-blue-900 peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-calm-blue-500"
            >
              {l(lang, "Company / Org", "Entreprise / Org.", "Unternehmen", "Entreprise")}
            </label>
          </div>
        </div>
      </fieldset>

      {/* Contribution frequency radio fieldset */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-calm-blue-600 mb-1">
          {l(
            lang,
            "Patron Contribution",
            "Cotisation de mécène",
            "Förderbeitrag",
            "Mäzene-Bäitrag",
          )}
        </legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="relative">
            <input
              type="radio"
              id={`${baseId}-freq-monthly`}
              name="frequency"
              value="monthly"
              checked={frequency === "monthly"}
              onChange={() => {
                setFrequency("monthly");
                trackInteractOnce("billing_frequency", "monthly");
              }}
              className="peer sr-only"
            />
            <label
              htmlFor={`${baseId}-freq-monthly`}
              className="flex flex-col justify-between min-h-14 p-3.5 rounded-xl border-2 border-calm-blue-200 bg-white/75 cursor-pointer select-none peer-checked:border-calm-blue-700 peer-checked:bg-white peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-calm-blue-500 peer-focus-visible:outline-offset-2"
            >
              <span className="text-base font-semibold text-calm-blue-800">
                {l(
                  lang,
                  `€${ASSOCIATE_MONTHLY_EUR} / month`,
                  `${ASSOCIATE_MONTHLY_EUR} € / mois`,
                  `${ASSOCIATE_MONTHLY_EUR} € / Monat`,
                  `${ASSOCIATE_MONTHLY_EUR} € / Mount`,
                )}
              </span>
              <span className="text-xs text-calm-blue-600 mt-0.5">
                {l(
                  lang,
                  "Monthly · Cancel anytime",
                  "Mensuel · Sans engagement",
                  "Monatlich kündbar",
                  "Monatlech · Kënnegbar",
                )}
              </span>
            </label>
          </div>

          <div className="relative">
            <input
              type="radio"
              id={`${baseId}-freq-annual`}
              name="frequency"
              value="annual"
              checked={frequency === "annual"}
              onChange={() => {
                setFrequency("annual");
                trackInteractOnce("billing_frequency", "annual");
              }}
              className="peer sr-only"
            />
            <label
              htmlFor={`${baseId}-freq-annual`}
              className="flex flex-col justify-between min-h-14 p-3.5 rounded-xl border-2 border-calm-blue-200 bg-white/75 cursor-pointer select-none peer-checked:border-calm-blue-700 peer-checked:bg-white peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-calm-blue-500 peer-focus-visible:outline-offset-2"
            >
              <span className="text-base font-semibold text-calm-blue-800">
                {l(
                  lang,
                  `€${ASSOCIATE_ANNUAL_EUR} / year`,
                  `${ASSOCIATE_ANNUAL_EUR} € / an`,
                  `${ASSOCIATE_ANNUAL_EUR} € / Jahr`,
                  `${ASSOCIATE_ANNUAL_EUR} € / Joer`,
                )}
              </span>
              <span className="text-xs text-calm-blue-600 mt-0.5">
                {l(
                  lang,
                  "Single annual invoice",
                  "Facture annuelle unique",
                  "Jährliche Rechnung",
                  "Eenzeg jährlech Rechnung",
                )}
              </span>
            </label>
          </div>
        </div>
      </fieldset>

      {/* Name or Company Name field */}
      <div className="space-y-1">
        <label
          htmlFor={nameId}
          className="block text-sm font-semibold text-calm-blue-800"
        >
          {isOrg
            ? l(
                lang,
                "Company name (or designated contact)",
                "Nom de l'entreprise (ou contact désigné)",
                "Unternehmensname (oder Kontaktperson)",
                "Numm vun der Entreprise (oder Kontaktpersoun)",
              )
            : l(
                lang,
                "Full name",
                "Nom complet",
                "Vollständiger Name",
                "Ganzen Numm",
              )}{" "}
          <span className="text-calm-blue-600 font-normal" aria-hidden="true">
            *
          </span>
        </label>
        <input
          ref={nameRef}
          type="text"
          id={nameId}
          name="memberName"
          autoComplete={isOrg ? "organization" : "name"}
          enterKeyHint="next"
          required
          minLength={2}
          maxLength={120}
          value={memberName}
          aria-invalid={nameInvalidActive ? "true" : "false"}
          aria-describedby={nameInvalidActive ? nameErrorId : undefined}
          onChange={(e) => {
            const val = e.target.value;
            setMemberName(val);
            setNameEdited(true);
            onNameChange?.(val);
            if (nameShowError && val.trim().length >= 2 && val.trim().length <= 120) {
              setNameShowError(false);
              clearPoliteAnnouncement();
            }
          }}
          onBlur={() => {
            if (nameEdited && !isNameValid) {
              setNameShowError(true);
              schedulePoliteAnnouncement(nameErrorText);
            }
          }}
          placeholder={
            isOrg
              ? l(
                  lang,
                  "e.g. Nordisk Care Group",
                  "ex. Groupe Nordisk Care",
                  "z. B. Nordisk Care GmbH",
                  "z. B. Nordisk Care S.A.",
                )
              : l(
                  lang,
                  "e.g. Dr. Claire Martin",
                  "ex. Dr Claire Martin",
                  "z. B. Dr. Claire Martin",
                  "z. B. Dr. Claire Martin",
                )
          }
          className={`w-full min-h-12 px-3.5 py-2.5 rounded-xl border text-base text-calm-blue-800 bg-white focus-visible:outline-2 focus-visible:outline-calm-blue-500 focus-visible:outline-offset-1 ${
            nameInvalidActive
              ? "border-red-600 bg-red-50/60"
              : "border-calm-blue-300"
          }`}
        />
        {nameInvalidActive && (
          <p id={nameErrorId} className="text-xs text-red-700 font-medium pt-0.5">
            <span role="img" aria-label={errorLabelWord} className="mr-1">
              ⚠
            </span>
            {nameErrorText}
          </p>
        )}
      </div>

      {/* Optional Checkbox: Public listing + President's LinkedIn welcome */}
      <div className="p-3.5 rounded-xl border border-calm-blue-200 bg-white/70 shadow-sm space-y-3">
        <div className="flex items-start gap-3">
          <div className="flex items-center h-5 mt-0.5">
            <input
              id={publishId}
              name="publishMember"
              type="checkbox"
              checked={publishMember}
              onChange={(e) => {
                const next = e.target.checked;
                setPublishMember(next);
                onPublishChange?.(next);
                if (!next) {
                  setLinkedinShowError(false);
                  clearPoliteAnnouncement();
                }
              }}
              className="h-4.5 w-4.5 rounded border-calm-blue-300 accent-calm-blue-700 focus-visible:outline-2 focus-visible:outline-calm-blue-500 cursor-pointer"
            />
          </div>
          <label
            htmlFor={publishId}
            className="text-xs text-calm-blue-700 leading-relaxed select-none cursor-pointer"
          >
            {isOrg
              ? l(
                  lang,
                  "List our company publicly on clarvia.org and welcome us on LinkedIn from Clarvia's President (optional).",
                  "Mentionner notre entreprise sur clarvia.org et recevoir un accueil sur LinkedIn du président de Clarvia (facultatif).",
                  "Unser Unternehmen auf clarvia.org nennen und auf LinkedIn von Clarvias Präsidenten begrüßen lassen (optional).",
                  "Eis Entreprise op clarvia.org nennen a vum Clarvia-President op LinkedIn begréisse loossen (optional).",
                )
              : l(
                  lang,
                  "List my name publicly on clarvia.org and welcome me on LinkedIn from Clarvia's President (optional).",
                  "Mentionner mon nom sur clarvia.org et recevoir un accueil sur LinkedIn du président de Clarvia (facultatif).",
                  "Meinen Namen auf clarvia.org nennen und auf LinkedIn von Clarvias Präsidenten begrüßen lassen (optional).",
                  "Mäin Numm op clarvia.org nennen a vum Clarvia-President op LinkedIn begréisse loossen (optional).",
                )}
          </label>
        </div>

        {publishMember && (
          <div className="pt-2 border-t border-calm-blue-100 space-y-1">
            <label
              htmlFor={linkedinId}
              className="block text-xs font-semibold text-calm-blue-800"
            >
              {isOrg
                ? l(
                    lang,
                    "Company or contact LinkedIn URL (optional)",
                    "URL LinkedIn de l'entreprise ou du contact (facultatif)",
                    "LinkedIn-URL des Unternehmens oder Kontakts (optional)",
                    "LinkedIn-URL vun der Entreprise oder Kontaktpersoun (optional)",
                  )
                : l(
                    lang,
                    "LinkedIn profile URL (optional)",
                    "URL de votre profil LinkedIn (facultatif)",
                    "LinkedIn-Profil-URL (optional)",
                    "LinkedIn-Profil-URL (optional)",
                  )}
            </label>
            <span
              id={linkedinHintId}
              className="block text-[11px] text-calm-blue-600 pb-0.5"
            >
              {isOrg
                ? l(
                    lang,
                    "Format: linkedin.com/company/your-company or linkedin.com/in/contact",
                    "Format : linkedin.com/company/entreprise ou linkedin.com/in/contact",
                    "Format: linkedin.com/company/unternehmen oder linkedin.com/in/kontakt",
                    "Format: linkedin.com/company/entreprise oder linkedin.com/in/kontakt",
                  )
                : l(
                    lang,
                    "Format: https://www.linkedin.com/in/your-name",
                    "Format : https://www.linkedin.com/in/votre-nom",
                    "Format: https://www.linkedin.com/in/ihr-name",
                    "Format: https://www.linkedin.com/in/aeren-numm",
                  )}
            </span>
            <input
              ref={linkedinRef}
              type="url"
              id={linkedinId}
              name="linkedinUrl"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              value={linkedinUrl}
              aria-invalid={linkedinInvalidActive ? "true" : "false"}
              aria-describedby={
                linkedinInvalidActive
                  ? `${linkedinHintId} ${linkedinErrorId}`
                  : linkedinHintId
              }
              onChange={(e) => {
                const val = e.target.value;
                setLinkedinUrl(val);
                setLinkedinEdited(true);
                if (
                  linkedinShowError &&
                  (!val.trim() || normalizeLinkedInProfileUrl(val) !== null)
                ) {
                  setLinkedinShowError(false);
                  clearPoliteAnnouncement();
                }
              }}
              onBlur={() => {
                if (
                  linkedinEdited &&
                  linkedinUrl.trim() &&
                  normalizeLinkedInProfileUrl(linkedinUrl) === null
                ) {
                  setLinkedinShowError(true);
                  schedulePoliteAnnouncement(linkedinErrorText);
                }
              }}
              placeholder={
                isOrg
                  ? "https://www.linkedin.com/company/..."
                  : "https://www.linkedin.com/in/..."
              }
              className={`w-full min-h-12 px-3.5 py-2.5 rounded-xl border text-base text-calm-blue-800 bg-white focus-visible:outline-2 focus-visible:outline-calm-blue-500 focus-visible:outline-offset-1 ${
                linkedinInvalidActive
                  ? "border-red-600 bg-red-50/60"
                  : "border-calm-blue-300"
              }`}
            />
            {linkedinInvalidActive && (
              <p id={linkedinErrorId} className="text-xs text-red-700 font-medium pt-0.5">
                <span role="img" aria-label={errorLabelWord} className="mr-1">
                  ⚠
                </span>
                {linkedinErrorText}
              </p>
            )}
          </div>
        )}
      </div>

      {serverError && (
        <div
          role="alert"
          className="p-3 rounded-xl border border-red-300 bg-red-50 text-xs text-red-800 font-medium"
        >
          <span role="img" aria-label={errorLabelWord} className="mr-1">
            ⚠
          </span>
          {serverError}
        </div>
      )}

      {/* Primary Submit Button */}
      <div className="pt-1">
        <button
          type="submit"
          disabled={isProcessing}
          className={`btn-primary w-full min-h-12 py-3.5 px-4 text-base flex justify-center items-center gap-2 ${
            isProcessing ? "opacity-65 cursor-not-allowed" : ""
          }`}
        >
          {isProcessing
            ? l(
                lang,
                "Redirecting to Stripe...",
                "Redirection vers Stripe...",
                "Weiterleitung zu Stripe...",
                "Weiderleedung op Stripe...",
              )
            : l(
                lang,
                `Become a Founding Patron: €${displayAmount}${
                  frequency === "annual" ? "/year" : "/month"
                }`,
                `Devenir mécène fondateur : ${displayAmount} €${
                  frequency === "annual" ? "/an" : "/mois"
                }`,
                `Gründungsförderer werden: ${displayAmount} €${
                  frequency === "annual" ? "/Jahr" : "/Monat"
                }`,
                `Grënnungsmäzen ginn: ${displayAmount} €${
                  frequency === "annual" ? "/Joer" : "/Mount"
                }`,
              )}
        </button>
      </div>

      <div className="space-y-1.5 text-center text-xs text-calm-blue-600 leading-relaxed text-pretty">
        <p>
          {l(
            lang,
            "Non-voting statutory admission (Articles 7-8) · Zero board liability · Cancel in 1 click.",
            "Admission statutaire sans droit de vote (art. 7-8) · Zéro responsabilité · Résiliable en 1 clic.",
            "Stimmrechtslose Aufnahme nach Satzung (Art. 7-8) · Keine Haftung · Mit 1 Klick kündbar.",
            "Statutaresch Opnam ouni Stëmmrecht (Art. 7-8) · Keng Haftung · Mat 1 Klick kënnegbar.",
          )}
        </p>
        <p>
          {l(
            lang,
            "Instant Stripe invoice & receipt in your name or company name for accounting records (not a charitable tax credit receipt).",
            "Facture et reçu Stripe immédiats à votre nom ou celui de votre entreprise pour votre comptabilité (sans avantage fiscal).",
            "Sofortige Stripe-Rechnung & Quittung auf Ihren Namen oder Ihr Unternehmen für die Buchhaltung (kein steuerlicher Spendenabzug).",
            "Direkt Stripe-Rechnung a Quittung op Ären Numm oder Är Entreprise fir d'Comptabilitéit (kee Steierabzug).",
          )}
        </p>
      </div>
    </form>
  );
}

export default function MembershipForm(props: MembershipFormProps) {
  return (
    <Suspense
      fallback={<div className="animate-pulse h-80 bg-calm-blue-50/50 rounded-xl" />}
    >
      <MembershipFormInner {...props} />
    </Suspense>
  );
}
