"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type MutableRefObject,
} from "react";
import { currentAskSource } from "@/lib/ask-source";
import { isPlausibleEmail } from "@/lib/email";
import Turnstile from "@/components/Turnstile";
import { ASK_SUBMITTED_STORAGE_KEY } from "@/lib/analytics";
import { MIN_QUESTION_CHARS, PLACE_HINT_RE } from "@/lib/ask-entry";
import type { AskFormCopy } from "@/lib/ask-entry-copy";

export type AskFormHandle = {
  fillQuestion: (value: string) => void;
};

export default function AskForm({
  copy,
  onSuccess,
  formId = "ask-us",
  fillQuestionRef,
  locale = "en",
}: {
  copy: AskFormCopy;
  onSuccess: () => void;
  formId?: string;
  fillQuestionRef?: MutableRefObject<AskFormHandle | null>;
  locale?: string;
}) {
  const baseId = useId();
  const questionErrorId = `${baseId}-question-error`;
  const emailErrorId = `${baseId}-email-error`;
  const consentErrorId = `${baseId}-consent-error`;
  const consentCheckboxId = `${baseId}-consent`;

  const [question, setQuestion] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState<string | null>("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);

  const [questionEdited, setQuestionEdited] = useState(false);
  const [questionShowError, setQuestionShowError] = useState(false);
  const [emailEdited, setEmailEdited] = useState(false);
  const [emailShowError, setEmailShowError] = useState(false);
  const [consentShowError, setConsentShowError] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const questionRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorIsBotCheckRef = useRef(false);

  useEffect(() => {
    if (!fillQuestionRef) return;
    fillQuestionRef.current = { fillQuestion: setQuestion };
    return () => {
      fillQuestionRef.current = null;
    };
  }, [fillQuestionRef]);

  useEffect(() => {
    return () => {
      if (announceTimerRef.current) {
        clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  const trimmedQuestion = question.trim();
  const validEmail = isPlausibleEmail(email.trim().toLowerCase());
  const longEnough = trimmedQuestion.length >= MIN_QUESTION_CHARS;
  const showMinHint = trimmedQuestion.length > 0 && !longEnough;
  const showPlaceHint = longEnough && !PLACE_HINT_RE.test(trimmedQuestion);

  const questionInvalid = questionShowError && !longEnough;
  const emailInvalid = emailShowError && !validEmail;
  const consentInvalid = consentShowError && !consent;

  const questionErrorText = copy.error(
    "Please describe your situation in at least a sentence or two.",
  );
  const emailErrorText = copy.error("Please enter a valid email address.");
  const consentErrorText = copy.error("Consent is required.");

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

  const handleTurnstileVerify = useCallback((next: string | null) => {
    setToken(next);
    if (next && errorIsBotCheckRef.current) {
      errorIsBotCheckRef.current = false;
      setErrorMsg("");
      setStatus((prev) => (prev === "error" ? "idle" : prev));
    }
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;

    const qFail = !longEnough;
    const eFail = !validEmail;
    const cFail = !consent;

    setQuestionShowError(qFail);
    setEmailShowError(eFail);
    setConsentShowError(cFail);

    if (qFail || eFail || cFail) {
      clearPoliteAnnouncement();
      if (qFail) {
        questionRef.current?.focus();
      } else if (eFail) {
        emailRef.current?.focus();
      } else if (cFail) {
        consentRef.current?.focus();
      }
      return;
    }

    if (!token) {
      errorIsBotCheckRef.current = true;
      setErrorMsg(copy.error("Bot check failed"));
      setStatus("error");
      if (token === null) {
        setToken("");
        setTurnstileKey((n) => n + 1);
      }
      return;
    }

    errorIsBotCheckRef.current = false;
    setStatus("sending");
    setErrorMsg("");
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          question: trimmedQuestion,
          consent: true,
          turnstileToken: token ?? "",
          locale,
          source: currentAskSource(),
        }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(
          typeof payload.error === "string" ? payload.error : "Something went wrong.",
        );
      }
      try {
        sessionStorage.setItem(ASK_SUBMITTED_STORAGE_KEY, "1");
      } catch {
        /* private mode */
      }
      onSuccess();
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : "Something went wrong.";
      errorIsBotCheckRef.current = raw === "Bot check failed";
      setErrorMsg(copy.error(raw));
      setStatus("error");
      setToken("");
      setTurnstileKey((n) => n + 1);
    }
  }

  return (
    <form
      id={formId}
      noValidate
      onSubmit={onSubmit}
      className="glass-panel p-6 sm:p-8 max-w-2xl mx-auto text-start scroll-mt-24"
    >
      <div aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      <label htmlFor="ask-question" className="block text-sm font-semibold text-calm-blue-800 mb-1.5">
        {copy.situationLabel}
      </label>
      <textarea
        ref={questionRef}
        id="ask-question"
        rows={6}
        required
        minLength={MIN_QUESTION_CHARS}
        value={question}
        aria-invalid={questionInvalid ? "true" : "false"}
        aria-describedby={questionInvalid ? questionErrorId : undefined}
        onChange={(e) => {
          const val = e.target.value;
          setQuestion(val);
          setQuestionEdited(true);
          if (questionShowError && val.trim().length >= MIN_QUESTION_CHARS) {
            setQuestionShowError(false);
            clearPoliteAnnouncement();
          }
        }}
        onBlur={() => {
          if (questionEdited && !longEnough) {
            setQuestionShowError(true);
            schedulePoliteAnnouncement(questionErrorText);
          }
        }}
        placeholder={copy.situationPlaceholder}
        className={`w-full px-4 py-3 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent resize-y min-h-[8rem] ${
          questionInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
        }`}
      />
      {questionInvalid ? (
        <p id={questionErrorId} className="text-sm text-[#c8102e] font-medium mt-2">
          {questionErrorText}
        </p>
      ) : (
        showMinHint && <p className="text-sm text-calm-blue-500 mt-2">{copy.minHint}</p>
      )}
      {showPlaceHint && <p className="text-sm text-calm-blue-500 mt-2">{copy.placeHint}</p>}

      <label htmlFor="ask-email" className="block text-sm font-semibold text-calm-blue-800 mt-5 mb-1.5">
        {copy.emailLabel}
      </label>
      <input
        ref={emailRef}
        id="ask-email"
        type="email"
        required
        autoComplete="email"
        value={email}
        aria-invalid={emailInvalid ? "true" : "false"}
        aria-describedby={emailInvalid ? emailErrorId : undefined}
        onChange={(e) => {
          const val = e.target.value;
          setEmail(val);
          setEmailEdited(true);
          if (emailShowError && isPlausibleEmail(val.trim().toLowerCase())) {
            setEmailShowError(false);
            clearPoliteAnnouncement();
          }
        }}
        onBlur={() => {
          if (emailEdited && !validEmail) {
            setEmailShowError(true);
            schedulePoliteAnnouncement(emailErrorText);
          }
        }}
        placeholder={copy.emailPlaceholder}
        className={`w-full px-4 py-3 rounded-xl border bg-white text-base text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent ${
          emailInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
        }`}
      />
      {emailInvalid && (
        <p id={emailErrorId} className="text-sm text-[#c8102e] font-medium mt-2">
          {emailErrorText}
        </p>
      )}

      <div className="mt-5 flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex-1">
          <label
            htmlFor={consentCheckboxId}
            className="flex items-start gap-3 text-sm text-calm-blue-700 leading-relaxed cursor-pointer"
          >
            <input
              ref={consentRef}
              id={consentCheckboxId}
              type="checkbox"
              required
              checked={consent}
              aria-invalid={consentInvalid ? "true" : "false"}
              aria-describedby={consentInvalid ? consentErrorId : undefined}
              onChange={(e) => {
                const next = e.target.checked;
                setConsent(next);
                if (next) {
                  setConsentShowError(false);
                  clearPoliteAnnouncement();
                } else {
                  setConsentShowError(true);
                  schedulePoliteAnnouncement(consentErrorText);
                }
              }}
              className="mt-1 h-4 w-4 rounded border-calm-blue-300 text-calm-lilac-600 focus:ring-calm-lilac-400"
            />
            <span>
              {copy.consent}{" "}
              <a href={copy.privacyHref} className="underline hover:text-calm-blue-900">
                {copy.privacy}
              </a>
            </span>
          </label>
          {consentInvalid && (
            <p id={consentErrorId} className="text-sm text-[#c8102e] font-medium mt-2">
              {consentErrorText}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={status === "sending"}
          className="btn-primary px-8 py-3 text-base whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed sm:self-end"
        >
          {status === "sending" ? copy.sending : copy.submit}
        </button>
      </div>

      <div className="mt-4">
        <Turnstile key={turnstileKey} onVerify={handleTurnstileVerify} />
      </div>

      {errorMsg && (
        <p className="text-[#c8102e] text-sm bg-red-50 p-3 rounded-lg border border-red-200 mt-4" role="alert">
          {errorMsg}
        </p>
      )}

      <p className="text-sm text-calm-blue-500 text-center mt-5 leading-relaxed">{copy.formFooter}</p>
    </form>
  );
}
