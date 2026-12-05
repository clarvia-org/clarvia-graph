"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import Header from "@/components/Header";
import LegalRelatedNav from "@/components/LegalRelatedNav";
import { LANGUAGES, type Lang } from "@/lib/i18n";
import { headlineStyle } from "../data";
import FooterSection from "../sections/FooterSection";
import { privacyCookiePolicy } from "./privacy-data";

export default function PrivacyPolicyPage() {
  const params = useParams();
  const rawParam = typeof params.lang === "string" ? params.lang : "en";
  const rawLang: Lang = LANGUAGES.includes(rawParam as Lang) ? (rawParam as Lang) : "en";
  const contentLang = rawLang === "lu" ? "fr" : rawLang;
  const data = privacyCookiePolicy[contentLang];

  return (
    <>
      <Header lang={rawLang} />

      <main
        id="main-content"
        className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 relative z-10"
      >
        {rawLang === "lu" && (
          <aside
            lang="lb"
            dir="ltr"
            aria-label="Lëtzebuergesch Zesummefaassung"
            className="mb-10 rounded-2xl border border-calm-blue-200 bg-white/80 p-5 sm:p-6 text-sm text-calm-blue-700 leading-relaxed space-y-2 shadow-sm"
          >
            <p className="font-semibold text-calm-blue-900">
              Kuerz Zesummefaassung op Lëtzebuergesch
            </p>
            <p>
              Clarvia ASBL (RCS Lëtzebuerg F15680, 46, Rue de la Lavande, L-1923 Lëtzebuerg)
              respektéiert Är Privatsphär, verkeeft keng Daten a schalt keng personaliséiert
              Reklammen. Am EWR, a Groussbritannien an an der Schwäiz sinn optional Google-Analytics-
              a Google-Ads-Cookië par défaut ausgeschalt, bis Dir op „Alles akzeptéieren“ klickt.
              Dir kënnt Är Rechter (Auskunft, Berichtigung, Läschung, Portabilitéit, Widdersproch)
              zu all Moment iwwer eise{" "}
              <Link href="/lu/contact" className="underline font-medium text-calm-blue-800">
                Kontaktformulaire
              </Link>{" "}
              ausüben.
            </p>
            <p className="text-xs text-calm-blue-600">
              Déi komplett Dateschutz- a Cookie-Richtlinn steet hei drënner op Franséisch (eng vun
              de lëtzebuergeschen Amtssproochen). Versiounen op{" "}
              <Link href="/en/privacy" className="underline">
                Englesch
              </Link>{" "}
              an{" "}
              <Link href="/de/privacy" className="underline">
                Däitsch
              </Link>{" "}
              sinn och verfügbar.
            </p>
          </aside>
        )}

        <div lang={contentLang} dir="ltr">
          {/* ── Title ── */}
          <h1
            className="text-4xl sm:text-5xl font-semibold tracking-tight mb-2 text-center"
            style={headlineStyle}
          >
            {data.title}
          </h1>

          <p className="text-sm font-medium text-calm-blue-400 mb-12 text-center">
            {data.lastUpdated}
          </p>

          {/* ── Policy Sections ── */}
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

                {section.table && (
                  <div className="overflow-x-auto my-6 border border-calm-blue-100 rounded-xl shadow-sm bg-white/50 backdrop-blur-md">
                    <table className="min-w-full divide-y divide-calm-blue-100 text-sm">
                      <thead className="bg-calm-blue-50/50">
                        <tr>
                          {section.table.headers.map((header, hIdx) => (
                            <th
                              key={hIdx}
                              scope="col"
                              className="px-4 py-3 text-left font-semibold text-calm-blue-800"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-calm-blue-100 bg-white/20">
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-white/40 transition-colors">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-4 py-3 text-calm-blue-700 ${
                                  cIdx === 0 ? "font-mono text-xs font-semibold" : ""
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>

        <LegalRelatedNav lang={rawLang} current="privacy" />
      </main>

      <FooterSection lang={rawLang} />
    </>
  );
}
