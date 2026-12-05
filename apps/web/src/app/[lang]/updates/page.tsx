import { type Metadata } from "next";
import { type Lang, LANGUAGES, l, tr } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import Header from "@/components/Header";
import FooterSection from "../sections/FooterSection";
import { headlineStyle } from "../data";
import { UPDATES } from "./updates-data";
import { HIGHLIGHT_UPDATE_DATES } from "@/content/featured-updates";

const MORE_SERVICE_DATES = new Set([
  "2026-12-05",
  "2026-11-21",
  "2026-11-20",
  "2026-11-18",
  "2026-10-30",
  "2026-10-28",
  "2026-10-27",
  "2026-10-04",
  "2026-09-27",
  "2026-09-22",
  "2026-09-18",
  "2026-09-10",
  "2026-09-03",
  "2026-09-01",
  "2026-08-30",
  "2026-08-25",
  "2026-08-23",
  "2026-08-21",
  "2026-07-13",
  "2026-06-28",
]);

function formatDate(dateStr: string, lang: Lang): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString(
    lang === "fr" ? "fr-FR" : lang === "de" ? "de-DE" : lang === "lu" ? "lb-LU" : "en-GB",
    { day: "numeric", month: "long", year: "numeric" },
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  return pageMetadata({
    lang,
    pathAfterLang: "updates",
    title: l(
      lang,
      "Updates | Clarvia",
      "Actualités | Clarvia",
      "Aktuelles | Clarvia",
      "Neiegkeeten | Clarvia",
    ),
    description: l(
      lang,
      "Milestones and news from the Clarvia project.",
      "Étapes clés et actualités du projet Clarvia.",
      "Meilensteine und Neuigkeiten aus dem Clarvia-Projekt.",
      "Meilesteng an Neiegkeeten aus dem Clarvia-Projet.",
    ),
    translated: true,
  });
}

export default async function UpdatesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  const lang = (rawLang as Lang) || "en";
  const featured = HIGHLIGHT_UPDATE_DATES.flatMap((date) => {
    const update = UPDATES.find((entry) => entry.date === date);
    return update ? [update] : [];
  });
  const featuredSet = new Set(featured);

  const more = UPDATES.filter(
    (update) => MORE_SERVICE_DATES.has(update.date) && !featuredSet.has(update),
  );
  const notes = UPDATES.filter(
    (update) => !featuredSet.has(update) && !MORE_SERVICE_DATES.has(update.date),
  );

  const seenDateCounts = new Map<string, number>();
  const getUpdateAnchorId = (date: string): string => {
    const nextCount = (seenDateCounts.get(date) ?? 0) + 1;
    seenDateCounts.set(date, nextCount);
    return nextCount === 1 ? `update-${date}` : `update-${date}-${nextCount}`;
  };

  return (
    <>
      <Header lang={lang} />
      <main
        id="main-content"
        className="flex-grow w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 relative z-10"
      >
        <h1
          className="text-4xl sm:text-5xl font-semibold tracking-tight mb-3"
          style={headlineStyle}
        >
          {l(lang, "Updates", "Actualités", "Aktuelles", "Neiegkeeten")}
        </h1>
        <p className="text-base text-calm-blue-500 mb-12">
          {l(
            lang,
            "Latest from Clarvia, with project notes kept in a compact archive.",
            "Étapes clés et actualités du projet Clarvia.",
            "Meilensteine und Neuigkeiten aus dem Clarvia-Projekt.",
            "Meilesteng an Neiegkeeten aus dem Clarvia-Projet.",
          )}
        </p>

        <section className="mb-14" aria-labelledby="latest-from-heading">
          <h2
            id="latest-from-heading"
            className="text-2xl font-semibold text-calm-blue-800 mb-6"
            style={headlineStyle}
          >
            {tr(lang, "Latest from Clarvia")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {featured.map((update) => (
              <div key={update.date} className="glass-panel p-5">
                <time dateTime={update.date} className="text-xs font-medium text-calm-blue-400">
                  {formatDate(update.date, lang)}
                </time>
                <span className="block mt-2 font-medium text-calm-blue-800 leading-snug">
                  {update.headline[lang] || update.headline.en}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-14" aria-labelledby="more-updates-heading">
          <h2
            id="more-updates-heading"
            className="text-2xl font-semibold text-calm-blue-800 mb-4"
            style={headlineStyle}
          >
            {tr(lang, "More service and community updates")}
          </h2>
          <ul className="space-y-3">
            {more.map((update) => (
              <li
                id={getUpdateAnchorId(update.date)}
                key={`${update.date}-${update.headline.en}`}
                className="text-base text-calm-blue-700"
              >
                <time dateTime={update.date} className="text-sm text-calm-blue-400 mr-2">
                  {formatDate(update.date, lang)}
                </time>
                {update.headline[lang] || update.headline.en}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="project-notes-heading">
          <h2
            id="project-notes-heading"
            className="text-2xl font-semibold text-calm-blue-800 mb-4"
            style={headlineStyle}
          >
            {tr(lang, "Project notes")}
          </h2>
          <ul className="space-y-2">
            {notes.map((update, index) => (
              <li
                id={getUpdateAnchorId(update.date)}
                key={`${update.date}-${index}`}
                className="text-sm text-calm-blue-600"
              >
                <time dateTime={update.date} className="text-calm-blue-400 mr-2 tabular-nums">
                  {update.date}
                </time>
                {update.headline[lang] || update.headline.en}
              </li>
            ))}
          </ul>
        </section>
      </main>
      <FooterSection lang={lang} />
    </>
  );
}
export const dynamicParams = false;
export { generateSiteLangStaticParams as generateStaticParams } from '@/lib/i18n';
