"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AskForm from "@/components/AskForm";
import CookieConsent from "@/components/CookieConsent";
import CookieSettingsTrigger from "@/components/CookieSettingsTrigger";
import { LinkedInLogoLink } from "@/components/LinkedInLink";
import { l } from "@/lib/i18n";
import { headlineStyle } from "@/app/[lang]/data";
import {
  ASK_LOCALES,
  ASK_LOCALE_NAMES,
  ASK_LOCALE_STORAGE_KEY,
  ASK_MARKET_STORAGE_KEY,
  ASK_REF_STORAGE_KEY,
  applyAskHtmlLocale,
  isRtlAskLocale,
  parseAskLocale,
  resolveAskLocale,
  sanitizeAskSlug,
  siteLangForAskLocale,
  type AskLocale,
} from "@/lib/ask-entry";
import { askCopy, askFormCopy } from "@/lib/ask-entry-copy";

function readBrowserLanguages(): string[] {
  if (typeof navigator === "undefined") return [];
  if (navigator.languages?.length) return [...navigator.languages];
  return navigator.language ? [navigator.language] : [];
}

function persistAttribution(ref: string | undefined, market: string | undefined) {
  try {
    if (ref) sessionStorage.setItem(ASK_REF_STORAGE_KEY, ref);
    else sessionStorage.removeItem(ASK_REF_STORAGE_KEY);
    if (market) sessionStorage.setItem(ASK_MARKET_STORAGE_KEY, market);
    else sessionStorage.removeItem(ASK_MARKET_STORAGE_KEY);
  } catch {
    /* private mode */
  }
}

export default function AskEntryClient({
  linkHint,
  refHint,
  marketHint,
}: {
  linkHint: string | null;
  refHint: string | null;
  marketHint: string | null;
}) {
  const router = useRouter();
  const initialLocale = parseAskLocale(linkHint) ?? "en";
  const [locale, setLocale] = useState<AskLocale>(initialLocale);

  const ref = sanitizeAskSlug(refHint);
  const market = sanitizeAskSlug(marketHint);

  useEffect(() => {
    persistAttribution(ref, market);
  }, [ref, market]);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(ASK_LOCALE_STORAGE_KEY);
    } catch {
      saved = null;
    }
    setLocale(
      resolveAskLocale({
        saved,
        browserLanguages: readBrowserLanguages(),
        linkHint,
      }),
    );
  }, [linkHint]);

  useEffect(() => applyAskHtmlLocale(document.documentElement, locale), [locale]);

  const copy = useMemo(() => askFormCopy(locale), [locale]);
  const siteLang = siteLangForAskLocale(locale);

  function onSelectLocale(next: AskLocale) {
    setLocale(next);
    try {
      localStorage.setItem(ASK_LOCALE_STORAGE_KEY, next);
    } catch {
      /* private mode */
    }
  }

  return (
    <div
      className="flex flex-col min-h-screen"
      dir={isRtlAskLocale(locale) ? "rtl" : "ltr"}
      lang={locale}
    >
      <header className="py-4 px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-x-4 z-50 relative">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-white focus:text-calm-blue-800 focus:rounded-lg focus:shadow-lg focus:outline-2 focus:outline-calm-blue-400 focus:text-sm focus:font-medium"
        >
          Skip to content
        </a>
        <Link
          href={`/${siteLang}`}
          aria-label="Clarvia home"
          className="block relative w-32 h-14 sm:w-40 sm:h-20 transition-transform duration-200 hover:scale-[1.02] shrink-0"
        >
          <Image
            src="/clarvia-logo.webp"
            alt="Clarvia"
            fill
            sizes="160px"
            priority
            className="object-contain"
          />
        </Link>
        <label className="flex items-center gap-2 text-sm text-calm-blue-700">
          <span className="font-medium">{askCopy(locale, "language_label")}</span>
          <select
            value={locale}
            onChange={(e) => {
              const next = parseAskLocale(e.target.value);
              if (next) onSelectLocale(next);
            }}
            className="min-h-11 rounded-lg border border-calm-blue-200 bg-white px-3 py-2 text-sm text-calm-blue-800 focus:outline-none focus:ring-2 focus:ring-calm-lilac-400"
          >
            {ASK_LOCALES.map((code) => (
              <option key={code} value={code} lang={code}>
                {ASK_LOCALE_NAMES[code]}
              </option>
            ))}
          </select>
        </label>
      </header>

      <main
        id="main-content"
        className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 relative z-10"
      >
        <section className="text-center py-8 sm:py-12" aria-labelledby="ask-heading">
          <p className="text-sm font-semibold tracking-wide uppercase text-calm-blue-500 mb-4">
            {askCopy(locale, "eyebrow")}
          </p>
          <h1
            id="ask-heading"
            className="text-2xl sm:text-3xl font-semibold tracking-tight mb-4"
            style={headlineStyle}
          >
            {askCopy(locale, "title")}
          </h1>
          <p className="text-base sm:text-lg text-calm-blue-600 max-w-3xl mx-auto leading-relaxed mb-4">
            {askCopy(locale, "blurb")}
          </p>
          <p className="text-base sm:text-lg text-calm-blue-600 max-w-3xl mx-auto leading-relaxed mb-4">
            {askCopy(locale, "reply_timing")}
          </p>
          <p className="text-sm text-calm-blue-600 max-w-3xl mx-auto leading-relaxed mb-8">
            {askCopy(locale, "language_scope")}
          </p>
          <AskForm
            copy={copy}
            locale={locale}
            onSuccess={() => {
              try {
                localStorage.setItem(ASK_LOCALE_STORAGE_KEY, locale);
              } catch {
                /* private mode */
              }
              router.push(`/ask/sent?lang=${locale}`);
            }}
          />
          <div
            id="cookie-consent-slot"
            dir="ltr"
            lang={siteLang === "lu" ? "lb" : siteLang}
            className="max-w-2xl mx-auto mt-4"
          />
          <p className="text-sm text-calm-blue-500 max-w-2xl mx-auto mt-6 leading-relaxed">
            {askCopy(locale, "operator_line")}{" "}
            <Link href={`/${siteLang}/how-it-works`} className="underline hover:text-calm-blue-800">
              {askCopy(locale, "how_it_works")}
            </Link>
            {" · "}
            <Link href={`/${siteLang}/privacy`} className="underline hover:text-calm-blue-800">
              {askCopy(locale, "privacy")}
            </Link>
          </p>

          <div
            dir="ltr"
            lang={siteLang === "lu" ? "lb" : siteLang}
            className="max-w-2xl mx-auto mt-8 rounded-2xl border border-calm-blue-100 bg-white/60 p-5 text-left text-sm text-calm-blue-700 leading-relaxed space-y-2.5"
          >
            <h2 className="text-sm font-semibold text-calm-blue-800" style={headlineStyle}>
              {l(
                siteLang,
                "What Ask Clarvia helps with",
                "Ce que couvre Ask Clarvia",
                "Wobei Ask Clarvia hilft",
                "Woubäi Ask Clarvia hëlleft",
              )}
            </h2>
            <p className="text-xs sm:text-sm text-calm-blue-600">
              {l(
                siteLang,
                "Practical administrative checklists after a death or during terminal illness, including civil registration, funeral rules, survivor benefits, estate steps, and cross-border repatriation linked to official authorities. Ask Clarvia is a free service operated by Clarvia ASBL, an independent Luxembourg nonprofit, and does not provide legal, tax, medical, or emergency advice.",
                "Listes pratiques après un décès ou en situation de maladie grave : état civil, obsèques, prestations de survivants, démarches successorales et rapatriement transfrontalier avec sources officielles. Demandez à Clarvia est un service gratuit opéré par Clarvia ASBL, association luxembourgeoise indépendante, et ne fournit pas de conseil juridique, fiscal, médical ou d'urgence.",
                "Praktische Behörden- und Ablauf-Checklisten nach einem Todesfall oder bei schwerer Krankheit: Standesamt, Bestattungsfristen, Hinterbliebenenleistungen, Nachlassschritte und grenzüberschreitende Überführung mit offiziellen Quellen. Clarvia fragen ist ein kostenloser Dienst von Clarvia ASBL, einem unabhängigen gemeinnützigen Verein in Luxemburg, und bietet keine Rechts-, Steuer-, Medizin- oder Notfallberatung.",
                "Praktesch administrativ Checklëschten no engem Doudesfall oder bei schwéierer Krankheet: Gemeng, Begriefnis, Hannerbliwweneleeschtungen, Ierfschaftsschrëtt a grenziwwerschreidend Réckféierung mat offizielle Quellen. Frot Clarvia ass e gratis Service vu Clarvia ASBL, enger onofhängeger lëtzebuergescher ASBL, a bitt keng juristesch, steierlech, medizinesch oder Noutfallberodung un.",
              )}
            </p>
            <p className="text-xs sm:text-sm">
              <Link
                href={`/${siteLang}/guidance`}
                className="font-medium text-calm-blue-800 underline hover:text-calm-blue-900"
              >
                {l(
                  siteLang,
                  "Browse published checklists for 196 countries →",
                  "Parcourir les guides publiés pour 196 pays →",
                  "Veröffentlichte Checklisten für 196 Länder ansehen →",
                  "Publizéiert Checklëschte fir 196 Länner ukucken →",
                )}
              </Link>
            </p>
          </div>
        </section>
      </main>

      <footer
        className="py-8 px-4 text-center text-sm text-calm-blue-500"
        dir="ltr"
        lang={siteLang === "lu" ? "lb" : siteLang}
      >
        <p>Clarvia ASBL · R.C.S. Luxembourg F15680 · 46, Rue de la Lavande · L-1923 Luxembourg</p>
        <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <Link href={`/${siteLang}/partners`} lang={locale} className="underline hover:text-calm-blue-800">
            {askCopy(locale, "partners_link")}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href={`/${siteLang}/legal`} className="underline hover:text-calm-blue-800">
            {l(siteLang, "Legal Notice", "Mentions légales", "Impressum", "Rechtlech Hiwäiser")}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href={`/${siteLang}/privacy`} lang={locale} className="underline hover:text-calm-blue-800">
            {askCopy(locale, "privacy")}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href={`/${siteLang}/accessibility`} className="underline hover:text-calm-blue-800">
            {l(siteLang, "Accessibility", "Accessibilité", "Barrierefreiheit", "Zougänglechkeet")}
          </Link>
          <span aria-hidden="true">·</span>
          <CookieSettingsTrigger lang={siteLang} />
        </p>
        <p className="mt-2">
          <LinkedInLogoLink />
        </p>
      </footer>
      <div dir="ltr" lang={siteLang === "lu" ? "lb" : siteLang}>
        <CookieConsent lang={siteLang} />
      </div>
    </div>
  );
}
