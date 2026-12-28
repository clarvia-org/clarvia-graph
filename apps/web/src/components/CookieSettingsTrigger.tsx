"use client";

import { type GuidanceHubLang, type Lang, l } from "@/lib/i18n";

export default function CookieSettingsTrigger({
  lang,
  displayLang,
}: {
  lang: Lang;
  displayLang?: GuidanceHubLang;
}) {
  const effective = displayLang ?? lang;
  const label =
    effective === "es"
      ? "Preferencias de cookies"
      : effective === "ar"
        ? "إعدادات ملفات تعريف الارتباط"
        : l(
            lang,
            "Cookie settings",
            "Paramètres des cookies",
            "Cookie-Einstellungen",
            "Cookie-Astellungen",
          );

  return (
    <button
      onClick={() => window.dispatchEvent(new Event("clarvia-open-cookie-settings"))}
      className="hover:text-calm-blue-600 underline cursor-pointer transition-colors"
    >
      {label}
    </button>
  );
}
