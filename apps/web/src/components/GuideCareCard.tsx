import CareCtaLink from "@/components/CareCtaLink";
import { headlineStyle } from "@/app/[lang]/data";
import {
  CARE_PRICING,
  careCurrencyForGuide,
  careHrefForGuide,
} from "@/lib/care";

export interface GuideCareCardProps {
  guide: {
    slug: string;
    countryOfDeathCode: string;
    citizenshipCountryCode: string;
  };
}

export default function GuideCareCard({ guide }: GuideCareCardProps) {
  const currency = careCurrencyForGuide(guide);
  const price = CARE_PRICING[currency];
  const href = careHrefForGuide(guide);

  return (
    <section
      id="clarvia-care"
      aria-labelledby="guide-care-heading"
      className="my-10 rounded-2xl border border-calm-lilac-300 border-l-4 border-l-calm-lilac-600 bg-gradient-to-br from-calm-lilac-50 via-white to-calm-blue-50/75 p-6 sm:p-7 shadow-sm ring-1 ring-calm-lilac-200/60"
    >
      <div className="inline-flex items-center gap-1.5 rounded-full bg-calm-lilac-100 border border-calm-lilac-200 px-3 py-1 text-xs font-semibold tracking-wide text-calm-lilac-700 mb-3">
        <span>Clarvia Care · Optional personal paperwork help</span>
      </div>

      <h2
        id="guide-care-heading"
        className="text-xl sm:text-2xl font-semibold text-calm-blue-800 mb-2.5 text-balance"
        style={headlineStyle}
      >
        Clarvia has your back. For as long as it takes.
      </h2>

      <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed mb-3">
        Need personal help with the paperwork? Clarvia Care researches the
        official offices and deadlines for your situation and prepares factual
        administrative letters and routine draft forms for you to review, sign,
        and send — flagging anything that needs a lawyer, notary, or tax
        advisor.
      </p>

      <p className="text-sm font-semibold text-calm-blue-800 mb-4">
        {price.formattedMonthly} · Cancel anytime online · Start with a free
        evaluation first
      </p>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <CareCtaLink
          href={href}
          sourceSurface="guide_post_checklist"
          guideSlug={guide.slug}
          currency={currency}
          className="btn-primary text-sm px-5 py-2.5 min-h-12 inline-flex items-center justify-center whitespace-nowrap"
        >
          See how Clarvia Care works →
        </CareCtaLink>
        <span className="text-xs text-calm-blue-600">
          Covers one person&apos;s affairs · Forward our replies freely to
          family
        </span>
      </div>

      <p className="text-xs text-calm-blue-600 leading-relaxed pt-3 border-t border-calm-lilac-200/70">
        Operated by Clarvia ASBL (Luxembourg nonprofit, R.C.S. Luxembourg
        F15680). Offered to a limited number of families at a time; your
        subscription helps cover our running costs and keep Ask Clarvia and our
        public guides free for everyone. Best-effort administrative support, not
        legal, tax, or medical advice.
      </p>
    </section>
  );
}
