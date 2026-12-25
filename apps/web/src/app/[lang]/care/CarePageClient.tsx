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

export default function CarePageClient() {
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

      <CareEvaluationForm
        currency={currency}
        sourceSlug={sourceSlug}
        prefilledCountries={countryLabelFromGuideSlug(sourceSlug)}
      />

      <CareDirectSubscribeForm
        currency={currency}
        onCurrencyChange={setCurrency}
        sourceSlug={sourceSlug}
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
