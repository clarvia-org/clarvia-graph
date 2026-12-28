"use client";

import Link from "next/link";
import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import { headlineStyle } from "@/app/[lang]/data";
import Turnstile from "@/components/Turnstile";
import { trackCareEvalSubmit } from "@/lib/analytics";
import {
  CARE_MAX_SITUATION_CHARS,
  CARE_MIN_SITUATION_CHARS,
  CARE_SITUATION_OPTIONS,
  type CareCurrencyCode,
  type CareSituationType,
} from "@/lib/care";
import { isPlausibleEmail } from "@/lib/email";

interface CareEvaluationFormProps {
  currency: CareCurrencyCode;
  sourceSlug: string;
  prefilledCountries: string;
}

export default function CareEvaluationForm({
  currency,
  sourceSlug,
  prefilledCountries,
}: CareEvaluationFormProps) {
  const baseId = useId();
  const [email, setEmail] = useState("");
  const [countriesOverride, setCountriesOverride] = useState<string | null>(
    null,
  );
  const [situationType, setSituationType] =
    useState<CareSituationType>("after_death");
  const [situation, setSituation] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [aiApproved, setAiApproved] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [touched, setTouched] = useState({
    email: false,
    situation: false,
    terms: false,
    ai: false,
  });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [errorMsg, setErrorMsg] = useState("");
  const [caseRef, setCaseRef] = useState("");

  const emailRef = useRef<HTMLInputElement>(null);
  const situationRef = useRef<HTMLTextAreaElement>(null);
  const termsRef = useRef<HTMLInputElement>(null);
  const aiRef = useRef<HTMLInputElement>(null);

  const countries = countriesOverride ?? prefilledCountries;
  const emailValid = isPlausibleEmail(email.trim().toLowerCase());
  const situationValid =
    situation.trim().length >= CARE_MIN_SITUATION_CHARS &&
    situation.trim().length <= CARE_MAX_SITUATION_CHARS;

  const emailInvalid = touched.email && !emailValid;
  const situationInvalid = touched.situation && !situationValid;
  const termsInvalid = touched.terms && !termsAccepted;
  const aiInvalid = touched.ai && !aiApproved;

  const handleTurnstileVerify = useCallback((token: string | null) => {
    setTurnstileToken(token);
    if (token) setErrorMsg("");
  }, []);

  function resetBotWidget() {
    setTurnstileToken("");
    setTurnstileKey((k) => k + 1);
  }

  function validateFields(): boolean {
    setTouched({ email: true, situation: true, terms: true, ai: true });
    if (!emailValid) {
      emailRef.current?.focus();
      return false;
    }
    if (!situationValid) {
      situationRef.current?.focus();
      return false;
    }
    if (!termsAccepted) {
      termsRef.current?.focus();
      return false;
    }
    if (!aiApproved) {
      aiRef.current?.focus();
      return false;
    }
    return true;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending" || status === "sent") return;
    if (!validateFields()) return;

    if (!turnstileToken) {
      setErrorMsg(
        "Please wait a moment for the bot check to finish, then try again.",
      );
      if (turnstileToken === null) resetBotWidget();
      return;
    }

    setStatus("sending");
    setErrorMsg("");

    try {
      const res = await fetch("/api/care/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          countries: countries.trim(),
          situationType,
          situation: situation.trim(),
          currency,
          sourceSlug,
          termsAccepted: true,
          aiDraftingApproved: true,
          turnstileToken,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        caseRef?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setStatus("error");
        setErrorMsg(
          json.error ||
            "We could not submit your request right now. Please try again.",
        );
        resetBotWidget();
        return;
      }

      setCaseRef(json.caseRef || "");
      setStatus("sent");
      trackCareEvalSubmit({
        situation_type: situationType,
        currency,
        guide_slug: sourceSlug || undefined,
      });
    } catch {
      setStatus("error");
      setErrorMsg("Network error. Please try again.");
      resetBotWidget();
    }
  }

  const ids = {
    email: `${baseId}-email`,
    emailErr: `${baseId}-email-err`,
    countries: `${baseId}-countries`,
    situation: `${baseId}-situation`,
    situationErr: `${baseId}-situation-err`,
    situationHelp: `${baseId}-situation-help`,
    terms: `${baseId}-terms`,
    termsErr: `${baseId}-terms-err`,
    ai: `${baseId}-ai`,
    aiErr: `${baseId}-ai-err`,
  };

  return (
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
        Tell us briefly what you&apos;re dealing with. We&apos;ll look at your
        situation, flag anything that may need prompt attention, suggest a
        practical first step, and explain exactly what we could take off your
        plate. No card required, no obligation to subscribe.
      </p>

      {status === "sent" ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 space-y-2"
        >
          <p className="text-base font-semibold text-emerald-950">
            Thank you — we have received your evaluation request
            {caseRef ? ` (${caseRef})` : ""}.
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
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor={ids.email}
              className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
            >
              Your email address <span aria-hidden="true">*</span>
            </label>
            <input
              ref={emailRef}
              id={ids.email}
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              value={email}
              aria-invalid={emailInvalid ? "true" : "false"}
              aria-describedby={emailInvalid ? ids.emailErr : undefined}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              placeholder="you@example.com"
              className={`w-full min-h-12 px-3.5 py-2.5 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 ${
                emailInvalid
                  ? "border-red-600 bg-red-50/40"
                  : "border-calm-blue-300"
              }`}
            />
            {emailInvalid ? (
              <p
                id={ids.emailErr}
                className="text-xs text-[#c8102e] font-medium mt-1"
              >
                Please enter a valid email address.
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor={ids.countries}
              className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
            >
              Country or countries involved{" "}
              <span className="font-normal text-calm-blue-600">(optional)</span>
            </label>
            <input
              id={ids.countries}
              name="countries"
              type="text"
              maxLength={120}
              enterKeyHint="next"
              value={countries}
              onChange={(e) => setCountriesOverride(e.target.value)}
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
                      checked={situationType === opt.value}
                      onChange={() => setSituationType(opt.value)}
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
              htmlFor={ids.situation}
              className="block text-sm font-semibold text-calm-blue-800 mb-1"
            >
              What are you dealing with right now?{" "}
              <span aria-hidden="true">*</span>
            </label>
            <p
              id={ids.situationHelp}
              className="text-xs text-calm-blue-600 leading-relaxed mb-2"
            >
              Please do <strong>not</strong> send medical records, clinical
              diagnoses, passwords, PINs, or payment card numbers — we only need
              practical administrative context (such as the countries,
              institutions, or paperwork involved).
            </p>
            <textarea
              ref={situationRef}
              id={ids.situation}
              name="situation"
              required
              rows={5}
              minLength={CARE_MIN_SITUATION_CHARS}
              maxLength={CARE_MAX_SITUATION_CHARS}
              value={situation}
              aria-invalid={situationInvalid ? "true" : "false"}
              aria-describedby={
                situationInvalid
                  ? `${ids.situationHelp} ${ids.situationErr}`
                  : ids.situationHelp
              }
              onChange={(e) => setSituation(e.target.value)}
              onBlur={() =>
                setTouched((prev) => ({ ...prev, situation: true }))
              }
              placeholder="Briefly describe what happened, which country or state is involved, and what paperwork feels heaviest right now…"
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 ${
                situationInvalid
                  ? "border-red-600 bg-red-50/40"
                  : "border-calm-blue-300"
              }`}
            />
            {situationInvalid ? (
              <p
                id={ids.situationErr}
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
                  ref={termsRef}
                  id={ids.terms}
                  name="termsAccepted"
                  type="checkbox"
                  required
                  checked={termsAccepted}
                  aria-invalid={termsInvalid ? "true" : "false"}
                  aria-describedby={termsInvalid ? ids.termsErr : undefined}
                  onChange={(e) => {
                    setTermsAccepted(e.target.checked);
                    if (e.target.checked) {
                      setTouched((prev) => ({ ...prev, terms: false }));
                    }
                  }}
                  className="mt-1 h-5 w-5 shrink-0 accent-calm-blue-800"
                />
                <label
                  htmlFor={ids.terms}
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
              {termsInvalid ? (
                <p
                  id={ids.termsErr}
                  className="text-xs text-[#c8102e] font-medium mt-1 pl-8"
                >
                  Please accept the Clarvia Care Terms and Privacy Policy.
                </p>
              ) : null}
            </div>

            <div>
              <div className="flex items-start gap-3">
                <input
                  ref={aiRef}
                  id={ids.ai}
                  name="aiDraftingApproved"
                  type="checkbox"
                  required
                  checked={aiApproved}
                  aria-invalid={aiInvalid ? "true" : "false"}
                  aria-describedby={aiInvalid ? ids.aiErr : undefined}
                  onChange={(e) => {
                    setAiApproved(e.target.checked);
                    if (e.target.checked) {
                      setTouched((prev) => ({ ...prev, ai: false }));
                    }
                  }}
                  className="mt-1 h-5 w-5 shrink-0 accent-calm-blue-800"
                />
                <label
                  htmlFor={ids.ai}
                  className="text-xs sm:text-sm text-calm-blue-700 leading-relaxed cursor-pointer"
                >
                  I agree that Clarvia Care may use third-party AI tools to
                  assist with research and drafting (a person reviews every
                  substantive reply before it is sent; processing may take place
                  outside the EEA under the AI provider&apos;s standard terms,
                  as described in our{" "}
                  <Link
                    href="/en/privacy"
                    className="underline font-medium text-calm-blue-800"
                  >
                    Privacy Policy
                  </Link>
                  ).
                </label>
              </div>
              {aiInvalid ? (
                <p
                  id={ids.aiErr}
                  className="text-xs text-[#c8102e] font-medium mt-1 pl-8"
                >
                  Please confirm approval for AI-assisted research and drafting.
                </p>
              ) : null}
            </div>
          </fieldset>

          <Turnstile key={turnstileKey} onVerify={handleTurnstileVerify} />

          {errorMsg ? (
            <p
              role="alert"
              className="text-[#c8102e] text-sm bg-red-50 p-3 rounded-xl border border-red-200"
            >
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={status === "sending"}
            className="btn-primary text-base px-6 py-3.5 min-h-12 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === "sending"
              ? "Sending your evaluation request…"
              : "Send for free evaluation"}
          </button>
        </form>
      )}
    </section>
  );
}
