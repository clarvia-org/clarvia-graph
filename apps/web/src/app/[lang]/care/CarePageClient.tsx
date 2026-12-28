"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { headlineStyle } from "@/app/[lang]/data";
import {
  CARE_PRICING,
  countryLabelFromGuideSlug,
  parseCareCurrency,
  sanitizeCareSlugParam,
  type CareCurrencyCode,
} from "@/lib/care";
import CareDirectSubscribeForm from "./CareDirectSubscribeForm";
import CareEvaluationForm from "./CareEvaluationForm";
import CareSuccessBanner from "./CareSuccessBanner";

const CARE_FAQS = [
  {
    q: "Why does Clarvia offer a paid option alongside its free guides?",
    a: "Our 1,000+ public guides and Ask Clarvia are free for everyone, and always will be. Even with clear guides, not every family has the time, energy, language comfort, or headspace during serious illness or bereavement to track down institutions and prepare every letter and form alone. Clarvia Care lets us help those families personally while covering the real time and research costs involved. Any surplus is reinvested entirely in Clarvia's mission to keep our public tools free and ad-free.",
  },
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
    a: "Clarvia Care does not provide legal, tax, notarial, financial, or medical advice. Whenever a step requires a licensed professional, we clearly flag the boundary and prepare a structured handoff brief (organized facts and exact questions) so you can make the most of your time with a professional.",
  },
] as const;

function CareQuerySync({
  onSync,
}: {
  onSync: (currency: CareCurrencyCode | null, slug: string) => void;
}) {
  const searchParams = useSearchParams();
  const rawCurrency = searchParams.get("currency");
  const rawFrom = searchParams.get("from");

  useEffect(() => {
    const nextCurrency = rawCurrency ? parseCareCurrency(rawCurrency) : null;
    const nextSlug = sanitizeCareSlugParam(rawFrom);
    onSync(nextCurrency, nextSlug);
  }, [rawCurrency, rawFrom, onSync]);

  return null;
}

export default function CarePageClient({
  enrollmentPaused = false,
}: {
  enrollmentPaused?: boolean;
}) {
  const [currency, setCurrency] = useState<CareCurrencyCode>("eur");
  const [sourceSlug, setSourceSlug] = useState("");
  const price = CARE_PRICING[currency];

  const handleQuerySync = useCallback(
    (nextCurrency: CareCurrencyCode | null, nextSlug: string) => {
      if (nextCurrency) setCurrency(nextCurrency);
      if (nextSlug) setSourceSlug(nextSlug);
    },
    [],
  );

  return (
    <div className="space-y-12">
      <Suspense fallback={null}>
        <CareQuerySync onSync={handleQuerySync} />
        <CareSuccessBanner />
      </Suspense>

      {enrollmentPaused ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-amber-300 bg-amber-50/95 p-5 sm:p-6 text-sm sm:text-base text-amber-950 leading-relaxed"
        >
          <p className="font-semibold mb-1">
            Clarvia Care is currently at capacity for new subscriptions
          </p>
          <p>
            Our{" "}
            <Link href="/en/guidance" className="underline font-medium">
              1,000+ free public guides
            </Link>{" "}
            and{" "}
            <Link href="/ask?lang=en" className="underline font-medium">
              Ask Clarvia
            </Link>{" "}
            remain available right now. You can also submit a free evaluation
            below to be contacted when space opens.
          </p>
        </div>
      ) : null}

      <section className="glass-panel p-6 sm:p-8 border border-white/80">
        <div className="inline-flex items-center rounded-full bg-calm-lilac-100 border border-calm-lilac-200 px-3 py-1 text-xs font-semibold text-calm-lilac-700 mb-4">
          Clarvia Care · Serious-illness &amp; bereavement paperwork help (English)
        </div>

        <h1
          className="text-3xl sm:text-5xl font-semibold tracking-tight text-calm-blue-800 mb-4 text-balance"
          style={headlineStyle}
        >
          Clarvia has your back. For as long as it takes.
        </h1>

        <p className="text-base sm:text-lg text-calm-blue-700 leading-relaxed mb-5 text-pretty">
          When someone is seriously ill or has died, the paperwork can feel like
          a second full-time job. You don&apos;t have to figure it all out
          alone. Send us the letters, forms, and questions that are weighing on
          you. We&apos;ll research what needs doing, find the right offices and
          deadlines, and prepare the administrative letters and draft forms for
          you to review, sign, and send.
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
          <span>
            {enrollmentPaused
              ? "Currently at capacity (waitlist open)"
              : "Free evaluation first"}
          </span>
        </div>

        <div className="flex flex-col items-start gap-3">
          <a
            href="#evaluate"
            className="btn-primary text-base px-6 py-3.5 min-h-12 inline-flex items-center justify-center"
          >
            {enrollmentPaused
              ? "Tell us about your situation — Join waitlist"
              : "Tell us about your situation — Free evaluation"}
          </a>
          {enrollmentPaused ? null : (
            <p className="text-sm text-calm-blue-600">
              Already know you want our help?{" "}
              <a
                href="#subscribe"
                className="font-semibold text-calm-blue-800 underline hover:text-calm-blue-900"
              >
                Subscribe directly ({price.formattedMonthly}) →
              </a>
            </p>
          )}
        </div>

        <p className="text-xs sm:text-sm text-calm-blue-600 leading-relaxed mt-6 pt-4 border-t border-calm-blue-100">
          Clarvia is a small Luxembourg nonprofit (Clarvia ASBL, R.C.S.
          Luxembourg F15680). Our{" "}
          <Link href="/en/guidance" className="underline hover:text-calm-blue-800">
            public guides
          </Link>{" "}
          and{" "}
          <Link href="/ask?lang=en" className="underline hover:text-calm-blue-800">
            Ask Clarvia
          </Link>{" "}
          are free for everyone. For families who would like personal help with
          their paperwork, we offer Clarvia Care to a limited number of families
          at a time. Your subscription helps cover our running costs and keeps
          our free guidance available to everyone.
        </p>
      </section>

      <section
        aria-labelledby="care-continuity-heading"
        className="grid grid-cols-1 md:grid-cols-2 gap-5"
      >
        <div className="rounded-2xl border border-calm-lilac-200 bg-white/90 p-5 sm:p-6 shadow-sm">
          <h2
            id="care-continuity-heading"
            className="text-xl font-semibold text-calm-blue-800 mb-2.5"
            style={headlineStyle}
          >
            You don&apos;t have to start from scratch every time
          </h2>
          <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed">
            We keep track of your situation, what you&apos;ve already done, and
            what&apos;s still outstanding. When another letter arrives or an
            institution replies, simply forward it to us. We&apos;ll pick up
            where we left off.
          </p>
        </div>

        <div className="rounded-2xl border border-calm-blue-200/80 bg-calm-blue-50/55 p-5 sm:p-6">
          <h2
            className="text-xl font-semibold text-calm-blue-800 mb-2.5"
            style={headlineStyle}
          >
            What might that look like?
          </h2>
          <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed">
            Perhaps your father has died in Spain, you&apos;re living in the UK,
            and you&apos;ve received a letter from his pension provider that you
            don&apos;t understand. We can explain what they&apos;re asking for,
            identify the documents needed, find where to send them, and prepare
            a factual draft reply. When they respond, we&apos;re still here to
            help.
          </p>
        </div>
      </section>

      <section aria-labelledby="care-scope-heading" className="space-y-5">
        <h2
          id="care-scope-heading"
          className="text-2xl sm:text-3xl font-semibold text-calm-blue-800"
          style={headlineStyle}
        >
          What Clarvia Care covers
        </h2>

        <div className="rounded-2xl border border-emerald-200 bg-white/85 p-5 sm:p-6">
          <h3 className="text-base font-semibold text-emerald-950 mb-3">
            Included in Clarvia Care
          </h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-calm-blue-700 leading-relaxed list-disc pl-5">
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
              Pre-filling routine administrative forms from facts you provide,
              clearly marked as drafts for you to check, sign, and send.
            </li>
            <li>
              Explaining confusing administrative letters or notices you forward
              to us and preparing factual replies.
            </li>
            <li>
              Flagging matters that cross into legal, notarial, or tax territory
              and preparing a structured{" "}
              <strong>Professional Handoff Brief</strong> (organized facts and
              exact questions) so you can make the most of your time with a
              professional.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-calm-blue-200 bg-calm-blue-50/50 p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-calm-blue-800 mb-1.5">
            Where we draw the line
          </h3>
          <p className="text-sm text-calm-blue-700 leading-relaxed">
            Clarvia Care covers practical administrative research and factual
            correspondence only — not legal, tax, notarial, financial, medical,
            or psychological advice, court filings, or acting under Power of
            Attorney. Whenever a step requires a licensed professional, we flag
            it clearly and prepare a structured handoff brief for your advisor.
          </p>
          <details className="mt-3">
            <summary className="text-xs sm:text-sm font-medium text-calm-blue-800 underline cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-calm-lilac-400 rounded">
              See full list of what is not included (regulated &amp; legal work)
            </summary>
            <ul className="mt-3 space-y-2 text-sm text-calm-blue-700 leading-relaxed list-disc pl-5">
              <li>
                Individualized legal advice, decisions affecting legal rights or
                obligations, interpreting wills or trusts, or handling contested
                estates.
              </li>
              <li>
                Drafting legal instruments, formal court or probate filings
                (such as Grant of Probate or court petitions), reserved legal
                work, or legal demand letters.
              </li>
              <li>
                Formal tax returns, estate tax planning, or regulated financial,
                investment, medical, or psychological advice.
              </li>
              <li>
                Signing, filing, or contacting agencies under Power of Attorney
                or acting as executor, agent, or fiduciary.
              </li>
              <li>
                Taking custody of funds or original identity/civil documents.
              </li>
              <li>
                Guaranteed outcomes or zero-error accuracy — Clarvia Care is
                best-effort, and you remain responsible for verifying and
                sending documents.
              </li>
            </ul>
          </details>
        </div>

        <dl className="glass-panel p-5 sm:p-6 border border-white/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="font-semibold text-calm-blue-800 mb-1">
              One person&apos;s affairs · Share freely with family
            </dt>
            <dd className="text-calm-blue-700 leading-relaxed">
              Each subscription covers the administrative affairs of one
              seriously or terminally ill or deceased person. For privacy, we
              reply strictly to the sender (never Reply All); you are welcome to
              forward our emails and drafts to any family members you wish.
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
              Availability &amp; languages
            </dt>
            <dd className="text-calm-blue-700 leading-relaxed">
              Available in English to a limited number of families at a time; we
              may temporarily pause new subscriptions when capacity is full.
              Billing is available in EUR, USD, GBP, CAD, AUD, or CHF.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-calm-blue-800 mb-1">
              Prefer to handle things yourself?
            </dt>
            <dd className="text-calm-blue-700 leading-relaxed">
              <Link href="/ask?lang=en" className="underline text-calm-blue-800">
                Ask Clarvia
              </Link>{" "}
              and our{" "}
              <Link href="/en/guidance" className="underline text-calm-blue-800">
                1,000+ public guides
              </Link>{" "}
              are always available free of charge.
            </dd>
          </div>
        </dl>
      </section>

      <CareEvaluationForm
        currency={currency}
        sourceSlug={sourceSlug}
        prefilledCountries={countryLabelFromGuideSlug(sourceSlug)}
      />

      <CareDirectSubscribeForm
        currency={currency}
        onCurrencyChange={setCurrency}
        sourceSlug={sourceSlug}
        enrollmentPaused={enrollmentPaused}
      />

      <section aria-labelledby="care-faq-heading" className="space-y-4">
        <h2
          id="care-faq-heading"
          className="text-2xl font-semibold text-calm-blue-800"
          style={headlineStyle}
        >
          Common questions
        </h2>

        <div className="space-y-3">
          {CARE_FAQS.map((item) => (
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
