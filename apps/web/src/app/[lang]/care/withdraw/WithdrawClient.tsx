"use client";

import Link from "next/link";
import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import { headlineStyle } from "@/app/[lang]/data";
import Turnstile from "@/components/Turnstile";
import { isPlausibleEmail } from "@/lib/email";

export default function WithdrawClient() {
  const baseId = useId();
  const [step, setStep] = useState<"details" | "confirm" | "done">("details");
  const [email, setEmail] = useState("");
  const [customerReference, setCustomerReference] = useState("");
  const [reason, setReason] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);

  const [turnstileToken, setTurnstileToken] = useState<string | null>("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receipt, setReceipt] = useState<{
    withdrawalRef: string;
    receivedAtUtc: string;
  } | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null);

  const emailValid = isPlausibleEmail(email.trim().toLowerCase());
  const emailInvalid = emailTouched && !emailValid;

  const handleTurnstileVerify = useCallback((token: string | null) => {
    setTurnstileToken(token);
    if (token) setErrorMsg("");
  }, []);

  function handleStepOne(e: FormEvent) {
    e.preventDefault();
    setEmailTouched(true);
    if (!emailValid) {
      emailRef.current?.focus();
      return;
    }
    setErrorMsg("");
    setStep("confirm");
    requestAnimationFrame(() => confirmHeadingRef.current?.focus());
  }

  async function handleConfirmSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    if (!turnstileToken) {
      setErrorMsg(
        "Please wait a moment for the bot check to finish, then confirm again.",
      );
      if (turnstileToken === null) {
        setTurnstileToken("");
        setTurnstileKey((k) => k + 1);
      }
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/care/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          customerReference: customerReference.trim(),
          reason: reason.trim(),
          confirmed: true,
          turnstileToken,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        withdrawalRef?: string;
        receivedAtUtc?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setSubmitting(false);
        setErrorMsg(
          json.error ||
            "Could not process your withdrawal request right now. Please try again.",
        );
        setTurnstileToken("");
        setTurnstileKey((k) => k + 1);
        return;
      }

      setReceipt({
        withdrawalRef: json.withdrawalRef || "",
        receivedAtUtc: json.receivedAtUtc || new Date().toISOString(),
      });
      setSubmitting(false);
      setStep("done");
    } catch {
      setSubmitting(false);
      setErrorMsg("Network error. Please try again.");
      setTurnstileToken("");
      setTurnstileKey((k) => k + 1);
    }
  }

  const emailId = `${baseId}-email`;
  const emailErrId = `${baseId}-email-err`;
  const refId = `${baseId}-ref`;
  const reasonId = `${baseId}-reason`;

  if (step === "done" && receipt) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 sm:p-8 space-y-4"
      >
        <h2
          className="text-2xl font-semibold text-emerald-950"
          style={headlineStyle}
        >
          Withdrawal request received
        </h2>
        <p className="text-sm sm:text-base text-emerald-900 leading-relaxed">
          We have sent an immediate confirmation receipt to{" "}
          <strong>{email.trim().toLowerCase()}</strong>.
        </p>
        <dl className="text-sm text-emerald-950 space-y-1 bg-white/75 rounded-xl p-4 border border-emerald-200">
          <div>
            <dt className="inline font-semibold">Reference: </dt>
            <dd className="inline">{receipt.withdrawalRef}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">Received (UTC): </dt>
            <dd className="inline">{receipt.receivedAtUtc}</dd>
          </div>
        </dl>
        <p className="text-sm text-emerald-900 leading-relaxed">
          Our team will cancel your subscription immediately and confirm any
          applicable refund by email.
        </p>
        <p className="pt-2">
          <Link
            href="/en/care"
            className="text-sm font-semibold underline text-emerald-950"
          >
            Return to Clarvia Care
          </Link>
        </p>
      </div>
    );
  }

  if (step === "confirm") {
    return (
      <form
        noValidate
        onSubmit={handleConfirmSubmit}
        className="rounded-2xl border border-calm-blue-200 bg-white/95 p-6 sm:p-8 shadow-sm space-y-5"
      >
        <h2
          ref={confirmHeadingRef}
          tabIndex={-1}
          className="text-2xl font-semibold text-calm-blue-800 focus:outline-none"
          style={headlineStyle}
        >
          Step 2 of 2: Confirm contract withdrawal
        </h2>
        <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed">
          Please confirm that you wish to withdraw from your Clarvia Care
          subscription for{" "}
          <strong className="text-calm-blue-800">
            {email.trim().toLowerCase()}
          </strong>
          {customerReference.trim()
            ? ` (reference: ${customerReference.trim()})`
            : ""}
          . We will send an immediate timestamped acknowledgment to this email
          address.
        </p>

        <Turnstile key={turnstileKey} onVerify={handleTurnstileVerify} />

        <div aria-live="polite">
          {errorMsg ? (
            <p
              role="alert"
              className="text-[#c8102e] text-sm bg-red-50 p-3 rounded-xl border border-red-200"
            >
              {errorMsg}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary text-base px-6 py-3 min-h-12 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Confirming withdrawal…" : "Confirm withdrawal"}
          </button>
          <button
            type="button"
            onClick={() => setStep("details")}
            className="btn-secondary text-sm px-5 py-3 min-h-12"
          >
            Back to edit details
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleStepOne}
      className="rounded-2xl border border-calm-blue-200 bg-white/95 p-6 sm:p-8 shadow-sm space-y-5"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-calm-blue-500">
        Step 1 of 2 · Contract identification
      </p>

      <div>
        <label
          htmlFor={emailId}
          className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
        >
          Email address used for your Clarvia Care subscription{" "}
          <span aria-hidden="true">*</span>
        </label>
        <input
          ref={emailRef}
          id={emailId}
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
          aria-describedby={emailInvalid ? emailErrId : undefined}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setEmailTouched(true)}
          placeholder="you@example.com"
          className={`w-full min-h-12 px-3.5 py-2.5 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 ${
            emailInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-300"
          }`}
        />
        {emailInvalid ? (
          <p
            id={emailErrId}
            className="text-xs text-[#c8102e] font-medium mt-1"
          >
            Please enter a valid email address.
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={refId}
          className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
        >
          Your name or case / invoice reference{" "}
          <span className="font-normal text-calm-blue-600">(optional)</span>
        </label>
        <input
          id={refId}
          name="customerReference"
          type="text"
          maxLength={120}
          value={customerReference}
          onChange={(e) => setCustomerReference(e.target.value)}
          placeholder="Optional — helps us match your subscription quickly"
          className="w-full min-h-12 px-3.5 py-2.5 rounded-xl border border-calm-blue-300 bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400"
        />
      </div>

      <div>
        <label
          htmlFor={reasonId}
          className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
        >
          Optional note{" "}
          <span className="font-normal text-calm-blue-600">
            (not required to withdraw)
          </span>
        </label>
        <textarea
          id={reasonId}
          name="reason"
          rows={3}
          maxLength={2000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Optional — e.g., let us know if you also want your case emails deleted immediately"
          className="w-full px-3.5 py-2.5 rounded-xl border border-calm-blue-300 bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400"
        />
      </div>

      <button type="submit" className="btn-primary text-base px-6 py-3 min-h-12">
        Review withdrawal
      </button>
    </form>
  );
}
