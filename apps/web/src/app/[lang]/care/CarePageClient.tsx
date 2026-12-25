"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { headlineStyle } from "@/app/[lang]/data";
import Turnstile from "@/components/Turnstile";
import {
  trackCareCheckoutStart,
  trackCareEvalSubmit,
  trackCareSubscribed,
} from "@/lib/analytics";
import {
  CARE_CURRENCY_CODES,
  CARE_MAX_SITUATION_CHARS,
  CARE_MIN_SITUATION_CHARS,
  CARE_PRICING,
  CARE_SITUATION_OPTIONS,
  CARE_TRACKED_STORAGE_PREFIX,
  countryLabelFromGuideSlug,
  parseCareCurrency,
  sanitizeCareSlugParam,
  type CareCurrencyCode,
  type CareSituationType,
} from "@/lib/care";
import { isPlausibleEmail } from "@/lib/email";

interface VerifiedSubscription {
  payment_status: string | null;
  status: string | null;
  amount: number | null;
  currency: string;
  portal_url: string | null;
}

export default function CarePageClient() {
  const searchParams = useSearchParams();
  const baseId = useId();

  const initialCurrency = parseCareCurrency(searchParams.get("currency"));
  const sourceSlug = sanitizeCareSlugParam(searchParams.get("from"));
  const initialCountries = countryLabelFromGuideSlug(sourceSlug);
  const subscribedFlag = searchParams.get("subscribed") === "true";
  const sessionId = searchParams.get("session_id")?.trim() || "";

  const [currency, setCurrency] = useState<CareCurrencyCode>(initialCurrency);
  const price = CARE_PRICING[currency];

  // Post-checkout confirmation state
  const [verifiedSub, setVerifiedSub] = useState<VerifiedSubscription | null>(
    null,
  );
  const [verifyFailed, setVerifyFailed] = useState(false);

  // Free evaluation form state
  const [evalEmail, setEvalEmail] = useState("");
  const [evalCountries, setEvalCountries] = useState(initialCountries);
  const [evalSituationType, setEvalSituationType] =
    useState<CareSituationType>("after_death");
  const [evalSituation, setEvalSituation] = useState("");
  const [evalTermsAccepted, setEvalTermsAccepted] = useState(false);
  const [evalAiApproved, setEvalAiApproved] = useState(false);
  const [evalTurnstileToken, setEvalTurnstileToken] = useState<string | null>(
    "",
  );
  const [evalTurnstileKey, setEvalTurnstileKey] = useState(0);
  const [evalTouched, setEvalTouched] = useState({
    email: false,
    situation: false,
    terms: false,
    ai: false,
  });
  const [evalStatus, setEvalStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [evalError, setEvalError] = useState("");
  const [evalCaseRef, setEvalCaseRef] = useState("");

  // Direct subscription form state
  const [subTermsAccepted, setSubTermsAccepted] = useState(false);
  const [subAiApproved, setSubAiApproved] = useState(false);
  const [subTouched, setSubTouched] = useState({ terms: false, ai: false });
  const [subStatus, setSubStatus] = useState<"idle" | "redirecting" | "error">(
    "idle",
  );
  const [subError, setSubError] = useState("");

  const evalEmailRef = useRef<HTMLInputElement>(null);
  const evalSituationRef = useRef<HTMLTextAreaElement>(null);
  const evalTermsRef = useRef<HTMLInputElement>(null);
  const evalAiRef = useRef<HTMLInputElement>(null);
  const subTermsRef = useRef<HTMLInputElement>(null);
  const subAiRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!subscribedFlag || !sessionId || !sessionId.startsWith("cs_")) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(
          `/api/care/checkout?session_id=${encodeURIComponent(sessionId)}`,
        );
        if (!res.ok) {
          if (!cancelled) setVerifyFailed(true);
          return;
        }
        const data = (await res.json()) as VerifiedSubscription;
        if (cancelled) return;
        setVerifiedSub(data);

        if (data.payment_status === "paid") {
          const storageKey = `${CARE_TRACKED_STORAGE_PREFIX}${sessionId}`;
          let alreadyTracked = false;
          try {
            alreadyTracked = localStorage.getItem(storageKey) === "1";
          } catch {
            /* storage unavailable */
          }
          if (!alreadyTracked) {
            trackCareSubscribed({
              currency: data.currency || "EUR",
              value: data.amount,
            });
            try {
              localStorage.setItem(storageKey, "1");
            } catch {
              /* ignore */
            }
          }
        }
      } catch {
        if (!cancelled) setVerifyFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [subscribedFlag, sessionId]);

  const handleTurnstileVerify = useCallback((token: string | null) => {
    setEvalTurnstileToken(token);
    if (token) setEvalError("");
  }, []);

  const evalEmailValid = isPlausibleEmail(evalEmail.trim().toLowerCase());
  const evalSituationValid =
    evalSituation.trim().length >= CARE_MIN_SITUATION_CHARS &&
    evalSituation.trim().length <= CARE_MAX_SITUATION_CHARS;

  const evalEmailInvalid = evalTouched.email && !evalEmailValid;
  const evalSituationInvalid = evalTouched.situation && !evalSituationValid;
  const evalTermsInvalid = evalTouched.terms && !evalTermsAccepted;
  const evalAiInvalid = evalTouched.ai && !evalAiApproved;

  const subTermsInvalid = subTouched.terms && !subTermsAccepted;
  const subAiInvalid = subTouched.ai && !subAiApproved;

  async function handleEvalSubmit(e: FormEvent) {
    e.preventDefault();
    if (evalStatus === "sending" || evalStatus === "sent") return;

    setEvalTouched({ email: true, situation: true, terms: true, ai: true });

    if (!evalEmailValid) {
      evalEmailRef.current?.focus();
      return;
    }
    if (!evalSituationValid) {
      evalSituationRef.current?.focus();
      return;
    }
    if (!evalTermsAccepted) {
      evalTermsRef.current?.focus();
      return;
    }
    if (!evalAiApproved) {
      evalAiRef.current?.focus();
      return;
    }
    if (!evalTurnstileToken) {
      setEvalError(
        "Please wait a moment for the bot check to finish, then try again.",
      );
      if (evalTurnstileToken === null) {
        setEvalTurnstileToken("");
        setEvalTurnstileKey((k) => k + 1);
      }
      return;
    }

    setEvalStatus("sending");
    setEvalError("");

    try {
      const res = await fetch("/api/care/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: evalEmail.trim().toLowerCase(),
          countries: evalCountries.trim(),
          situationType: evalSituationType,
          situation: evalSituation.trim(),
          currency,
          sourceSlug,
          termsAccepted: true,
          aiDraftingApproved: true,
          turnstileToken: evalTurnstileToken,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        caseRef?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setEvalStatus("error");
        setEvalError(
          json.error ||
            "We could not submit your request right now. Please try again.",
        );
        setEvalTurnstileToken("");
        setEvalTurnstileKey((k) => k + 1);
        return;
      }

      setEvalCaseRef(json.caseRef || "");
      setEvalStatus("sent");
      trackCareEvalSubmit({
        situation_type: evalSituationType,
        currency,
        guide_slug: sourceSlug || undefined,
      });
    } catch {
      setEvalStatus("error");
      setEvalError("Network error. Please try again.");
      setEvalTurnstileToken("");
      setEvalTurnstileKey((k) => k + 1);
    }
  }

  async function handleCheckoutSubmit(e: FormEvent) {
    e.preventDefault();
    if (subStatus === "redirecting") return;

    setSubTouched({ terms: true, ai: true });

    if (!subTermsAccepted) {
      subTermsRef.current?.focus();
      return;
    }
    if (!subAiApproved) {
      subAiRef.current?.focus();
      return;
    }

    setSubStatus("redirecting");
    setSubError("");

    try {
      await trackCareCheckoutStart({
        currency,
        value: price.amountMajor,
        entry_path: "direct",
      });

      const res = await fetch("/api/care/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currency,
          entryPath: "direct",
          sourceSlug,
          termsAndWithdrawalAccepted: true,
          aiDraftingApproved: true,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.url) {
        setSubStatus("error");
        setSubError(
          json.error ||
            "Could not start checkout right now. Please try again shortly.",
        );
        return;
      }

      window.location.href = json.url;
    } catch {
      setSubStatus("error");
      setSubError("Network error while starting checkout. Please try again.");
    }
  }

  const ids = {
    evalEmail: `${baseId}-eval-email`,
    evalEmailErr: `${baseId}-eval-email-err`,
    evalCountries: `${baseId}-eval-countries`,
    evalSituation: `${baseId}-eval-situation`,
    evalSituationErr: `${baseId}-eval-situation-err`,
    evalSituationHelp: `${baseId}-eval-situation-help`,
    evalTerms: `${baseId}-eval-terms`,
    evalTermsErr: `${baseId}-eval-terms-err`,
    evalAi: `${baseId}-eval-ai`,
    evalAiErr: `${baseId}-eval-ai-err`,
    subCurrency: `${baseId}-sub-currency`,
    subTerms: `${baseId}-sub-terms`,
    subTermsErr: `${baseId}-sub-terms-err`,
    subAi: `${baseId}-sub-ai`,
    subAiErr: `${baseId}-sub-ai-err`,
  };

  return (
    <div className="space-y-12">
      {subscribedFlag ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-emerald-300 bg-emerald-50/90 p-6 shadow-sm space-y-3"
        >
          <h2
            className="text-xl font-semibold text-emerald-950"
            style={headlineStyle}
          >
            {verifiedSub?.payment_status === "paid"
              ? "Welcome to Clarvia Care — your subscription is active"
              : verifyFailed
                ? "Thank you — please check your inbox"
                : "Confirming your Clarvia Care subscription…"}
          </h2>
          <p className="text-sm sm:text-base text-emerald-900 leading-relaxed">
            {verifiedSub?.payment_status === "paid"
              ? `Your ${verifiedSub.currency} ${verifiedSub.amount ?? ""}/month subscription is confirmed. Look out for your welcome email from Clarvia Care — just hit Reply whenever you are ready to tell us what is on your plate or forward anything that has arrived.`
              : "Once Stripe confirms payment, you will receive a welcome email from Clarvia Care. Simply reply to that email to start sending us whatever comes your way."}
          </p>
          {verifiedSub?.portal_url ? (
            <p className="text-xs sm:text-sm text-emerald-900">
              Need to update billing or cancel online later?{" "}
              <a
                href={verifiedSub.portal_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline"
              >
                Open billing portal
              </a>
              .
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Hero with ~80% emphasis on Free Evaluation + quiet Direct Subscribe */}
      <section className="glass-panel p-6 sm:p-8 border border-white/80">
        <div className="inline-flex items-center rounded-full bg-calm-lilac-100 border border-calm-lilac-200 px-3 py-1 text-xs font-semibold text-calm-lilac-700 mb-4">
          Clarvia Care · Hands-on administrative support (English)
        </div>

        <h1
          className="text-3xl sm:text-5xl font-semibold tracking-tight text-calm-blue-800 mb-4 text-balance"
          style={headlineStyle}
        >
          Clarvia has your back. For as long as it takes.
        </h1>

        <p className="text-lg sm:text-xl text-calm-blue-700 leading-relaxed mb-3 text-pretty">
          Send us whatever comes your way. Our team will help you deal with it.
        </p>

        <p className="text-base text-calm-blue-700 leading-relaxed mb-5">
          We do the time-consuming heavy lifting on your behalf: figuring out
          what needs to be done, finding out where, when, and what to submit,
          and drafting the letters and administrative forms for you to review
          and send.
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm sm:text-base font-semibold text-calm-blue-800 mb-6">
          <span>{price.formattedMonthly}</span>
          <span aria-hidden="true" className="text-calm-blue-300">
            ·
          </span>
          <span>Cancel anytime online</span>
          <span aria-hidden="true" className="text-calm-blue-300">
            ·
          </span>
          <span>Free evaluation first</span>
        </div>

        <div className="flex flex-col items-start gap-3">
          <a
            href="#evaluate"
            className="btn-primary text-base px-6 py-3.5 min-h-12 inline-flex items-center justify-center"
          >
            Tell us about your situation — Free evaluation
          </a>
          <p className="text-sm text-calm-blue-600">
            Already know you want our help?{" "}
            <a
              href="#subscribe"
              className="font-semibold text-calm-blue-800 underline hover:text-calm-blue-900"
            >
              Subscribe directly ({price.formattedMonthly}) →
            </a>
          </p>
        </div>

        <p className="text-xs sm:text-sm text-calm-blue-600 leading-relaxed mt-6 pt-4 border-t border-calm-blue-100">
          Clarvia Care is operated by Clarvia ASBL, a Luxembourg nonprofit (RCS
          F15680). Your subscription helps sustain our work and keep{" "}
          <Link href="/ask?lang=en" className="underline hover:text-calm-blue-800">
            Ask Clarvia
          </Link>{" "}
          and our{" "}
          <Link href="/en/guidance" className="underline hover:text-calm-blue-800">
            1,000+ public guides
          </Link>{" "}
          free for everyone.
        </p>
      </section>

      {/* How it works + Scope Green / Red */}
      <section aria-labelledby="care-scope-heading" className="space-y-6">
        <h2
          id="care-scope-heading"
          className="text-2xl sm:text-3xl font-semibold text-calm-blue-800"
          style={headlineStyle}
        >
          What we do — and where we draw the line
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-emerald-200 bg-white/85 p-5 sm:p-6">
            <h3 className="text-base font-semibold text-emerald-950 mb-3">
              Included in Clarvia Care
            </h3>
            <ul className="space-y-2.5 text-sm text-calm-blue-700 leading-relaxed list-disc pl-5">
              <li>
                Mapping what needs to be done for your specific domestic or
                cross-border situation, in order of urgency.
              </li>
              <li>
                Researching exact official offices, portals, postal addresses,
                forms, and deadlines.
              </li>
              <li>
                Drafting factual administrative letters and emails (banks,
                utilities, pensions, insurers, employers, landlords,
                subscriptions, registries, consulates).
              </li>
              <li>
                Pre-filling plain administrative forms from facts you provide,
                marked clearly as drafts for you to check, sign, and send.
              </li>
              <li>
                Explaining confusing official letters or notices you forward to
                us and drafting replies.
              </li>
              <li>
                Preparing a crisp <strong>Professional Handoff Brief</strong>{" "}
                (organized facts and exact questions) whenever you need a
                licensed lawyer, notary, or tax advisor, so you keep billable
                hours to a minimum.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-calm-blue-200 bg-calm-blue-50/50 p-5 sm:p-6">
            <h3 className="text-base font-semibold text-calm-blue-800 mb-3">
              Not included (regulated work)
            </h3>
            <ul className="space-y-2.5 text-sm text-calm-blue-700 leading-relaxed list-disc pl-5">
              <li>
                Individualized legal advice, interpreting wills or trusts, or
                handling contested estates or disputes.
              </li>
              <li>
                Drafting formal court probate filings (such as Grant of Probate
                or court petitions) or legal demand letters.
              </li>
              <li>
                Formal tax returns, estate tax planning, or regulated financial,
                investment, medical, or psychological advice.
              </li>
              <li>
                Signing, filing, or contacting agencies under Power of Attorney
                or acting as executor/fiduciary.
              </li>
              <li>
                Taking custody of funds or original identity/civil documents.
              </li>
              <li>
                Guaranteed outcomes or zero-error accuracy — Clarvia Care is
                best-effort, and you remain responsible for reviewing and
                sending documents.
              </li>
            </ul>
          </div>
        </div>

        <dl className="glass-panel p-5 sm:p-6 border border-white/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="font-semibold text-calm-blue-800 mb-1">
              One person&apos;s affairs · Share freely with family
            </dt>
            <dd className="text-calm-blue-700 leading-relaxed">
              Each subscription covers the administrative affairs of one
              terminally ill or deceased person. For privacy, we reply strictly
              to the sender (never Reply All); you are welcome to forward our
              emails and drafts to any family members you wish.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-calm-blue-800 mb-1">
              Response aim &amp; prioritization
            </dt>
            <dd className="text-calm-blue-700 leading-relaxed">
              We aim to respond within 2 business days (and within 5 business
              days during busy periods or for more complex matters). We work
              through your situation in order of urgency and importance,
              agreeing priorities with you when several items need attention.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-calm-blue-800 mb-1">
              Global support in English
            </dt>
            <dd className="text-calm-blue-700 leading-relaxed">
              Open to families in any country whose administrative needs we can
              work through in English. Billing is available in EUR, USD, GBP,
              CAD, AUD, or CHF.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-calm-blue-800 mb-1">
              Free alternative always available
            </dt>
            <dd className="text-calm-blue-700 leading-relaxed">
              If {price.formattedMonthly} is out of reach, our 1,000+ country
              and cross-border guides and{" "}
              <Link href="/ask?lang=en" className="underline text-calm-blue-800">
                Ask Clarvia
              </Link>{" "}
              remain 100% free for everyone.
            </dd>
          </div>
        </dl>
      </section>

      {/* Primary Path: Free Evaluation Form */}
      <section
        id="evaluate"
        aria-labelledby="evaluate-heading"
        className="scroll-mt-24 rounded-2xl border border-calm-lilac-300 bg-white/95 p-6 sm:p-8 shadow-md"
      >
        <div className="inline-flex items-center rounded-full bg-calm-blue-50 border border-calm-blue-200 px-3 py-1 text-xs font-semibold text-calm-blue-700 mb-3">
          Step 1 · Recommended first step · No card required
        </div>

        <h2
          id="evaluate-heading"
          className="text-2xl sm:text-3xl font-semibold text-calm-blue-800 mb-2"
          style={headlineStyle}
        >
          Request a free evaluation of your situation
        </h2>
        <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed mb-6">
          Tell us briefly what you are dealing with. A member of our team will
          review your note, flag anything urgent, and reply by email explaining
          specifically what Clarvia Care would take off your plate first — with
          zero obligation to subscribe.
        </p>

        {evalStatus === "sent" ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 space-y-2"
          >
            <p className="text-base font-semibold text-emerald-950">
              Thank you — we have received your evaluation request
              {evalCaseRef ? ` (${evalCaseRef})` : ""}.
            </p>
            <p className="text-sm text-emerald-900 leading-relaxed">
              Our team will review your note and reply to your email address. We
              aim to respond within 2 business days. Once you hear from us, all
              follow-up happens directly by email.
            </p>
          </div>
        ) : (
          <form
            noValidate
            aria-labelledby="evaluate-heading"
            onSubmit={handleEvalSubmit}
            className="space-y-5"
          >
            <div>
              <label
                htmlFor={ids.evalEmail}
                className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
              >
                Your email address <span aria-hidden="true">*</span>
              </label>
              <input
                ref={evalEmailRef}
                id={ids.evalEmail}
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={evalEmail}
                aria-invalid={evalEmailInvalid ? "true" : "false"}
                aria-describedby={
                  evalEmailInvalid ? ids.evalEmailErr : undefined
                }
                onChange={(e) => setEvalEmail(e.target.value)}
                onBlur={() =>
                  setEvalTouched((prev) => ({ ...prev, email: true }))
                }
                placeholder="you@example.com"
                className={`w-full min-h-12 px-3.5 py-2.5 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 ${
                  evalEmailInvalid
                    ? "border-red-600 bg-red-50/40"
                    : "border-calm-blue-300"
                }`}
              />
              {evalEmailInvalid ? (
                <p
                  id={ids.evalEmailErr}
                  className="text-xs text-[#c8102e] font-medium mt-1"
                >
                  Please enter a valid email address.
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor={ids.evalCountries}
                className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
              >
                Country or countries involved{" "}
                <span className="font-normal text-calm-blue-600">
                  (optional)
                </span>
              </label>
              <input
                id={ids.evalCountries}
                name="countries"
                type="text"
                maxLength={120}
                enterKeyHint="next"
                value={evalCountries}
                onChange={(e) => setEvalCountries(e.target.value)}
                placeholder="e.g., United States, or UK citizen in Spain"
                className="w-full min-h-12 px-3.5 py-2.5 rounded-xl border border-calm-blue-300 bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-calm-blue-800 mb-1">
                Which best describes your situation?
              </legend>
              <div className="space-y-2">
                {CARE_SITUATION_OPTIONS.map((opt) => {
                  const radioId = `${baseId}-sit-${opt.value}`;
                  return (
                    <div key={opt.value} className="flex items-center gap-2.5">
                      <input
                        id={radioId}
                        type="radio"
                        name="situationType"
                        value={opt.value}
                        checked={evalSituationType === opt.value}
                        onChange={() => setEvalSituationType(opt.value)}
                        className="h-5 w-5 accent-calm-blue-800"
                      />
                      <label
                        htmlFor={radioId}
                        className="text-sm text-calm-blue-800 cursor-pointer py-1"
                      >
                        {opt.label}
                      </label>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor={ids.evalSituation}
                className="block text-sm font-semibold text-calm-blue-800 mb-1"
              >
                What are you dealing with right now?{" "}
                <span aria-hidden="true">*</span>
              </label>
              <p
                id={ids.evalSituationHelp}
                className="text-xs text-calm-blue-600 leading-relaxed mb-2"
              >
                Please do <strong>not</strong> send medical records, clinical
                diagnoses, passwords, PINs, or payment card numbers — we only
                need practical administrative context (such as the countries,
                institutions, or paperwork involved).
              </p>
              <textarea
                ref={evalSituationRef}
                id={ids.evalSituation}
                name="situation"
                required
                rows={5}
                minLength={CARE_MIN_SITUATION_CHARS}
                maxLength={CARE_MAX_SITUATION_CHARS}
                value={evalSituation}
                aria-invalid={evalSituationInvalid ? "true" : "false"}
                aria-describedby={
                  evalSituationInvalid
                    ? `${ids.evalSituationHelp} ${ids.evalSituationErr}`
                    : ids.evalSituationHelp
                }
                onChange={(e) => setEvalSituation(e.target.value)}
                onBlur={() =>
                  setEvalTouched((prev) => ({ ...prev, situation: true }))
                }
                placeholder="Briefly describe what happened, which country or state is involved, and what paperwork feels heaviest right now…"
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 ${
                  evalSituationInvalid
                    ? "border-red-600 bg-red-50/40"
                    : "border-calm-blue-300"
                }`}
              />
              {evalSituationInvalid ? (
                <p
                  id={ids.evalSituationErr}
                  className="text-xs text-[#c8102e] font-medium mt-1"
                >
                  Please share at least a sentence or two (minimum{" "}
                  {CARE_MIN_SITUATION_CHARS} characters).
                </p>
              ) : null}
            </div>

            <fieldset className="space-y-3 pt-2 border-t border-calm-blue-100">
              <legend className="text-sm font-semibold text-calm-blue-800">
                Required confirmations
              </legend>

              <div>
                <div className="flex items-start gap-3">
                  <input
                    ref={evalTermsRef}
                    id={ids.evalTerms}
                    name="termsAccepted"
                    type="checkbox"
                    required
                    checked={evalTermsAccepted}
                    aria-invalid={evalTermsInvalid ? "true" : "false"}
                    aria-describedby={
                      evalTermsInvalid ? ids.evalTermsErr : undefined
                    }
                    onChange={(e) => {
                      setEvalTermsAccepted(e.target.checked);
                      if (e.target.checked) {
                        setEvalTouched((prev) => ({ ...prev, terms: false }));
                      }
                    }}
                    className="mt-1 h-5 w-5 shrink-0 accent-calm-blue-800"
                  />
                  <label
                    htmlFor={ids.evalTerms}
                    className="text-xs sm:text-sm text-calm-blue-700 leading-relaxed cursor-pointer"
                  >
                    I accept the{" "}
                    <Link
                      href="/en/care/terms"
                      className="underline font-medium text-calm-blue-800"
                    >
                      Clarvia Care Terms
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/en/privacy"
                      className="underline font-medium text-calm-blue-800"
                    >
                      Privacy Policy
                    </Link>
                    , and understand Clarvia Care is best-effort administrative
                    support (not legal, tax, or medical advice) where I remain
                    responsible for reviewing and sending documents.
                  </label>
                </div>
                {evalTermsInvalid ? (
                  <p
                    id={ids.evalTermsErr}
                    className="text-xs text-[#c8102e] font-medium mt-1 pl-8"
                  >
                    Please accept the Clarvia Care Terms and Privacy Policy.
                  </p>
                ) : null}
              </div>

              <div>
                <div className="flex items-start gap-3">
                  <input
                    ref={evalAiRef}
                    id={ids.evalAi}
                    name="aiDraftingApproved"
                    type="checkbox"
                    required
                    checked={evalAiApproved}
                    aria-invalid={evalAiInvalid ? "true" : "false"}
                    aria-describedby={
                      evalAiInvalid ? ids.evalAiErr : undefined
                    }
                    onChange={(e) => {
                      setEvalAiApproved(e.target.checked);
                      if (e.target.checked) {
                        setEvalTouched((prev) => ({ ...prev, ai: false }));
                      }
                    }}
                    className="mt-1 h-5 w-5 shrink-0 accent-calm-blue-800"
                  />
                  <label
                    htmlFor={ids.evalAi}
                    className="text-xs sm:text-sm text-calm-blue-700 leading-relaxed cursor-pointer"
                  >
                    I approve Clarvia Care using third-party frontier artificial
                    intelligence / large language model tools alongside human
                    review to assist with research and drafting for my request
                    (which may involve processing outside the EEA under
                    provider-standard terms).
                  </label>
                </div>
                {evalAiInvalid ? (
                  <p
                    id={ids.evalAiErr}
                    className="text-xs text-[#c8102e] font-medium mt-1 pl-8"
                  >
                    Please confirm approval for AI-assisted research and
                    drafting.
                  </p>
                ) : null}
              </div>
            </fieldset>

            <Turnstile
              key={evalTurnstileKey}
              onVerify={handleTurnstileVerify}
            />

            <div aria-live="polite">
              {evalError ? (
                <p
                  role="alert"
                  className="text-[#c8102e] text-sm bg-red-50 p-3 rounded-xl border border-red-200"
                >
                  {evalError}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={evalStatus === "sending"}
              className="btn-primary text-base px-6 py-3.5 min-h-12 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {evalStatus === "sending"
                ? "Sending your evaluation request…"
                : "Send for free evaluation"}
            </button>
          </form>
        )}
      </section>

      {/* Quiet Secondary Path: Direct Subscription */}
      <section
        id="subscribe"
        aria-labelledby="subscribe-heading"
        className="scroll-mt-24 glass-panel p-6 sm:p-8 border border-calm-blue-200/80"
      >
        <h2
          id="subscribe-heading"
          className="text-xl sm:text-2xl font-semibold text-calm-blue-800 mb-2"
          style={headlineStyle}
        >
          Already sure you want us in your corner? Subscribe directly
        </h2>
        <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed mb-5">
          Subscribe via Stripe and we will immediately send a welcome email from
          Clarvia Care — simply hit Reply with your situation or forward
          whatever has arrived. Cancel anytime online with no minimum
          commitment.
        </p>

        <form
          noValidate
          aria-labelledby="subscribe-heading"
          onSubmit={handleCheckoutSubmit}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor={ids.subCurrency}
              className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
            >
              Billing currency
            </label>
            <select
              id={ids.subCurrency}
              name="currency"
              value={currency}
              onChange={(e) => setCurrency(parseCareCurrency(e.target.value))}
              className="w-full sm:max-w-md min-h-12 px-3.5 py-2.5 rounded-xl border border-calm-blue-300 bg-white text-base text-calm-blue-800 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400"
            >
              {CARE_CURRENCY_CODES.map((code) => (
                <option key={code} value={code}>
                  {CARE_PRICING[code].label}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="space-y-3 pt-2 border-t border-calm-blue-100">
            <legend className="text-sm font-semibold text-calm-blue-800">
              Required confirmations before checkout
            </legend>

            <div>
              <div className="flex items-start gap-3">
                <input
                  ref={subTermsRef}
                  id={ids.subTerms}
                  name="termsAndWithdrawalAccepted"
                  type="checkbox"
                  required
                  checked={subTermsAccepted}
                  aria-invalid={subTermsInvalid ? "true" : "false"}
                  aria-describedby={
                    subTermsInvalid ? ids.subTermsErr : undefined
                  }
                  onChange={(e) => {
                    setSubTermsAccepted(e.target.checked);
                    if (e.target.checked) {
                      setSubTouched((prev) => ({ ...prev, terms: false }));
                    }
                  }}
                  className="mt-1 h-5 w-5 shrink-0 accent-calm-blue-800"
                />
                <label
                  htmlFor={ids.subTerms}
                  className="text-xs sm:text-sm text-calm-blue-700 leading-relaxed cursor-pointer"
                >
                  I accept the{" "}
                  <Link
                    href="/en/care/terms"
                    className="underline font-medium text-calm-blue-800"
                  >
                    Clarvia Care Terms
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/en/privacy"
                    className="underline font-medium text-calm-blue-800"
                  >
                    Privacy Policy
                  </Link>
                  , ask Clarvia Care to begin service immediately, and
                  acknowledge that if I exercise an applicable 14-day EU
                  withdrawal right, a proportional amount may be retained for
                  work already performed.
                </label>
              </div>
              {subTermsInvalid ? (
                <p
                  id={ids.subTermsErr}
                  className="text-xs text-[#c8102e] font-medium mt-1 pl-8"
                >
                  Please accept the Clarvia Care Terms, Privacy Policy, and
                  immediate-start acknowledgement.
                </p>
              ) : null}
            </div>

            <div>
              <div className="flex items-start gap-3">
                <input
                  ref={subAiRef}
                  id={ids.subAi}
                  name="aiDraftingApproved"
                  type="checkbox"
                  required
                  checked={subAiApproved}
                  aria-invalid={subAiInvalid ? "true" : "false"}
                  aria-describedby={subAiInvalid ? ids.subAiErr : undefined}
                  onChange={(e) => {
                    setSubAiApproved(e.target.checked);
                    if (e.target.checked) {
                      setSubTouched((prev) => ({ ...prev, ai: false }));
                    }
                  }}
                  className="mt-1 h-5 w-5 shrink-0 accent-calm-blue-800"
                />
                <label
                  htmlFor={ids.subAi}
                  className="text-xs sm:text-sm text-calm-blue-700 leading-relaxed cursor-pointer"
                >
                  I approve Clarvia Care using third-party frontier artificial
                  intelligence / large language model tools alongside human
                  review to assist with research and drafting (which may involve
                  processing outside the EEA under provider-standard terms), and
                  will avoid sending medical records, clinical diagnoses,
                  passwords, PINs, or payment card numbers.
                </label>
              </div>
              {subAiInvalid ? (
                <p
                  id={ids.subAiErr}
                  className="text-xs text-[#c8102e] font-medium mt-1 pl-8"
                >
                  Please confirm approval for AI-assisted research and drafting.
                </p>
              ) : null}
            </div>
          </fieldset>

          <div aria-live="polite">
            {subError ? (
              <p
                role="alert"
                className="text-[#c8102e] text-sm bg-red-50 p-3 rounded-xl border border-red-200"
              >
                {subError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="submit"
              disabled={subStatus === "redirecting"}
              className="btn-secondary text-base px-6 py-3.5 min-h-12 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {subStatus === "redirecting"
                ? "Opening Stripe Checkout…"
                : `Subscribe — ${price.formattedMonthly}`}
            </button>
            <span className="text-xs text-calm-blue-600">
              Secure checkout via Stripe · Cancel anytime online · Prices shown
              are final (Clarvia ASBL is currently not VAT-registered)
            </span>
          </div>
        </form>
      </section>

      {/* Concise FAQ */}
      <section aria-labelledby="care-faq-heading" className="space-y-4">
        <h2
          id="care-faq-heading"
          className="text-2xl font-semibold text-calm-blue-800"
          style={headlineStyle}
        >
          Common questions
        </h2>

        <div className="space-y-3">
          {[
            {
              q: "How does canceling work?",
              a: "You can cancel anytime online using the Stripe billing portal link included in your welcome email — no phone calls or emails required. You remain covered through the end of your current billing month with no further charges. EU consumers can also use our online withdrawal form within the 14-day withdrawal period.",
            },
            {
              q: "Can other family members use the service too?",
              a: "Each subscription covers one person's affairs. To protect your privacy and avoid accidentally copying third parties on forwarded emails, Clarvia Care replies strictly to the sender (never Reply All). You are welcome to forward our emails and drafts to any family members you wish.",
            },
            {
              q: "How fast do you respond, and what if I have a large stack of paperwork?",
              a: "We aim to respond within 2 business days (and within 5 business days during busy periods or for more complex matters). When several items need attention at once, we work through your situation in order of urgency and importance and agree priorities with you.",
            },
            {
              q: "What happens to my emails and documents after I cancel?",
              a: "We keep case correspondence in Clarvia Care's dedicated mailbox so cleanup stays simple. Case emails from subscriptions that end in a given calendar quarter (and free evaluations inactive for 30 days) are deleted during the following calendar quarter, or sooner if you ask us to delete them immediately. Standard billing invoices remain retained under Luxembourg accounting law.",
            },
            {
              q: "What if my case needs a licensed lawyer, notary, or tax advisor?",
              a: "Clarvia Care does not provide legal, tax, notarial, financial, or medical advice. Whenever a step requires a licensed professional, we clearly flag the boundary and prepare a structured handoff brief (organized facts and exact questions) so you spend less on billable professional time.",
            },
          ].map((item) => (
            <div
              key={item.q}
              className="rounded-xl border border-calm-blue-200/80 bg-white/80 p-5"
            >
              <h3 className="text-base font-semibold text-calm-blue-800 mb-1.5">
                {item.q}
              </h3>
              <p className="text-sm text-calm-blue-700 leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>

        <p className="text-xs text-calm-blue-600 pt-2">
          Need to exercise a statutory withdrawal right?{" "}
          <Link
            href="/en/care/withdraw"
            className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
          >
            Withdraw from contract here
          </Link>
          {" · "}
          <Link
            href="/en/care/terms"
            className="underline font-medium text-calm-blue-800 hover:text-calm-blue-900"
          >
            Read full Clarvia Care Terms
          </Link>
        </p>
      </section>
    </div>
  );
}
