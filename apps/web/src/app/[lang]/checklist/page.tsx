import { type Metadata } from "next";
import Link from "next/link";
import { isExternalOfficialUrl } from "@/lib/analytics";
import { siteAskHref } from "@/lib/ask-entry";
import { type Lang, LANGUAGES, adsLanguageCode, tr } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import Header from "@/components/Header";
import OfficialSourceLink from "@/components/OfficialSourceLink";
import FooterSection from "../sections/FooterSection";
import { headlineStyle } from "../data";
import { loadPublicChecklistTasks } from "@/lib/checklist-tasks";
import ChecklistPage from "./ChecklistPage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = (LANGUAGES.includes(rawLang as Lang) ? rawLang : "en") as Lang;
  return pageMetadata({
    lang,
    pathAfterLang: "checklist",
    title: tr(lang, "Bereavement Checklist (Alpha) | Clarvia"),
    description: tr(
      lang,
      "Generate a source-linked bereavement checklist in your browser. Personal facts stay on your device for that generation.",
    ),
    index: false,
    translated: true,
  });
}

export default async function ChecklistRoute({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  const lang = (rawLang as Lang) || "en";
  const tasks = await loadPublicChecklistTasks(lang);

  return (
    <>
      <Header lang={lang} />
      <main
        id="main-content"
        className="flex-grow w-full max-w-4xl mx-auto px-4 sm:px-6 py-12 relative z-10"
      >
        <p className="text-sm font-semibold uppercase tracking-wide text-calm-blue-500 mb-3">
          {tr(lang, "Alpha")}
        </p>
        <h1
          className="text-3xl sm:text-4xl font-semibold tracking-tight mb-4"
          style={headlineStyle}
        >
          {tr(lang, "Bereavement checklist")}
        </h1>
        <p className="text-base text-calm-blue-700 leading-relaxed mb-4">
          {tr(
            lang,
            "Answer a few questions to generate a practical checklist from reviewed, source-linked task data. If a task does not match the country or facts, use Ask Clarvia.",
          )}
        </p>
        <p className="text-sm text-calm-blue-600 leading-relaxed mb-4">
          {tr(
            lang,
            "Checklist conditions are evaluated in your browser, so the personal facts used to generate the checklist are not sent to Clarvia for that generation.",
          )}
        </p>
        <p className="text-sm text-calm-blue-600 leading-relaxed mb-8">
          {tr(lang, "How tasks are sourced and reviewed is explained on")}{" "}
          <Link href={`/${lang}/how-it-works`} className="underline font-medium text-calm-blue-700">
            {tr(lang, "How it works")}
          </Link>
          .
        </p>

        <section className="mb-12" aria-labelledby="published-tasks-heading">
          <h2
            id="published-tasks-heading"
            className="text-xl font-semibold text-calm-blue-800 mb-4"
            style={headlineStyle}
          >
            {tr(lang, "Published tasks")}
          </h2>
          <ul className="space-y-4">
            {tasks.map((task) => (
              <li key={task.id} className="glass-panel p-4">
                <h3 className="font-semibold text-calm-blue-800 mb-1">{task.title}</h3>
                <p className="text-sm text-calm-blue-600 leading-relaxed">{task.description}</p>
                {isExternalOfficialUrl(task.sourceUrl) ? (
                  <p className="text-sm mt-2">
                    <OfficialSourceLink
                      href={task.sourceUrl}
                      slug="interactive-checklist"
                      language={adsLanguageCode(lang)}
                      linkKind="source"
                      className="underline text-calm-blue-700"
                    >
                      {task.sourceTitle || tr(lang, "Official source")}
                    </OfficialSourceLink>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <ChecklistPage />

        <p className="mt-10 text-sm text-calm-blue-600">
          {tr(lang, "If these tasks do not match your country or facts,")}{" "}
          <Link href={siteAskHref(lang)} className="underline font-medium">
            {tr(lang, "Ask Clarvia")}
          </Link>
          .
        </p>
      </main>
      <FooterSection lang={lang} />
    </>
  );
}
export const dynamicParams = false;
export { generateSiteLangStaticParams as generateStaticParams } from '@/lib/i18n';
