"use client";

import Link from "next/link";
import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import { headlineStyle } from "@/app/[lang]/data";
import Turnstile from "@/components/Turnstile";
import { trackEvent } from "@/lib/analytics";
import {
  DEMAND_POLL_OFFER_VERSION,
  DEMAND_POLL_TASK_OPTIONS,
  formatDemandPollContactMessage,
  type DemandPollTaskId,
} from "@/lib/demand-poll";
import { isPlausibleEmail } from "@/lib/email";
import { useForm } from "@/lib/useForm";

export default function GuideDemandPoll({
  slug,
  lang,
}: {
  slug: string;
  lang: string;
}) {
  const baseId = useId();
  const emailInputId = `${baseId}-poll-email`;
  const emailErrorId = `${baseId}-poll-email-error`;

  const [vote, setVote] = useState<"yes" | "no" | null>(null);
  const [selectedTasks, setSelectedTasks] = useState<DemandPollTaskId[]>([]);
  const [tasksSaved, setTasksSaved] = useState(false);

  const [email, setEmail] = useState("");
  const [emailShowError, setEmailShowError] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [botCheckError, setBotCheckError] = useState("");

  const emailForm = useForm();
  const emailRef = useRef<HTMLInputElement>(null);
  const voteIdRef = useRef<string | null>(null);
  const latestTasksRef = useRef<DemandPollTaskId[]>([]);
  const tasksSyncInFlightRef = useRef(false);
  const tasksNeedsResyncRef = useRef(false);

  const flushTasksSync = useCallback(async () => {
    const voteId = voteIdRef.current;
    if (!voteId) {
      tasksNeedsResyncRef.current = true;
      return;
    }
    if (tasksSyncInFlightRef.current) {
      tasksNeedsResyncRef.current = true;
      return;
    }
    tasksSyncInFlightRef.current = true;
    try {
      let lastOk = false;
      do {
        tasksNeedsResyncRef.current = false;
        const snapshot = latestTasksRef.current;
        try {
          const res = await fetch("/api/demand-poll", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "tasks",
              voteId,
              tasks: snapshot,
            }),
          });
          lastOk = res.ok;
        } catch {
          lastOk = false;
        }
      } while (tasksNeedsResyncRef.current);

      if (lastOk && !tasksNeedsResyncRef.current) {
        setTasksSaved(true);
      }
    } finally {
      tasksSyncInFlightRef.current = false;
    }
  }, []);

  function handleVote(choice: "yes" | "no") {
    if (vote !== null) return;
    setVote(choice);

    trackEvent("demand_poll_vote", {
      event_category: "demand_validation",
      guide_slug: slug,
      choice,
      offer_version: DEMAND_POLL_OFFER_VERSION,
    });

    void (async () => {
      try {
        const res = await fetch("/api/demand-poll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "vote",
            slug,
            locale: lang,
            choice,
            offerVersion: DEMAND_POLL_OFFER_VERSION,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { voteId?: unknown };
        if (typeof data.voteId === "string" && data.voteId.length > 0) {
          voteIdRef.current = data.voteId;
          if (tasksNeedsResyncRef.current) {
            tasksNeedsResyncRef.current = false;
            void flushTasksSync();
          }
        }
      } catch {
        /* non-blocking background telemetry */
      }
    })();
  }

  function handleToggleTask(taskId: DemandPollTaskId) {
    const current = latestTasksRef.current;
    const exists = current.includes(taskId);
    const nextTasks = exists
      ? current.filter((id) => id !== taskId)
      : [...current, taskId];

    latestTasksRef.current = nextTasks;
    setSelectedTasks(nextTasks);
    setTasksSaved(false);

    trackEvent("demand_poll_tasks", {
      event_category: "demand_validation",
      guide_slug: slug,
      tasks: nextTasks.join(","),
      task_count: nextTasks.length,
      offer_version: DEMAND_POLL_OFFER_VERSION,
    });

    void flushTasksSync();
  }

  const trimmedEmail = email.trim().toLowerCase();
  const emailValid = isPlausibleEmail(trimmedEmail);
  const emailInvalid = emailShowError && !emailValid;

  const handleTurnstileVerify = useCallback((next: string | null) => {
    setTurnstileToken(next);
    if (next) {
      setBotCheckError("");
    }
  }, []);

  function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    if (emailForm.status === "sending" || emailForm.status === "sent") return;

    if (!emailValid) {
      setEmailShowError(true);
      emailRef.current?.focus();
      return;
    }

    if (!turnstileToken) {
      setBotCheckError("Please wait a moment for the bot check to finish, then try again.");
      if (turnstileToken === null) {
        setTurnstileToken("");
        setTurnstileKey((n) => n + 1);
      }
      return;
    }

    setBotCheckError("");
    emailForm.submit(
      "/api/contact",
      {
        name: "Guide demand poll respondent",
        email: trimmedEmail,
        subject: `Paid admin support interest ($500 pilot): ${slug}`,
        message: formatDemandPollContactMessage(slug, selectedTasks),
        locale: "en",
        inquiryType: "paid_support_interest",
        turnstileToken,
      },
      () => {
        trackEvent("demand_poll_email", {
          event_category: "demand_validation",
          guide_slug: slug,
          offer_version: DEMAND_POLL_OFFER_VERSION,
        });
      },
      () => {
        setTurnstileToken("");
        setTurnstileKey((n) => n + 1);
      },
    );
  }

  const alertMessage = botCheckError || emailForm.errorMsg;

  const offerCapabilities = [
    "Map out every administrative step needed for your exact situation",
    "Contact government agencies to clarify requirements and exact filing addresses",
    "Pre-fill the required forms for you to review and send",
    "Gather quotes from licensed attorneys or psychologists for regulated areas, with our neutral summary",
  ] as const;

  return (
    <section
      id="demand-poll"
      aria-labelledby="demand-poll-heading"
      className="my-10 rounded-2xl border border-calm-lilac-300 border-l-4 border-l-calm-lilac-600 bg-gradient-to-br from-calm-lilac-50 via-white to-calm-lilac-100/75 p-6 sm:p-7 shadow-md ring-1 ring-calm-lilac-200/70"
    >
      <div className="inline-flex items-center gap-1.5 rounded-full bg-calm-lilac-100 border border-calm-lilac-200 px-3 py-1 text-xs font-semibold tracking-wide text-calm-lilac-600 mb-3">
        <svg
          className="w-3.5 h-3.5 shrink-0"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM9 7a1 1 0 112 0 1 1 0 01-2 0zm0 3a1 1 0 012 0v3a1 1 0 11-2 0v-3z"
            clipRule="evenodd"
          />
        </svg>
        <span>Quick Reader Question · Helps Shape Clarvia</span>
      </div>
      <h2
        id="demand-poll-heading"
        className="text-xl sm:text-2xl font-semibold text-calm-blue-800 mb-3"
        style={headlineStyle}
      >
        Would you pay for hands-on help with the paperwork?
      </h2>

      {vote === null ? (
        <div>
          <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed">
            Our guides and checklists always stay 100% free. We are exploring an
            optional <strong>one-time $500 administrative support service</strong>{" "}
            (helping fund our free public guides) where Clarvia would:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-4 list-none p-0">
            {offerCapabilities.map((item) => (
              <li
                key={item}
                className="rounded-xl border border-calm-lilac-200/80 bg-white/85 px-3.5 py-2.5 text-sm text-calm-blue-800 flex items-start gap-2.5 leading-snug"
              >
                <span
                  className="text-calm-lilac-600 font-semibold shrink-0"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="pt-4 border-t border-calm-lilac-200/80">
            <p className="text-sm font-semibold text-calm-blue-800 mb-3">
              If this were available today, would you use it?
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => handleVote("yes")}
                className="btn-primary text-sm px-5 py-2.5 min-h-11 inline-flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-calm-blue-500 focus:ring-offset-2"
              >
                Yes, I’d pay $500 for this
              </button>
              <button
                type="button"
                onClick={() => handleVote("no")}
                className="btn-secondary text-sm px-5 py-2.5 min-h-11 inline-flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-calm-blue-500 focus:ring-offset-2"
              >
                No, the free guide is enough
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {vote === "no" ? (
        <div role="status" className="rounded-xl bg-white/90 border border-calm-lilac-200 p-4">
          <p className="text-sm font-medium text-calm-blue-800">
            Thank you, that helps. Our checklists and guides will always stay 100% free.
          </p>
        </div>
      ) : null}

      {vote === "yes" ? (
        <div className="space-y-5">
          <p role="status" className="text-sm font-medium text-calm-blue-800">
            Thank you, that really helps us decide what to build.
          </p>

          <div>
            <p className="text-sm font-semibold text-calm-blue-800 mb-2">
              Which parts would help you most?{" "}
              <span className="font-normal text-calm-blue-600">
                (optional, select all that apply)
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMAND_POLL_TASK_OPTIONS.map((opt) => {
                const isSelected = selectedTasks.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleToggleTask(opt.id)}
                    className={`text-left text-xs sm:text-sm rounded-xl border px-3.5 py-2 min-h-11 transition-colors inline-flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-calm-blue-500 focus:ring-offset-1 ${
                      isSelected
                        ? "bg-calm-blue-800 text-white border-calm-blue-800 font-medium"
                        : "bg-calm-blue-50/70 hover:bg-calm-blue-100/70 text-calm-blue-800 border-calm-blue-200"
                    }`}
                  >
                    <span aria-hidden="true">{isSelected ? "✓" : "+"}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
            {tasksSaved ? (
              <p className="text-xs text-calm-blue-600 mt-1.5" role="status">
                Preferences saved.
              </p>
            ) : null}
          </div>

          {emailForm.status === "sent" ? (
            <div
              role="status"
              className="rounded-xl bg-white/90 border border-calm-lilac-200 p-4"
            >
              <p className="text-sm font-medium text-calm-blue-800">
                Thank you. We will reach out if we can help with your case.
              </p>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={handleEmailSubmit}
              className="pt-4 border-t border-calm-lilac-200/80 space-y-3"
            >
              <div>
                <label
                  htmlFor={emailInputId}
                  className="block text-sm font-semibold text-calm-blue-800 mb-1.5"
                >
                  Want us to reach out personally if we can help with your case?{" "}
                  <span className="font-normal text-calm-blue-600">(optional)</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    ref={emailRef}
                    id={emailInputId}
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    aria-invalid={emailInvalid ? "true" : "false"}
                    aria-describedby={emailInvalid ? emailErrorId : undefined}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEmail(val);
                      if (emailShowError && isPlausibleEmail(val.trim().toLowerCase())) {
                        setEmailShowError(false);
                      }
                    }}
                    className={`flex-1 min-h-11 px-3.5 py-2 rounded-xl border bg-white text-sm text-calm-blue-800 placeholder:text-calm-blue-400 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400 focus:border-transparent ${
                      emailInvalid ? "border-red-600 bg-red-50/40" : "border-calm-blue-200"
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={emailForm.status === "sending"}
                    className="btn-primary text-sm px-5 py-2.5 min-h-11 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {emailForm.status === "sending" ? "Sending..." : "Keep me posted"}
                  </button>
                </div>
                {emailInvalid ? (
                  <p id={emailErrorId} className="text-xs text-[#c8102e] font-medium mt-1">
                    Please enter a valid email address.
                  </p>
                ) : null}
              </div>

              <Turnstile key={turnstileKey} onVerify={handleTurnstileVerify} />

              {alertMessage ? (
                <p
                  role="alert"
                  className="text-[#c8102e] text-xs sm:text-sm bg-red-50 p-3 rounded-lg border border-red-200"
                >
                  {alertMessage}
                </p>
              ) : null}

              <p className="text-xs text-calm-blue-600 leading-relaxed">
                We will only use your email to follow up about this service (see our{" "}
                <Link href="/en/privacy" className="underline hover:text-calm-blue-800">
                  Privacy Policy
                </Link>
                ). Practical administrative support only. Regulated legal or clinical work
                is always handled by licensed professionals.
              </p>
            </form>
          )}
        </div>
      ) : null}
    </section>
  );
}
