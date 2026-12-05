import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import LegalRelatedNav from "@/components/LegalRelatedNav";
import { LANGUAGES, type Lang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import { headlineStyle } from "../data";
import FooterSection from "../sections/FooterSection";
import { legalNoticeData } from "./legal-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  const data = legalNoticeData[lang];

  return pageMetadata({
    lang,
    pathAfterLang: "legal",
    title: data.metaTitle,
    description: data.metaDescription,
    translated: true,
  });
}

export default async function LegalNoticePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  const data = legalNoticeData[lang];
  const htmlLang = lang === "lu" ? "lb" : lang;

  return (
    <>
      <Header lang={lang} />

      <main
        id="main-content"
        className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 relative z-10"
      >
        <div lang={htmlLang} dir="ltr">
          <h1
            className="text-4xl sm:text-5xl font-semibold tracking-tight mb-2 text-center"
            style={headlineStyle}
          >
            {data.title}
          </h1>

          <p className="text-sm font-medium text-calm-blue-400 mb-12 text-center">
            {data.lastUpdated}
          </p>

          <div className="space-y-10 text-base leading-relaxed text-calm-blue-800">
            {data.sections.map((section, idx) => (
              <section key={idx} className="space-y-4">
                <h2
                  className="text-xl font-semibold text-[#2b3a67]"
                  style={{ fontFamily: headlineStyle.fontFamily }}
                >
                  {section.heading}
                </h2>
                {section.body.map((paragraph, pIdx) => (
                  <p key={pIdx} className="text-calm-blue-700">
                    {paragraph}
                  </p>
                ))}
                {section.links && section.links.length > 0 && (
                  <ul className="flex flex-wrap gap-3 pt-1 text-sm">
                    {section.links.map((link) => (
                      <li key={link.href}>
                        {link.external ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline font-medium text-calm-blue-700 hover:text-calm-blue-900"
                          >
                            {link.label}
                          </a>
                        ) : link.href.startsWith("/.well-known/") ? (
                          <a
                            href={link.href}
                            className="underline font-medium text-calm-blue-700 hover:text-calm-blue-900"
                          >
                            {link.label}
                          </a>
                        ) : (
                          <Link
                            href={link.href}
                            className="underline font-medium text-calm-blue-700 hover:text-calm-blue-900"
                          >
                            {link.label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>

        <LegalRelatedNav lang={lang} current="legal" />
      </main>

      <FooterSection lang={lang} />
    </>
  );
}

export const dynamicParams = false;
export { generateSiteLangStaticParams as generateStaticParams } from "@/lib/i18n";
