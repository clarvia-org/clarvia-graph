import { type Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { isCareEnrollmentPaused } from "@/lib/care";
import { pageMetadata } from "@/lib/page-meta";
import FooterSection from "../sections/FooterSection";
import CarePageClient from "./CarePageClient";

const CANONICAL_URL = "https://clarvia.org/en/care";

export const dynamic = "force-dynamic";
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
    pathAfterLang: "care",
    title: "Clarvia Care — Personal Bereavement & Illness Paperwork Support",
    description:
      "Clarvia has your back. For as long as it takes. Personal serious-illness and bereavement paperwork support from Clarvia ASBL (€149/month, cancel anytime online), with a free evaluation first.",
    translated: false,
  });
}

export default async function CarePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "en") notFound();

  const enrollmentPaused = isCareEnrollmentPaused();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Clarvia",
            item: "https://clarvia.org/en",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Clarvia Care",
            item: CANONICAL_URL,
          },
        ],
      },
      {
        "@type": "Service",
        "@id": `${CANONICAL_URL}#service`,
        name: "Clarvia Care",
        description:
          "Optional monthly hands-on administrative research, deadline mapping, and factual correspondence drafting for families facing serious illness or bereavement. Operated by Clarvia ASBL.",
        url: CANONICAL_URL,
        provider: {
          "@id": "https://clarvia.org/#organization",
        },
        offers: {
          "@type": "Offer",
          price: "149",
          priceCurrency: "EUR",
          availability: enrollmentPaused
            ? "https://schema.org/OutOfStock"
            : "https://schema.org/LimitedAvailability",
          url: CANONICAL_URL,
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Header lang="en" />
      <main
        id="main-content"
        className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 relative z-10"
      >
        <CarePageClient enrollmentPaused={enrollmentPaused} />
      </main>
      <FooterSection lang="en" />
    </>
  );
}
