import { Metadata } from "next";
import { LANGUAGES, type Lang } from "@/lib/i18n";
import AnalyticsRouteTracker from "@/components/AnalyticsRouteTracker";
import CookieConsent from "@/components/CookieConsent";
import DocumentShell, { ROOT_BASE_METADATA } from "@/components/DocumentShell";
import { CLARVIA_LINKEDIN_URL } from "@/components/LinkedInLink";

const BASE_URL = "https://clarvia.org";

const VALID_ROUTE_LANGS = new Set([
  "en",
  "fr",
  "de",
  "lu",
  "es",
  "ar",
  "pt",
  "it",
  "nl",
  "pl",
  "ro",
  "tr",
  "uk",
  "ru",
]);

const WEBSITE_IN_LANGUAGE = [
  "en",
  "fr",
  "de",
  "lb",
  "es",
  "ar",
  "pt",
  "it",
  "nl",
  "pl",
  "ro",
  "tr",
  "uk",
  "ru",
] as const;

const META: Record<Lang, { title: string; description: string }> = {
  en: {
    title: "Clarvia | Guiding families through what comes next",
    description:
      "Free, source-linked guidance from a terminal diagnosis through the practical questions that can arise years after a death.",
  },
  fr: {
    title:
      "Vous ne savez pas quoi faire lorsqu’un proche est en phase terminale ou est décédé ? | Clarvia",
    description:
      "Des informations pratiques gratuites, accompagnées de leurs sources, depuis le diagnostic d’une maladie en phase terminale jusqu’aux questions qui peuvent encore se poser des années après un décès.",
  },
  de: {
    title:
      "Sie wissen nicht, was zu tun ist, wenn ein geliebter Mensch unheilbar krank ist oder verstorben ist? | Clarvia",
    description:
      "Kostenlose Orientierung mit Links zu den Quellen, von der Diagnose einer unheilbaren Erkrankung bis zu praktischen Fragen, die noch Jahre nach einem Todesfall auftreten können.",
  },
  lu: {
    title:
      "Wësst Dir net, wat Dir maache sollt, wann eng Persoun, déi Iech nosteet, onheelbar krank ass oder gestuerwen ass? | Clarvia",
    description:
      "Gratis praktesch Orientéierung mat Linken op d’Quellen, vun der Diagnos vun enger onheelbarer Krankheet bis bei Froen, déi nach Joren no engem Doudesfall opkomme kënnen.",
  },
};

function resolveHtmlLang(rawLang: string): string {
  if (!VALID_ROUTE_LANGS.has(rawLang)) return "en";
  return rawLang === "lu" ? "lb" : rawLang;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  const ogLocale = resolveHtmlLang(rawLang);
  const meta = META[lang];

  return {
    metadataBase: ROOT_BASE_METADATA.metadataBase,
    icons: ROOT_BASE_METADATA.icons,
    title: meta.title,
    description: meta.description,
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `${BASE_URL}/${lang}`,
      siteName: "Clarvia",
      locale: ogLocale,
      type: "website",
      images: [{ url: `${BASE_URL}/og-image.png`, width: 1200, height: 630 }],
    },
  };
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const siteLang = (LANGUAGES.includes(lang as Lang) ? lang : "en") as Lang;
  const htmlLang = resolveHtmlLang(lang);
  const htmlDir = htmlLang === "ar" ? "rtl" : undefined;

  return (
    <DocumentShell lang={htmlLang} dir={htmlDir}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "NGO",
                "@id": "https://clarvia.org/#organization",
                name: "Clarvia",
                alternateName: "Clarvia ASBL",
                legalName: "CLARVIA ASBL",
                url: "https://clarvia.org",
                logo: {
                  "@type": "ImageObject",
                  url: "https://clarvia.org/icon-512.png",
                  width: 512,
                  height: 512,
                },
                identifier: {
                  "@type": "PropertyValue",
                  propertyID: "RCS Luxembourg",
                  value: "F15680",
                },
                sameAs: [
                  "https://clarvia.eu",
                  CLARVIA_LINKEDIN_URL,
                  "https://github.com/clarvia-org",
                  "https://github.com/clarvia-org/clarvia-graph",
                  "https://data.public.lu/en/organizations/clarvia-asbl/",
                  "https://opencollective.com/clarvia-org",
                ],
                founder: [
                  { "@id": "https://clarvia.org/#gunther-schriver" },
                  { "@id": "https://clarvia.org/#tommi-lindfors" },
                ],
                address: {
                  "@type": "PostalAddress",
                  streetAddress: "46, Rue de la Lavande",
                  postalCode: "1923",
                  addressLocality: "Luxembourg",
                  addressCountry: "LU",
                },
                contactPoint: {
                  "@type": "ContactPoint",
                  url: "https://clarvia.org/en/contact",
                  contactType: "customer support",
                },
                foundingDate: "2026-05",
                description:
                  "Clarvia is an independent non-profit providing free, source-linked bereavement and end-of-life guidance for families worldwide.",
                knowsAbout: [
                  "bereavement administration",
                  "life-event consequence modeling",
                  "workflow infrastructure",
                  "digital public infrastructure",
                  "civic technology",
                  "open-source public goods",
                  "source-backed administrative guidance",
                  "provenance",
                  "CPSV-AP",
                  "CCCEV",
                  "ELI",
                  "PROV-O",
                ],
              },
              {
                "@type": "WebSite",
                "@id": "https://clarvia.org/#website",
                url: "https://clarvia.org",
                name: "Clarvia",
                publisher: {
                  "@id": "https://clarvia.org/#organization",
                },
                inLanguage: WEBSITE_IN_LANGUAGE,
                description:
                  "Free multilingual bereavement guidance for families worldwide, backed by open workflow infrastructure.",
              },
              {
                "@type": "SoftwareSourceCode",
                "@id": "https://github.com/clarvia-org/clarvia-graph#sourcecode",
                name: "clarvia-graph",
                codeRepository: "https://github.com/clarvia-org/clarvia-graph",
                programmingLanguage: ["TypeScript", "JavaScript", "Python", "YAML", "JSON"],
                license: [
                  "https://www.apache.org/licenses/LICENSE-2.0",
                  "https://creativecommons.org/licenses/by/4.0/",
                  "https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12",
                ],
                isPartOf: {
                  "@id": "https://clarvia.org/#organization",
                },
                description:
                  "Clarvia public monorepo: consequence graph, clarvia.org website (apps/web), legislation dataset (lex/), and public-safe Lex email service (services/lex/).",
              },
              {
                "@type": "CreativeWork",
                "@id": "https://clarvia.org/#two-layer-model",
                name: "Clarvia two-layer model",
                creator: {
                  "@id": "https://clarvia.org/#organization",
                },
                description:
                  "Clarvia combines an infrastructure layer and an application layer. The infrastructure layer is open, standards-compatible consequence graph infrastructure for life events. The application layer is free bereavement guidance for families worldwide.",
                about: [
                  "open workflow infrastructure",
                  "bereavement checklist",
                  "life-event consequence graph",
                  "source-backed guidance",
                ],
              },
              {
                "@type": "Person",
                "@id": "https://clarvia.org/#gunther-schriver",
                name: "Günther Schriver",
                jobTitle: "Co-Founder & Director",
                sameAs: ["https://www.linkedin.com/in/g%C3%BCnther-schriver-2b148713b/"],
                affiliation: { "@id": "https://clarvia.org/#organization" },
              },
              {
                "@type": "Person",
                "@id": "https://clarvia.org/#tommi-lindfors",
                name: "Tommi Lindfors",
                jobTitle: "Co-Founder & President",
                url: "https://orcid.org/0009-0002-2467-4045",
                sameAs: [
                  "https://orcid.org/0009-0002-2467-4045",
                  "https://www.linkedin.com/in/tommilindfors/",
                ],
                affiliation: { "@id": "https://clarvia.org/#organization" },
              },
            ],
          }),
        }}
      />

      {children}
      <AnalyticsRouteTracker />
      <CookieConsent lang={siteLang} />
    </DocumentShell>
  );
}
