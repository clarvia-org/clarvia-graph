import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { pageMetadata } from "@/lib/page-meta";
import { headlineStyle } from "../../data";
import FooterSection from "../../sections/FooterSection";
import WithdrawClient from "./WithdrawClient";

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

  const base = pageMetadata({
    lang: "en",
    pathAfterLang: "care/withdraw",
    title: "Withdraw from Clarvia Care Contract | Clarvia ASBL",
    description:
      "Exercise your statutory right of withdrawal or cancel your Clarvia Care subscription online with immediate timestamped email confirmation.",
    translated: false,
  });

  return {
    ...base,
    robots: { index: false, follow: true },
  };
}

export default async function CareWithdrawPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "en") notFound();

  return (
    <>
      <Header lang="en" hideLocaleSwitcher />
      <main
        id="main-content"
        className="flex-grow w-full max-w-2xl mx-auto px-4 sm:px-6 py-14 sm:py-16 relative z-10"
      >
        <p className="text-sm text-calm-blue-600 mb-4">
          <Link href="/en/care" className="underline hover:text-calm-blue-800">
            ← Back to Clarvia Care
          </Link>
        </p>

        <h1
          className="text-3xl sm:text-4xl font-semibold tracking-tight mb-3 text-calm-blue-800"
          style={headlineStyle}
        >
          Withdraw from Clarvia Care contract
        </h1>
        <p className="text-sm sm:text-base text-calm-blue-700 leading-relaxed mb-8">
          Use this two-step form to exercise a statutory 14-day right of
          withdrawal (or request immediate cancellation of a Clarvia Care
          subscription). You will receive an immediate timestamped email
          confirmation. For routine end-of-month cancellation, you can also use
          the Stripe billing portal link in your welcome email.
        </p>

        <WithdrawClient />
      </main>
      <FooterSection lang="en" />
    </>
  );
}
