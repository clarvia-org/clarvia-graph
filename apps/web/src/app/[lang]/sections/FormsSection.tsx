"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { trackEvent } from "@/lib/analytics";
import { isPlausibleEmail } from "@/lib/email";
import { type Lang, l } from "@/lib/i18n";
import { useForm } from "@/lib/useForm";
import Turnstile from "@/components/Turnstile";
import { SERVICES_SUBJECT_BY_LANG } from "@/app/[lang]/services/services-data";
import { headlineStyle } from "../data";

const SERVICES_SUBJECT_VALUES = new Set<string>(Object.values(SERVICES_SUBJECT_BY_LANG));

export function resolveServicesSubject(
  prev: string,
  lang: Lang,
  isServicesTopic: boolean,
): string {
  const isUntouchedPrefill = prev === "" || SERVICES_SUBJECT_VALUES.has(prev);
  if (!isUntouchedPrefill) return prev;
  return isServicesTopic ? SERVICES_SUBJECT_BY_LANG[lang] : "";
}

function ContactTopicSync({
  onTopicChange,
}: {
  onTopicChange: (isServicesTopic: boolean) => void;
}) {
  const searchParams = useSearchParams();
  const isServicesTopic = searchParams?.get("topic") === "services";

  useEffect(() => {
    onTopicChange(isServicesTopic);
  }, [isServicesTopic, onTopicChange]);

  return null;
}

export default function FormsSection({
  lang,
  showFeedback = true,
  showContact = true,
  contactHeading,
  contactIntro,
  showContactAudience = true,
}: {
  lang: Lang;
  showFeedback?: boolean;
  showContact?: boolean;
  contactHeading?: string;
  contactIntro?: string;
  showContactAudience?: boolean;
}) {
  const baseId = useId();
  const feedbackForm = useForm();
  const [fbHardest, setFbHardest] = useState("");
  const [fbWish, setFbWish] = useState("");
  const [fbEmail, setFbEmail] = useState("");
  const [feedbackToken, setFeedbackToken] = useState<string | null>("");
  const [feedbackTurnstileKey, setFeedbackTurnstileKey] = useState(0);
  const [fbTextShowError, setFbTextShowError] = useState(false);
  const [fbEmailEdited, setFbEmailEdited] = useState(false);
  const [fbEmailShowError, setFbEmailShowError] = useState(false);

  const contactForm = useForm();
  const [ctName, setCtName] = useState("");
  const [ctEmail, setCtEmail] = useState("");
  const [ctSubject, setCtSubject] = useState("");
  const [ctMessage, setCtMessage] = useState("");
  const [isServicesInquiry, setIsServicesInquiry] = useState(false);
  const [contactToken, setContactToken] = useState<string | null>("");
  const [contactTurnstileKey, setContactTurnstileKey] = useState(0);

  const [ctNameEdited, setCtNameEdited] = useState(false);
  const [ctNameShowError, setCtNameShowError] = useState(false);
  const [ctEmailEdited, setCtEmailEdited] = useState(false);
  const [ctEmailShowError, setCtEmailShowError] = useState(false);
  const [ctMsgEdited, setCtMsgEdited] = useState(false);
  const [ctMsgShowError, setCtMsgShowError] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const fbHardestRef = useRef<HTMLTextAreaElement>(null);
  const fbEmailRef = useRef<HTMLInputElement>(null);
  const ctNameRef = useRef<HTMLInputElement>(null);
  const ctEmailRef = useRef<HTMLInputElement>(null);
  const ctMsgRef = useRef<HTMLTextAreaElement>(null);
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTopicChange = useCallback(
    (isServicesTopic: boolean) => {
      setIsServicesInquiry(isServicesTopic);
      setCtSubject((prev) => resolveServicesSubject(prev, lang, isServicesTopic));
    },
    [lang],
  );

  useEffect(() => {
    return () => {
      if (announceTimerRef.current) {
        clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  const fbTextValid = fbHardest.trim().length > 0 || fbWish.trim().length > 0;
  const fbEmailTrimmed = fbEmail.trim().toLowerCase();
  const fbEmailValid = fbEmailTrimmed === "" || isPlausibleEmail(fbEmailTrimmed);
  const fbTextInvalid = fbTextShowError && !fbTextValid;
  const fbEmailInvalid = fbEmailShowError && !fbEmailValid;

  const ctNameValid = ctName.trim().length > 0;
  const ctEmailValid = isPlausibleEmail(ctEmail.trim().toLowerCase());
  const ctMsgValid = ctMessage.trim().length > 0;

  const ctNameInvalid = ctNameShowError && !ctNameValid;
  const ctEmailInvalid = ctEmailShowError && !ctEmailValid;
  const ctMsgInvalid = ctMsgShowError && !ctMsgValid;

  const fbTextErrId = `${baseId}-fb-text-err`;
  const fbEmailErrId = `${baseId}-fb-email-err`;
  const ctNameId = `${baseId}-ct-name`;
  const ctNameErrId = `${baseId}-ct-name-err`;
  const ctEmailId = `${baseId}-ct-email`;
  const ctEmailErrId = `${baseId}-ct-email-err`;
  const ctSubjectId = `${baseId}-ct-subject`;
  const ctMsgId = `${baseId}-ct-msg`;
  const ctMsgErrId = `${baseId}-ct-msg-err`;

  const feedbackTextError = l(
    lang,
    "Please share at least one answer before sending.",
    "Veuillez remplir au moins un champ avant d'envoyer.",
    "Bitte füllen Sie vor dem Absenden mindestens ein Feld aus.",
    "Fëllt wgl. mindestens ee Feld aus, ier Dir ofschéckt.",
  );
  const nameErrorText = l(
    lang,
    "Please enter your name.",
    "Veuillez indiquer votre nom.",
    "Bitte geben Sie Ihren Namen ein.",
    "Gitt wgl. Ären Numm un.",
  );
  const emailErrorText = l(
    lang,
    "Please enter a valid email address.",
    "Veuillez saisir une adresse e-mail valide.",
    "Bitte geben Sie eine gültige E-Mail-Adresse ein.",
    "Gitt wgl. eng gülteg E-Mail-Adress un.",
  );
  const messageErrorText = l(
    lang,
    "Please enter your message.",
    "Veuillez saisir votre message.",
    "Bitte geben Sie Ihre Nachricht ein.",
    "Gitt wgl. Äre Message un.",
  );

  function schedulePoliteAnnouncement(message: string) {
    if (announceTimerRef.current) {
      clearTimeout(announceTimerRef.current);
    }
    setLiveAnnouncement("");
    announceTimerRef.current = setTimeout(() => {
      setLiveAnnouncement(message);
    }, 500);
  }

  function clearPoliteAnnouncement() {
    if (announceTimerRef.current) {
      clearTimeout(announceTimerRef.current);
    }
    setLiveAnnouncement("");
  }

  const privacyNotePrefix = l(
    lang,
    "Your submission is processed strictly to respond to your inquiry or improve our public resources. See our",
    "Votre message est traité uniquement pour répondre à votre demande ou améliorer nos ressources publiques. Consultez notre",
    "Ihre Eingabe wird ausschließlich zur Beantwortung Ihres Anliegens oder zur Verbesserung unserer Angebote verarbeitet. Weitere Hinweise finden Sie in unserer",
    "Är Noriicht gëtt nëmmen verschafft, fir op Är Ufro ze äntweren oder eis Ressourcë ze verbesseren. Méi Informatioune fannt Dir an eiser",
  );
  const privacyLinkLabel = l(
    lang,
    "Privacy Policy",
    "Politique de confidentialité",
    "Datenschutzerklärung",
    "Dateschutzerklärung",
  );

  return (
    <>
      <div aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      {showFeedback && (
        <>
          {/* ═══ Share Your Experience ═══ */}
          <section id="experience" className="mb-20 scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-semibold text-center mb-4" style={headlineStyle}>
              {l(lang, "Share your experience", "Partager votre expérience", "Teilen Sie Ihre Erfahrung", "Deelt Är Erfarung")}
            </h2>
            <p className="text-base text-calm-blue-600 text-center max-w-2xl mx-auto mb-3 leading-relaxed">
              {l(lang, "If you have managed practical steps after losing a loved one in Luxembourg, your experience can help us design a better service.", "Si vous avez dû gérer des démarches pratiques après la perte d'un proche au Luxembourg, votre expérience peut nous aider à concevoir un meilleur service.", "Wenn Sie in Luxemburg nach dem Verlust eines nahestehenden Menschen praktische Schritte organisieren mussten, kann Ihre Erfahrung uns helfen, einen besseren Service zu entwickeln.", "Wann Dir no engem Verloscht vun engem nooste Mënsch zu Lëtzebuerg praktesch Schrëtt hutt misse maachen, kann Är Erfarung eis hëllefen, e bessere Service ze gestalten.")}
            </p>
            <p className="text-sm text-calm-blue-500 text-center max-w-2xl mx-auto mb-8 leading-relaxed">
              {l(lang, "You do not need to share private details. We are especially interested in practical obstacles: What was hardest to understand? Which documents were difficult to find? Which institutions or steps were unclear? What would have helped most? Which language would have made the process easier?", "Vous n'avez pas besoin de partager des informations privées. Nous nous intéressons surtout aux obstacles pratiques : qu'est-ce qui a été le plus difficile à comprendre ? Quels documents ont été compliqués à trouver ? Quelles institutions ou démarches n'étaient pas claires ? Qu'est-ce qui vous aurait le plus aidé ? Dans quelle langue le processus aurait-il été plus simple ?", "Sie müssen keine privaten Details teilen. Besonders interessieren uns praktische Hürden: Was war am schwersten zu verstehen? Welche Dokumente waren schwer zu finden? Welche Behörden, Institutionen oder Schritte waren unklar? Was hätte am meisten geholfen? In welcher Sprache wäre der Prozess leichter gewesen?", "Dir musst keng privat Detailer deelen. Eis interesséiere virun allem praktesch Hürden: Wat war am schwéiersten ze verstoen? Wéi eng Dokumenter waren schwéier ze fannen? Wéi eng Institutiounen oder Schrëtt waren onkloer? Wat hätt Iech am meeschten gehollef? A wéi enger Sprooch wier de Prozess méi einfach gewiescht?")}
            </p>

            <div className="glass-panel p-6 sm:p-8 max-w-2xl mx-auto">
              {feedbackForm.status === "sent" ? (
                <div className="text-center py-8" role="status">
                  <div className="text-3xl mb-3" aria-hidden="true">🙏</div>
                  <p className="text-lg font-medium" style={{ color: "#2b3a67" }}>
                    {l(lang, "Thank you for sharing", "Merci pour votre partage", "Vielen Dank fürs Teilen", "Merci fir Är Matdeelung")}
                  </p>
                  <p className="text-base text-calm-blue-500 mt-1">
                    {l(lang, "Your experience will help us build a better service.", "Votre expérience nous aidera à construire un meilleur service.", "Ihre Erfahrung hilft uns, einen besseren Dienst aufzubauen.", "Är Erfarung hëlleft eis, e bessere Service opzebauen.")}
                  </p>
                </div>
              ) : (
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (feedbackForm.status === "sending") return;
                    const textFail = !fbTextValid;
                    const emailFail = !fbEmailValid;
                    setFbTextShowError(textFail);
                    setFbEmailShowError(emailFail);
                    if (textFail || emailFail) {
                      clearPoliteAnnouncement();
                      if (textFail) fbHardestRef.current?.focus();
                      else if (emailFail) fbEmailRef.current?.focus();
                      return;
                    }
                    feedbackForm.submit(
                      "/api/feedback",
                      {
                        hardest: fbHardest,
                        wishExisted: fbWish,
                        email: fbEmail,
                        locale: lang,
                        turnstileToken: feedbackToken ?? "",
                      },
                      () => {
                        trackEvent("feedback_submit", {
                          event_category: "engagement",
                          event_label: "Feedback Form Submit",
                        });
                      },
                      () => {
                        setFeedbackToken("");
                        setFeedbackTurnstileKey((n) => n + 1);
                      },
                    );
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label htmlFor="fb-hardest" className="block text-sm font-semibold text-calm-blue-800 mb-1.5">
                      {l(lang, "What was the most difficult part?", "Quelle a été la partie la plus difficile ?", "Was war der schwierigste Teil?", "Wat war dat Schwéierst?")}
                    </label>
                    <textarea
                      ref={fbHardestRef}
                      rows={3}
                      id="fb-hardest"
                      maxLength={10000}
                      value={fbHardest}
                      aria-invalid={fbTextInvalid ? "true" : "false"}
                      aria-describedby={fbTextInvalid ? fbTextErrId : undefined}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFbHardest(val);
                        if (fbTextShowError && (val.trim().length > 0 || fbWish.trim().length > 0)) {
                          setFbTextShowError(false);
                          clearPoliteAnnouncement();
                        }
                      }}
                      className={`w-full px-4 py-3 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent resize-none ${
                        fbTextInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
                      }`}
                    />
                  </div>
                  <div>
                    <label htmlFor="fb-wish" className="block text-sm font-semibold text-calm-blue-800 mb-1.5">
                      {l(lang, "What would have helped most?", "Qu'est-ce qui vous aurait le plus aidé ?", "Was hätte Ihnen am meisten geholfen?", "Wat hätt Iech am meeschten gehollef?")}
                    </label>
                    <textarea
                      rows={3}
                      id="fb-wish"
                      maxLength={10000}
                      value={fbWish}
                      aria-invalid={fbTextInvalid ? "true" : "false"}
                      aria-describedby={fbTextInvalid ? fbTextErrId : undefined}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFbWish(val);
                        if (fbTextShowError && (fbHardest.trim().length > 0 || val.trim().length > 0)) {
                          setFbTextShowError(false);
                          clearPoliteAnnouncement();
                        }
                      }}
                      className={`w-full px-4 py-3 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent resize-none ${
                        fbTextInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
                      }`}
                    />
                    {fbTextInvalid && (
                      <p id={fbTextErrId} className="text-xs text-[#c8102e] font-medium mt-1">
                        {feedbackTextError}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="fb-email" className="block text-sm font-semibold text-calm-blue-800 mb-1.5">
                      {l(lang, "Email (optional)", "Adresse e-mail (facultatif)", "E-Mail (optional)", "E-Mail-Adress (optional)")}
                    </label>
                    <input
                      ref={fbEmailRef}
                      type="email"
                      id="fb-email"
                      autoComplete="email"
                      maxLength={254}
                      value={fbEmail}
                      aria-invalid={fbEmailInvalid ? "true" : "false"}
                      aria-describedby={fbEmailInvalid ? fbEmailErrId : undefined}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFbEmail(val);
                        setFbEmailEdited(true);
                        const trimmed = val.trim().toLowerCase();
                        if (fbEmailShowError && (trimmed === "" || isPlausibleEmail(trimmed))) {
                          setFbEmailShowError(false);
                          clearPoliteAnnouncement();
                        }
                      }}
                      onBlur={() => {
                        if (fbEmailEdited && !fbEmailValid) {
                          setFbEmailShowError(true);
                          schedulePoliteAnnouncement(emailErrorText);
                        }
                      }}
                      className={`w-full px-4 py-3 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent ${
                        fbEmailInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
                      }`}
                    />
                    {fbEmailInvalid && (
                      <p id={fbEmailErrId} className="text-xs text-[#c8102e] font-medium mt-1">
                        {emailErrorText}
                      </p>
                    )}
                  </div>
                  <Turnstile key={feedbackTurnstileKey} onVerify={setFeedbackToken} />
                  {feedbackForm.errorMsg && (
                    <p
                      role="alert"
                      className="text-[#c8102e] text-sm bg-red-50 p-3 rounded-lg border border-red-200"
                    >
                      {feedbackForm.errorMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={feedbackForm.status === "sending"}
                    className="btn-primary w-full py-3 text-base disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {feedbackForm.status === "sending"
                      ? l(lang, "Sending...", "Envoi...", "Senden...", "Gëtt geschéckt...")
                      : l(lang, "Share your experience", "Partager votre expérience", "Erfahrung teilen", "Deelt Är Erfarung")}
                  </button>
                </form>
              )}

              <p className="text-xs text-calm-blue-400 text-center mt-4 leading-relaxed">
                {l(lang, "Please do not send identification numbers, medical records, bank details, confidential legal information, or private documents through this form.", "Merci de ne pas envoyer de numéros d'identification, de dossiers médicaux, de coordonnées bancaires, d'informations juridiques confidentielles ou de documents privés via ce formulaire.", "Bitte senden Sie über dieses Formular keine Identifikationsnummern, medizinischen Unterlagen, Bankdaten, vertraulichen rechtlichen Informationen oder privaten Dokumente.", "Schéckt wgl. keng Identifikatiounsnummeren, medezinesch Dossieren, Bankdetailer, vertraulech juristesch Informatiounen oder privat Dokumenter iwwer dëse Formulaire.")}{" "}
                {privacyNotePrefix}{" "}
                <Link href={`/${lang}/privacy`} className="underline hover:text-calm-blue-700">
                  {privacyLinkLabel}
                </Link>
                .
              </p>
            </div>
          </section>
        </>
      )}

      {showContact && (
        <>
          <Suspense fallback={null}>
            <ContactTopicSync onTopicChange={handleTopicChange} />
          </Suspense>
          {/* ═══ Contact ═══ */}
          <section id="contact" className="mb-10 scroll-mt-24">
            <h2 className="text-2xl sm:text-3xl font-semibold text-center mb-4" style={headlineStyle}>
              {contactHeading ?? l(lang, "Work with us", "Travailler avec nous", "Mit uns zusammenarbeiten", "Mat eis zesummeschaffen")}
            </h2>
            <p className="text-base text-calm-blue-600 text-center max-w-2xl mx-auto mb-3 leading-relaxed">
              {contactIntro ??
                l(
                  lang,
                  "We welcome contact from:",
                  "Nous sommes heureux d’échanger avec :",
                  "Wir freuen uns über Nachrichten von:",
                  "Mir freeën eis iwwer Noriichte vun:"
                )}
            </p>
            {showContactAudience && (
              <ul className="text-sm text-calm-blue-500 max-w-md mx-auto mb-8 leading-relaxed space-y-1.5">
                {[
                  { en: "families willing to share practical experience", fr: "familles souhaitant partager leur expérience pratique", de: "Familien, die ihre praktische Erfahrung teilen möchten" },
                  { en: "professionals working with bereaved families", fr: "professionnels travaillant avec des familles en deuil", de: "Fachleute, die mit trauernden Familien arbeiten" },
                  { en: "social-sector organisations", fr: "organisations du secteur social", de: "Organisationen des Sozialsektors" },
                  { en: "communes and public-interest actors", fr: "communes et acteurs d'intérêt public", de: "Gemeinden und Akteure des öffentlichen Interesses" },
                  { en: "notaries, lawyers, tax professionals, and administrative experts", fr: "notaires, avocats, fiscalistes et experts administratifs", de: "Notare, Anwälte, Steuerberater und Verwaltungsexperten" },
                  { en: "translators and accessibility specialists", fr: "traducteurs et spécialistes de l'accessibilité", de: "Übersetzer und Barrierefreiheits-Spezialisten" },
                  { en: "potential partners and volunteers", fr: "partenaires potentiels et bénévoles", de: "potenzielle Partner und Freiwillige" },
                ].map((item, i) => (
                  <li key={i} className="flex items-baseline gap-2.5">
                    <span className="text-calm-lilac-400 flex-shrink-0 text-xs leading-none" aria-hidden="true">●</span>
                    <span>{l(lang, item.en, item.fr, item.de)}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="glass-panel p-6 sm:p-8 max-w-xl mx-auto">
              {contactForm.status === "sent" ? (
                <div className="text-center py-4" role="status">
                  <div className="text-3xl mb-2" aria-hidden="true">✉️</div>
                  <p className="text-base font-medium text-calm-lilac-600">
                    {l(lang, "Message sent - we will be in touch!", "Message envoyé - nous vous recontacterons !", "Nachricht gesendet - wir melden uns!", "Message geschéckt – mir mellen eis!")}
                  </p>
                </div>
              ) : (
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (contactForm.status === "sending") return;
                    const nFail = !ctNameValid;
                    const eFail = !ctEmailValid;
                    const mFail = !ctMsgValid;
                    setCtNameShowError(nFail);
                    setCtEmailShowError(eFail);
                    setCtMsgShowError(mFail);
                    if (nFail || eFail || mFail) {
                      clearPoliteAnnouncement();
                      if (nFail) ctNameRef.current?.focus();
                      else if (eFail) ctEmailRef.current?.focus();
                      else if (mFail) ctMsgRef.current?.focus();
                      return;
                    }
                    contactForm.submit(
                      "/api/contact",
                      {
                        name: ctName,
                        email: ctEmail,
                        subject: ctSubject,
                        message: ctMessage,
                        locale: lang,
                        inquiryType: isServicesInquiry ? "nonprofit_services" : "general",
                        turnstileToken: contactToken ?? "",
                      },
                      () => {
                        trackEvent("contact_submit", {
                          event_category: "engagement",
                          event_label: "Contact Form Submit",
                        });
                      },
                      () => {
                        setContactToken("");
                        setContactTurnstileKey((n) => n + 1);
                      },
                    );
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label htmlFor={ctNameId} className="sr-only">
                      {l(lang, "Your name", "Votre nom", "Ihr Name", "Ären Numm")}
                    </label>
                    <input
                      ref={ctNameRef}
                      id={ctNameId}
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={120}
                      value={ctName}
                      aria-invalid={ctNameInvalid ? "true" : "false"}
                      aria-describedby={ctNameInvalid ? ctNameErrId : undefined}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCtName(val);
                        setCtNameEdited(true);
                        if (ctNameShowError && val.trim().length > 0) {
                          setCtNameShowError(false);
                          clearPoliteAnnouncement();
                        }
                      }}
                      onBlur={() => {
                        if (ctNameEdited && !ctNameValid) {
                          setCtNameShowError(true);
                          schedulePoliteAnnouncement(nameErrorText);
                        }
                      }}
                      placeholder={l(lang, "Your name", "Votre nom", "Ihr Name", "Ären Numm")}
                      className={`w-full px-4 py-3 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent ${
                        ctNameInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
                      }`}
                    />
                    {ctNameInvalid && (
                      <p id={ctNameErrId} className="text-xs text-[#c8102e] font-medium mt-1">
                        {nameErrorText}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={ctEmailId} className="sr-only">
                      {l(lang, "Your email", "Votre email", "Ihre E-Mail", "Är E-Mail-Adress")}
                    </label>
                    <input
                      ref={ctEmailRef}
                      id={ctEmailId}
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={ctEmail}
                      aria-invalid={ctEmailInvalid ? "true" : "false"}
                      aria-describedby={ctEmailInvalid ? ctEmailErrId : undefined}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCtEmail(val);
                        setCtEmailEdited(true);
                        if (ctEmailShowError && isPlausibleEmail(val.trim().toLowerCase())) {
                          setCtEmailShowError(false);
                          clearPoliteAnnouncement();
                        }
                      }}
                      onBlur={() => {
                        if (ctEmailEdited && !ctEmailValid) {
                          setCtEmailShowError(true);
                          schedulePoliteAnnouncement(emailErrorText);
                        }
                      }}
                      placeholder={l(lang, "Your email", "Votre email", "Ihre E-Mail", "Är E-Mail-Adress")}
                      className={`w-full px-4 py-3 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent ${
                        ctEmailInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
                      }`}
                    />
                    {ctEmailInvalid && (
                      <p id={ctEmailErrId} className="text-xs text-[#c8102e] font-medium mt-1">
                        {emailErrorText}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={ctSubjectId} className="sr-only">
                      {l(lang, "Subject", "Objet", "Betreff", "Betreff")}
                    </label>
                    <input
                      id={ctSubjectId}
                      type="text"
                      maxLength={200}
                      value={ctSubject}
                      onChange={(e) => setCtSubject(e.target.value)}
                      placeholder={l(lang, "Subject (optional)", "Objet (facultatif)", "Betreff (optional)", "Betreff (optional)")}
                      className="w-full px-4 py-3 rounded-xl border border-calm-blue-200 bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label htmlFor={ctMsgId} className="sr-only">
                      {l(lang, "Your message", "Votre message", "Ihre Nachricht", "Äre Message")}
                    </label>
                    <textarea
                      ref={ctMsgRef}
                      id={ctMsgId}
                      rows={3}
                      required
                      maxLength={10000}
                      value={ctMessage}
                      aria-invalid={ctMsgInvalid ? "true" : "false"}
                      aria-describedby={ctMsgInvalid ? ctMsgErrId : undefined}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCtMessage(val);
                        setCtMsgEdited(true);
                        if (ctMsgShowError && val.trim().length > 0) {
                          setCtMsgShowError(false);
                          clearPoliteAnnouncement();
                        }
                      }}
                      onBlur={() => {
                        if (ctMsgEdited && !ctMsgValid) {
                          setCtMsgShowError(true);
                          schedulePoliteAnnouncement(messageErrorText);
                        }
                      }}
                      placeholder={l(lang, "Your message", "Votre message", "Ihre Nachricht", "Äre Message")}
                      className={`w-full px-4 py-3 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent resize-none ${
                        ctMsgInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
                      }`}
                    />
                    {ctMsgInvalid && (
                      <p id={ctMsgErrId} className="text-xs text-[#c8102e] font-medium mt-1">
                        {messageErrorText}
                      </p>
                    )}
                  </div>

                  <Turnstile key={contactTurnstileKey} onVerify={setContactToken} />
                  {contactForm.errorMsg && (
                    <p
                      role="alert"
                      className="text-[#c8102e] text-sm bg-red-50 p-3 rounded-lg border border-red-200"
                    >
                      {contactForm.errorMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={contactForm.status === "sending"}
                    className="btn-secondary w-full py-3 text-base inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
                    </svg>
                    {contactForm.status === "sending"
                      ? l(lang, "Sending...", "Envoi...", "Senden...", "Gëtt geschéckt...")
                      : l(lang, "Send message", "Envoyer le message", "Nachricht senden", "Message schécken")}
                  </button>
                </form>
              )}

              <p className="text-xs text-calm-blue-400 text-center mt-4 leading-relaxed">
                {privacyNotePrefix}{" "}
                <Link href={`/${lang}/privacy`} className="underline hover:text-calm-blue-700">
                  {privacyLinkLabel}
                </Link>
                .
              </p>
            </div>
          </section>
        </>
      )}
    </>
  );
}
