"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { parseAskLocale, siteAskHref } from "@/lib/ask-entry";
import {
  type GuidanceHubLang,
  type Lang,
  l,
  LANGUAGES,
  tr,
} from "@/lib/i18n";

const LINK_CLASS =
  "text-sm font-semibold text-calm-blue-600 hover:text-calm-blue-800 transition-colors min-h-11 inline-flex items-center px-1";

const PRESERVED_LOCALE_QUERY_PARAMS = ["topic", "type", "billing"] as const;

type HeaderChromeCopy = {
  headerAria: string;
  skipToContent: string;
  homeAria: string;
  askLabel: string;
  navAria: string;
  menuLabel: string;
  howItWorks: string;
  guidance: string;
  latest: string;
  about: string;
  donate: string;
  switchTo: (codeUpper: string) => string;
};

function getHeaderCopy(lang: Lang, displayLang: GuidanceHubLang): HeaderChromeCopy {
  if (displayLang === "es") {
    return {
      headerAria: "Encabezado del sitio",
      skipToContent: "Ir al contenido",
      homeAria: "Inicio de Clarvia",
      askLabel: "Preguntar a Clarvia",
      navAria: "Navegación del sitio",
      menuLabel: "Menú",
      howItWorks: "Cómo funciona",
      guidance: "Guías",
      latest: "Actualidad",
      about: "Acerca de",
      donate: "Donar",
      switchTo: (codeUpper) => `Cambiar a ${codeUpper}`,
    };
  }
  if (displayLang === "ar") {
    return {
      headerAria: "ترويسة الموقع",
      skipToContent: "الانتقال إلى المحتوى",
      homeAria: "الصفحة الرئيسية لكلارفيا",
      askLabel: "اسأل كلارفيا",
      navAria: "التنقل في الموقع",
      menuLabel: "القائمة",
      howItWorks: "كيف يعمل",
      guidance: "الأدلة",
      latest: "المستجدات",
      about: "عن كلارفيا",
      donate: "تبرع",
      switchTo: (codeUpper) => `التبديل إلى ${codeUpper}`,
    };
  }
  return {
    headerAria: l(
      lang,
      "Site header",
      "En-tête du site",
      "Seitenkopf",
      "Kappberäich vun der Websäit",
    ),
    skipToContent: l(
      lang,
      "Skip to content",
      "Aller au contenu",
      "Zum Inhalt springen",
      "Direkt bei den Inhalt sprangen",
    ),
    homeAria: l(
      lang,
      "Clarvia home",
      "Accueil Clarvia",
      "Clarvia Startseite",
      "Clarvia Startsäit",
    ),
    askLabel: tr(lang, "Ask Clarvia"),
    navAria: l(
      lang,
      "Site navigation",
      "Navigation du site",
      "Seiten-Navigation",
      "Navigatioun vun der Websäit",
    ),
    menuLabel: tr(lang, "Menu"),
    howItWorks: tr(lang, "How it works"),
    guidance: tr(lang, "Guidance"),
    latest: l(lang, "Latest", "Actualités", "Aktuelles", "Neiegkeeten"),
    about: l(lang, "About", "À propos", "Über uns", "Iwwer eis"),
    donate: l(lang, "Donate", "Faire un don", "Spenden", "Spenden"),
    switchTo: (codeUpper) =>
      l(
        lang,
        `Switch to ${codeUpper}`,
        `Passer en ${codeUpper}`,
        `Zu ${codeUpper} wechseln`,
        `Op ${codeUpper} wiesselen`,
      ),
  };
}

export function switchLangPath(
  pathname: string,
  nextLang: GuidanceHubLang,
  searchParams?: Pick<URLSearchParams, "get"> | null,
  guideLocales?: readonly string[],
): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) {
    return nextLang === "es" || nextLang === "ar"
      ? `/${nextLang}/guidance`
      : `/${nextLang}`;
  }
  const isFirstLocale =
    LANGUAGES.includes(parts[0] as Lang) || /^[a-z]{2}$/.test(parts[0]);
  const currentPrefix = isFirstLocale ? parts[0] : null;
  const rest = isFirstLocale ? parts.slice(1) : parts;
  if (rest[0] === "guide" && rest[1]) {
    if (
      nextLang === "en" ||
      guideLocales?.includes(nextLang) ||
      (!guideLocales && currentPrefix === nextLang)
    ) {
      return `/${nextLang}/guide/${rest[1]}`;
    }
    return `/${nextLang}/guidance`;
  }
  if ((nextLang === "es" || nextLang === "ar") && rest[0] !== "guidance") {
    return `/${nextLang}/guidance`;
  }
  if (rest[0] === "research" && nextLang !== "en") {
    return `/${nextLang}/for-institutions`;
  }
  if (rest[0] === "resources" && nextLang !== "en") {
    return `/${nextLang}/for-institutions`;
  }
  if (rest[0] === "care" && nextLang !== "en") {
    return `/${nextLang}/guidance`;
  }
  const basePath = rest.length ? `/${nextLang}/${rest.join("/")}` : `/${nextLang}`;
  if (!searchParams) return basePath;

  const kept = new URLSearchParams();
  for (const key of PRESERVED_LOCALE_QUERY_PARAMS) {
    const val = searchParams.get(key);
    if (val) kept.set(key, val);
  }
  const qs = kept.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function LocaleLinks({
  activeLang,
  activeLocale,
  copy,
  pathname,
  searchParams,
  guideLocales,
}: {
  activeLang: GuidanceHubLang;
  activeLocale: string;
  copy: HeaderChromeCopy;
  pathname: string;
  searchParams?: Pick<URLSearchParams, "get"> | null;
  guideLocales?: readonly string[];
}) {
  const pills: GuidanceHubLang[] =
    activeLang === "es" || activeLang === "ar"
      ? [...LANGUAGES, activeLang]
      : [...LANGUAGES];

  return (
    <div className="flex items-center gap-1">
      {pills.map((code) => (
        <Link
          key={code}
          href={switchLangPath(pathname, code, searchParams, guideLocales)}
          aria-label={copy.switchTo(code.toUpperCase())}
          aria-current={activeLocale === code ? "page" : undefined}
          className={`px-2 sm:px-2.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all min-h-11 inline-flex items-center ${
            activeLocale === code
              ? "bg-white text-calm-blue-800 shadow-sm border border-calm-blue-200"
              : "text-calm-blue-500 hover:bg-white/40"
          }`}
        >
          {code.toUpperCase()}
        </Link>
      ))}
    </div>
  );
}

function LocaleLinksWithParams({
  activeLang,
  activeLocale,
  copy,
  pathname,
  guideLocales,
}: {
  activeLang: GuidanceHubLang;
  activeLocale: string;
  copy: HeaderChromeCopy;
  pathname: string;
  guideLocales?: readonly string[];
}) {
  const searchParams = useSearchParams();
  return (
    <LocaleLinks
      activeLang={activeLang}
      activeLocale={activeLocale}
      copy={copy}
      pathname={pathname}
      searchParams={searchParams}
      guideLocales={guideLocales}
    />
  );
}

export default function Header({
  lang,
  displayLang,
  askLocale,
  guideLocales,
  hideLocaleSwitcher = false,
}: {
  lang: Lang;
  displayLang?: GuidanceHubLang;
  askLocale?: string;
  guideLocales?: readonly string[];
  hideLocaleSwitcher?: boolean;
}) {
  const resolvedDisplayLang: GuidanceHubLang = displayLang ?? lang;
  const activeLocale =
    askLocale === "lb" ? "lu" : (askLocale ?? resolvedDisplayLang);
  const copy = getHeaderCopy(lang, resolvedDisplayLang);
  const pathname = usePathname() || `/${resolvedDisplayLang}`;
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const parsedAskLocale = askLocale ? parseAskLocale(askLocale) : null;
  const askHref = parsedAskLocale
    ? `/ask?lang=${parsedAskLocale}`
    : resolvedDisplayLang === "es" || resolvedDisplayLang === "ar"
      ? `/ask?lang=${resolvedDisplayLang}`
      : siteAskHref(lang);

  const guidanceHref = `/${resolvedDisplayLang}/guidance`;
  const nav = [
    { href: `/${lang}/how-it-works`, label: copy.howItWorks },
    { href: guidanceHref, label: copy.guidance },
    { href: `/${lang}/updates`, label: copy.latest },
    { href: `/${lang}/about`, label: copy.about },
  ];

  return (
    <header
      aria-label={copy.headerAria}
      className="py-4 px-4 sm:px-8 lg:px-12 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 z-50 relative"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-white focus:text-calm-blue-800 focus:rounded-lg focus:shadow-lg focus:outline-2 focus:outline-calm-blue-400 focus:text-sm focus:font-medium"
      >
        {copy.skipToContent}
      </a>
      <Link
        href={`/${lang}`}
        aria-label={copy.homeAria}
        className="block relative w-32 h-14 sm:w-40 sm:h-20 transition-transform duration-200 hover:scale-[1.02] shrink-0"
      >
        <Image
          src="/clarvia-logo.webp"
          alt="Clarvia"
          fill
          sizes="160px"
          priority
          unoptimized
          className="object-contain"
        />
      </Link>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          href={askHref}
          className="btn-primary text-sm px-4 py-2 min-h-11 inline-flex items-center"
        >
          {copy.askLabel}
        </Link>

        {hideLocaleSwitcher ? null : (
          <Suspense
            fallback={
              <LocaleLinks
                activeLang={resolvedDisplayLang}
                activeLocale={activeLocale}
                copy={copy}
                pathname={pathname}
                guideLocales={guideLocales}
              />
            }
          >
            <LocaleLinksWithParams
              activeLang={resolvedDisplayLang}
              activeLocale={activeLocale}
              copy={copy}
              pathname={pathname}
              guideLocales={guideLocales}
            />
          </Suspense>
        )}

        <button
          ref={menuButtonRef}
          type="button"
          className="lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-calm-blue-200 bg-white text-calm-blue-700"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{copy.menuLabel}</span>
          <span aria-hidden="true">{open ? "✕" : "☰"}</span>
        </button>

        <nav
          id="site-menu"
          aria-label={copy.navAria}
          className={`${open ? "flex" : "hidden"} lg:flex absolute lg:static top-full right-4 left-4 lg:left-auto mt-2 lg:mt-0 flex-col lg:flex-row items-stretch lg:items-center gap-1 lg:gap-4 bg-white lg:bg-transparent border lg:border-0 border-calm-blue-200 rounded-xl lg:rounded-none p-3 lg:p-0 shadow-lg lg:shadow-none`}
        >
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={LINK_CLASS}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href={`/${lang}/support`}
            className={`${LINK_CLASS} lg:ml-1 rounded-full border border-calm-blue-300 bg-white px-3`}
            onClick={() => setOpen(false)}
          >
            {copy.donate}
          </Link>
        </nav>
      </div>
    </header>
  );
}
