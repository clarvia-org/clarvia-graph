"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { headlineStyle } from "@/app/[lang]/data";
import { trackCareSubscribed } from "@/lib/analytics";
import { CARE_TRACKED_STORAGE_PREFIX } from "@/lib/care";

interface VerifiedSubscription {
  payment_status: string | null;
  status: string | null;
  amount: number | null;
  currency: string;
  portal_url: string | null;
}

function recordSubscribedOnce(
  sessionId: string,
  data: VerifiedSubscription,
): void {
  const storageKey = `${CARE_TRACKED_STORAGE_PREFIX}${sessionId}`;
  try {
    if (localStorage.getItem(storageKey) === "1") return;
  } catch {
    /* storage unavailable */
  }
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

export function resolveBannerCopy(
  verifiedSub: VerifiedSubscription | null,
  fetchDone: boolean,
): { heading: string; body: string } {
  if (verifiedSub?.payment_status === "paid") {
    return {
      heading: "Welcome to Clarvia Care — your subscription is active",
      body: `Your ${verifiedSub.currency} ${verifiedSub.amount ?? ""}/month subscription is confirmed. Look out for your welcome email from Clarvia Care — just hit Reply whenever you are ready to tell us what administrative paperwork is on your plate or forward any letters you need help unpacking.`,
    };
  }
  if (fetchDone && verifiedSub !== null) {
    return {
      heading: "Thank you — your payment is being confirmed",
      body: "Your checkout is complete and payment is currently settling with your bank or card issuer. As soon as Stripe confirms payment, we will send your welcome email from Clarvia Care.",
    };
  }
  if (fetchDone) {
    return {
      heading: "Thank you — please check your inbox",
      body: "Once Stripe confirms payment, you will receive a welcome email from Clarvia Care. Simply reply to that email to tell us what administrative paperwork is on your plate or forward any letters you need help unpacking.",
    };
  }
  return {
    heading: "Confirming your Clarvia Care subscription…",
    body: "Once Stripe confirms payment, you will receive a welcome email from Clarvia Care. Simply reply to that email to tell us what administrative paperwork is on your plate or forward any letters you need help unpacking.",
  };
}

export default function CareSuccessBanner() {
  const searchParams = useSearchParams();
  const subscribedFlag = searchParams.get("subscribed") === "true";
  const sessionId = searchParams.get("session_id")?.trim() || "";
  const hasValidSessionId = sessionId.startsWith("cs_") && sessionId.length <= 200;

  const [verifiedSub, setVerifiedSub] = useState<VerifiedSubscription | null>(
    null,
  );
  const [fetchDone, setFetchDone] = useState(!hasValidSessionId);

  useEffect(() => {
    if (!subscribedFlag || !hasValidSessionId) return;
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch(
          `/api/care/checkout?session_id=${encodeURIComponent(sessionId)}`,
        );
        if (!res.ok) return;
        const data = (await res.json()) as VerifiedSubscription;
        if (cancelled) return;
        setVerifiedSub(data);
        if (data.payment_status === "paid") {
          recordSubscribedOnce(sessionId, data);
        }
      } finally {
        if (!cancelled) setFetchDone(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [subscribedFlag, hasValidSessionId, sessionId]);

  if (!subscribedFlag) return null;

  const { heading, body } = resolveBannerCopy(verifiedSub, fetchDone);

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-emerald-300 bg-emerald-50/90 p-6 shadow-sm space-y-3"
    >
      <h2
        className="text-xl font-semibold text-emerald-950"
        style={headlineStyle}
      >
        {heading}
      </h2>
      <p className="text-sm sm:text-base text-emerald-900 leading-relaxed">
        {body}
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
  );
}
