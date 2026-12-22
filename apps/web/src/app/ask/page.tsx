import { type Metadata } from "next";
import AskEntryClient from "./AskEntryClient";

const BASE_URL = "https://clarvia.org";

export const metadata: Metadata = {
  title: "Ask Clarvia: Free Bereavement & End-of-Life Guidance by Email",
  description:
    "Free bereavement guidance. If someone you love is terminally ill or has died, ask Clarvia in your own language. Lex replies by email.",
  robots: { index: true, follow: true },
  alternates: {
    canonical: `${BASE_URL}/ask`,
  },
  openGraph: {
    title: "Ask Clarvia: Free Bereavement & End-of-Life Guidance by Email",
    description:
      "Free bereavement guidance. If someone you love is terminally ill or has died, ask Clarvia in your own language. Lex replies by email.",
    url: `${BASE_URL}/ask`,
    siteName: "Clarvia",
    type: "website",
    images: [{ url: `${BASE_URL}/og-image.png`, width: 1200, height: 630 }],
  },
};

const ASK_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${BASE_URL}/ask`,
  name: "Ask Clarvia",
  description:
    "Free bereavement guidance. If someone you love is terminally ill or has died, ask Clarvia in your own language. Lex replies by email.",
  url: `${BASE_URL}/ask`,
  isPartOf: { "@id": `${BASE_URL}/#website` },
  publisher: { "@id": `${BASE_URL}/#organization` },
};

export default async function AskPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[]; ref?: string | string[]; market?: string | string[] }>;
}) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    typeof value === "string" ? value : Array.isArray(value) ? value[0] ?? null : null;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(ASK_JSON_LD).replace(/</g, "\\u003c"),
        }}
      />
      <AskEntryClient
        linkHint={first(params.lang)}
        refHint={first(params.ref)}
        marketHint={first(params.market)}
      />
    </>
  );
}
