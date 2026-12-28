import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { pageMetadata } from "@/lib/page-meta";
import { headlineStyle } from "../../data";
import FooterSection from "../../sections/FooterSection";

export const dynamicParams = false;

export function generateStaticParams(): Array<{ lang: string }> {
  return [{ lang: "en" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "en") return {};

  return pageMetadata({
    lang: "en",
    pathAfterLang: "care/terms",
    title: "Clarvia Care Service Terms — Clarvia ASBL",
    description:
      "Service terms for Clarvia Care, Clarvia ASBL's optional hands-on administrative support subscription: scope, best-effort basis, user responsibility, cancellation, withdrawal, and privacy.",
    translated: false,
  });
}

export default async function CareTermsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "en") notFound();

  const sections: ReadonlyArray<{ heading: string; body: readonly string[] }> =
    [
      {
        heading: "1. Operator, nonprofit purpose, and tax treatment",
        body: [
          "Clarvia Care is operated by CLARVIA ASBL, an independent non-profit association (Association sans but lucratif) registered in Luxembourg under R.C.S. Luxembourg F15680, with registered office at 46, Rue de la Lavande, L-1923 Luxembourg.",
          "Clarvia ASBL's published guidance library and Ask Clarvia are free for everyone. Clarvia Care is an optional paid hands-on support service offered to a limited number of families at a time to help cover running costs, with any surplus reinvested entirely in Clarvia's nonprofit mission. Clarvia Care supports families preparing practical administrative affairs ahead during serious or terminal illness, as well as managing practical administrative tasks after a death.",
          "Clarvia Care is personally researched and prepared by Clarvia staff, using artificial intelligence tools solely as internal research and drafting aids under human review.",
          "Clarvia ASBL operates under Luxembourg's small-enterprise VAT exemption (Article 57bis of the amended Luxembourg VAT Law of 12 February 1979) and does not charge VAT; displayed monthly prices are the full amount billed unless applicable tax rules change. Subscription payments are service fees, not tax-deductible charitable donations.",
        ],
      },
      {
        heading: "2. What Clarvia Care provides (and does not provide)",
        body: [
          "Clarvia Care provides practical administrative research, factual administrative correspondence, and routine pre-filled administrative draft forms in English for the affairs of one seriously ill or deceased person per subscription, compiled strictly from information you supply and publicly available official instructions. This includes identifying applicable administrative steps, locating official offices, portals, addresses, and deadlines, unpacking administrative correspondence you forward to us, and preparing factual draft letters or routine forms for you to review, sign, and send.",
          "Clarvia Care is NOT a law firm, notary, tax advisor, fiduciary, financial advisor, healthcare provider, counselling service, or emergency service. Using Clarvia Care does not create an attorney-client, fiduciary, agency, mandate, or clinical relationship. We do not provide individualized legal, tax, notarial, financial, banking, succession, medical, or psychological advice; we do not make decisions affecting legal rights or obligations; we do not perform reserved legal activities or draft legal instruments (such as wills, deeds, contracts, formal legal notices, demand letters, or court/probate filings); we do not prepare formal tax returns; we do not sign or submit filings on your behalf under Power of Attorney; and we do not hold funds or original documents.",
          "Any practical care or hospital communication notes prepared at your request are strictly administrative preference summaries for your review, never clinical instructions or medical advice. Whenever a matter crosses beyond practical administration and involves legal rights, legal obligations, reserved professional work, or formal tax filings, we will flag the boundary clearly, refer you to a qualified licensed professional, and can prepare a structured Professional Handoff Brief summarizing your facts and questions for your chosen advisor.",
        ],
      },
      {
        heading: "3. Best-effort basis and your responsibility",
        body: [
          "Clarvia Care is provided on a best-effort basis. Official rules, forms, fees, portals, and deadlines can change without notice, and our research or drafted documents may contain mistakes or omissions.",
          "You remain solely responsible for checking all facts, verifying statutory deadlines and official requirements, and deciding whether to sign and submit any letter, form, or filing.",
        ],
      },
      {
        heading: "4. Communication, capacity, family sharing, and turnaround",
        body: [
          "Once you request a free evaluation or subscribe, correspondence takes place by email in English. To protect privacy and prevent unintended disclosure to third parties on forwarded threads, Clarvia Care replies strictly to the sender (never Reply All). You are welcome to forward our emails and drafts to any family members you wish at no additional cost.",
          "Because Clarvia Care is offered to a limited number of families at a time so our free public resources remain our primary focus, Clarvia ASBL may temporarily pause new subscriptions when capacity is full and reserves the right to decline or refund any request that falls outside scope or practical capacity.",
          "We work through your situation in order of urgency and importance, progressing the most pressing matters first and agreeing priorities with you when several items need attention.",
          "We aim to respond within 2 business days (and within 5 business days during busy periods or for more complex matters). Where research or drafting takes longer, we will explain the next steps and expected timing. Response aims are not legally binding turnaround guarantees.",
        ],
      },
      {
        heading: "5. AI-assisted drafting and data minimization",
        body: [
          "Clarvia Care uses third-party artificial intelligence and large language model tools alongside human review to assist with research, analysis, and document drafting. Every substantive outgoing reply is reviewed by our team before sending. Depending on the tool used, processing may occur outside the European Economic Area and provider-standard terms may apply, as described in our Privacy Policy.",
          "Please do not send medical records, clinical diagnoses, passwords, PINs, or payment card numbers. Share only the practical administrative information needed for us to help.",
        ],
      },
      {
        heading: "6. Subscription billing, cancellation, and statutory withdrawal",
        body: [
          "Clarvia Care is billed monthly in advance via Stripe in the currency you select at checkout (€149, $159, £129, CA$219, A$249, or CHF 149 per month) with no minimum term. You can cancel anytime online using the Stripe billing portal link sent in your welcome email; no further renewals will be charged, and access continues through the end of your current paid billing month.",
          "If you are a consumer in the European Union, you have a 14-day statutory right of withdrawal from the date of subscription. You can exercise this right easily via our online withdrawal form (Withdraw from contract). Because you request Clarvia Care to begin work immediately when subscribing, if you withdraw within 14 days after work has begun, Clarvia ASBL may retain an amount proportionate to the work already performed before your withdrawal notice.",
          "Clarvia ASBL reserves the right to end a subscription and issue an appropriate refund if a case falls outside our scope, cannot be supported effectively, or involves misuse.",
        ],
      },
      {
        heading: "7. Privacy and quarterly deletion",
        body: [
          "Case correspondence is stored in Clarvia Care's dedicated mailbox. Once a subscription ends (or a free evaluation has been inactive for 30 days), the case emails are scheduled for deletion during the following calendar quarter, or sooner upon request under GDPR Article 17. Standard billing and invoice records are retained separately as required under Luxembourg accounting law.",
        ],
      },
      {
        heading: "8. Limitation of liability and governing law",
        body: [
          "To the maximum extent permitted by applicable law, Clarvia ASBL is not liable for indirect or consequential losses, missed statutory deadlines, or decisions by third-party institutions or authorities, and our total aggregate liability arising out of Clarvia Care is capped at the subscription fees you paid during the three months preceding the claim. Nothing in these terms limits liability where limitation is prohibited by mandatory law (including death, personal injury, fraud, or willful misconduct).",
          "These terms are governed by Luxembourg law, without depriving consumers of mandatory protections under the laws of their country of habitual residence where applicable.",
        ],
      },
    ];

  return (
    <>
      <Header lang="en" />
      <main
        id="main-content"
        className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-16 relative z-10"
      >
        <p className="text-sm text-calm-blue-600 mb-4">
          <Link href="/en/care" className="underline hover:text-calm-blue-800">
            ← Back to Clarvia Care
          </Link>
        </p>

        <h1
          className="text-3xl sm:text-4xl font-semibold tracking-tight mb-2 text-calm-blue-800"
          style={headlineStyle}
        >
          Clarvia Care Service Terms
        </h1>
        <p className="text-sm font-medium text-calm-blue-500 mb-10">
          Version: clarvia-care-terms-v2 · Last updated: 28 December 2026
        </p>

        <div className="space-y-8 text-base leading-relaxed text-calm-blue-700">
          {sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2
                className="text-xl font-semibold text-calm-blue-800"
                style={headlineStyle}
              >
                {section.heading}
              </h2>
              {section.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-calm-blue-200 flex flex-wrap gap-4 text-sm font-medium">
          <Link
            href="/en/care/withdraw"
            className="underline text-calm-blue-800 hover:text-calm-blue-900"
          >
            Withdraw from contract
          </Link>
          <Link
            href="/en/privacy"
            className="underline text-calm-blue-800 hover:text-calm-blue-900"
          >
            Privacy Policy
          </Link>
          <Link
            href="/en/legal"
            className="underline text-calm-blue-800 hover:text-calm-blue-900"
          >
            Legal Notice &amp; AI Transparency
          </Link>
          <Link
            href="/en/contact"
            className="underline text-calm-blue-800 hover:text-calm-blue-900"
          >
            Contact form
          </Link>
        </div>
      </main>
      <FooterSection lang="en" />
    </>
  );
}
