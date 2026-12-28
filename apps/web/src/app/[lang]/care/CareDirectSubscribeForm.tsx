"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { headlineStyle } from "@/app/[lang]/data";
import { trackCareCheckoutStart } from "@/lib/analytics";
import {
  CARE_CURRENCY_CODES,
  CARE_PRICING,
  parseCareCurrency,
  type CareCurrencyCode,
} from "@/lib/care";

interface CareDirectSubscribeFormProps {
  currency: CareCurrencyCode;
  onCurrencyChange: (next: CareCurrencyCode) => void;
  sourceSlug: string;
  enrollmentPaused?: boolean;
}

export default function CareDirectSubscribeForm({
  currency,
  onCurrencyChange,
  sourceSlug,
  enrollmentPaused = false,
}: CareDirectSubscribeFormProps) {
  const baseId = useId();
  const price = CARE_PRICING[currency];

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [aiApproved, setAiApproved] = useState(false);
  const [touched, setTouched] = useState({ terms: false, ai: false });
  const [status, setStatus] = useState<"idle" | "redirecting" | "error">(
    "idle",
  );
  const [errorMsg, setErrorMsg] = useState("");

  const termsRef = useRef<HTMLInputElement>(null);
  const aiRef = useRef<HTMLInputElement>(null);

  const termsInvalid = touched.terms && !termsAccepted;
  const aiInvalid = touched.ai && !aiApproved;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === "redirecting") return;

    setTouched({ terms: true, ai: true });
    if (!termsAccepted) {
      termsRef.current?.focus();
      return;
    }
    if (!aiApproved) {
      aiRef.current?.focus();
      return;
    }

    setStatus("redirecting");
    setErrorMsg("");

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
        setStatus("error");
        setErrorMsg(
          json.error ||
            "Could not start checkout right now. Please try again shortly.",
        );
        return;
      }

      window.location.href = json.url;
    } catch {
      setStatus("error");
      setErrorMsg("Network error while starting checkout. Please try again.");
    }
  }

  const ids = {
    currency: `${baseId}-currency`,
    terms: `${baseId}-terms`,
    termsErr: `${baseId}-terms-err`,
    ai: `${baseId}-ai`,
    aiErr: `${baseId}-ai-err`,
  };

  if (enrollmentPaused) {
    return (
      <section
        id="subscribe"
        aria-labelledby="subscribe-heading"
        className="scroll-mt-24 glass-panel p-6 sm:p-8 border border-calm-blue-200/80 space-y-3"
      >
        <h2
          id="subscribe-heading"
          className="text-xl sm:text-2xl font-semibold text-calm-blue-800"
          style={headlineStyle}
        >
          Direct subscriptions are temporarily paused
        </h2>
        <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed">
          We only take on a limited number of families at a time so each case
          receives personal attention. New subscriptions are currently paused
          while our capacity is full.
        </p>
        <p className="text-sm text-calm-blue-700 leading-relaxed">
          You can still{" "}
          <a
            href="#evaluate"
            className="font-semibold underline text-calm-blue-800"
          >
            submit a free evaluation above
          </a>{" "}
          to be notified when space opens, or use our free{" "}
          <Link
            href="/en/guidance"
            className="font-semibold underline text-calm-blue-800"
          >
            public guides
          </Link>{" "}
          and{" "}
          <Link
            href="/ask?lang=en"
            className="font-semibold underline text-calm-blue-800"
          >
            Ask Clarvia
          </Link>{" "}
          right away.
        </p>
      </section>
    );
  }

  return (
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
        Clarvia Care — simply hit Reply with the administrative paperwork on
        your plate or forward any letters you need help unpacking. Cancel
        anytime online with no minimum commitment.
      </p>

      <form
        noValidate
        aria-labelledby="subscribe-heading"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <div>
          <label
            htmlFor={ids.currency}
            className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
          >
            Billing currency
          </label>
          <select
            id={ids.currency}
            name="currency"
            value={currency}
            onChange={(e) => onCurrencyChange(parseCareCurrency(e.target.value))}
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
                ref={termsRef}
                id={ids.terms}
                name="termsAndWithdrawalAccepted"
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
                , ask Clarvia Care to begin service immediately, and acknowledge
                that if I exercise an applicable 14-day EU withdrawal right, a
                proportional amount may be retained for work already performed.
              </label>
            </div>
            {termsInvalid ? (
              <p
                id={ids.termsErr}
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
                I agree that Clarvia Care may use third-party AI tools to assist
                with research and drafting (a person reviews every substantive
                reply before it is sent; processing may take place outside the
                EEA under the AI provider&apos;s standard terms, as described in
                our{" "}
                <Link
                  href="/en/privacy"
                  className="underline font-medium text-calm-blue-800"
                >
                  Privacy Policy
                </Link>
                ), and I will avoid sending medical records, clinical diagnoses,
                passwords, PINs, or payment card numbers.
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

        {errorMsg ? (
          <p
            role="alert"
            className="text-[#c8102e] text-sm bg-red-50 p-3 rounded-xl border border-red-200"
          >
            {errorMsg}
          </p>
        ) : null}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="submit"
            disabled={status === "redirecting"}
            className="btn-secondary text-base px-6 py-3.5 min-h-12 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === "redirecting"
              ? "Opening Stripe Checkout…"
              : `Subscribe — ${price.formattedMonthly}`}
          </button>
          <span className="text-xs text-calm-blue-600">
            Secure checkout via Stripe · Cancel anytime online · Final amount
            billed (no VAT charged)
          </span>
        </div>
      </form>
    </section>
  );
}
