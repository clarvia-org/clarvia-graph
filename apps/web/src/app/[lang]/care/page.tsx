import { Suspense } from "react";
import { type Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { pageMetadata } from "@/lib/page-meta";
import FooterSection from "../sections/FooterSection";
import CarePageClient from "./CarePageClient";

const CANONICAL_URL = "https://clarvia.org/en/care";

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
    title: "Clarvia Care — Hands-On Bereavement & Illness Paperwork Support",
    description:
      "Clarvia has your back. For as long as it takes. Optional €149/month hands-on administrative research and document drafting by Clarvia ASBL, with a free evaluation first and cancel anytime online.",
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
          "Optional monthly hands-on administrative research, deadline mapping, and document drafting for families facing serious illness or bereavement. Operated by Clarvia ASBL.",
        url: CANONICAL_URL,
        provider: {
          "@id": "https://clarvia.org/#organization",
        },
        offers: {
          "@type": "Offer",
          price: "149",
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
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
        <Suspense fallback={<div className="min-h-96" />}>
          <CarePageClient />
        </Suspense>
      </main>
      <FooterSection lang="en" />
    </>
  );
}
