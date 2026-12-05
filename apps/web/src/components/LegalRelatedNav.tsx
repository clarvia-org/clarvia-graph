import Link from "next/link";
import { type Lang, l } from "@/lib/i18n";

export type LegalDocKey = "legal" | "privacy" | "accessibility";

export default function LegalRelatedNav({
  lang,
  current,
}: {
  lang: Lang;
  current: LegalDocKey;
}) {
  const items: Array<{ key: LegalDocKey; href: string; label: string }> = [
    {
      key: "legal",
      href: `/${lang}/legal`,
      label: l(
        lang,
        "Legal Notice & AI Transparency",
        "Mentions légales et transparence IA",
        "Impressum & KI-Transparenz",
        "Rechtlech Hiwäiser & KI-Transparenz",
      ),
    },
    {
      key: "privacy",
      href: `/${lang}/privacy`,
      label: l(
        lang,
        "Privacy & Cookie Policy",
        "Politique de confidentialité et de cookies",
        "Datenschutz- und Cookie-Richtlinie",
        "Dateschutz- a Cookie-Richtlinn",
      ),
    },
    {
      key: "accessibility",
      href: `/${lang}/accessibility`,
      label: l(
        lang,
        "Accessibility Statement",
        "Déclaration d’accessibilité",
        "Erklärung zur Barrierefreiheit",
        "Erklärung zur Zougänglechkeet",
      ),
    },
  ];

  const navLabel = l(
    lang,
    "Related legal documents",
    "Documents juridiques associés",
    "Weitere rechtliche Hinweise",
    "Weider rechtlech Dokumenter",
  );

  return (
    <nav
      aria-label={navLabel}
      className="mt-12 pt-8 border-t border-calm-blue-200/70"
    >
      <p className="text-sm font-semibold text-calm-blue-800 mb-3">{navLabel}</p>
      <ul className="flex flex-wrap gap-3 text-sm">
        {items.map((item) => (
          <li key={item.key}>
            {item.key === current ? (
              <span
                aria-current="page"
                className="inline-flex items-center px-3 py-1.5 rounded-lg bg-calm-blue-100/80 text-calm-blue-900 font-semibold"
              >
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                className="inline-flex items-center px-3 py-1.5 rounded-lg border border-calm-blue-200 bg-white/70 text-calm-blue-700 hover:text-calm-blue-900 hover:bg-calm-blue-50 transition-colors"
              >
                {item.label}
              </Link>
            )}
          </li>
        ))}
        <li>
          <Link
            href={`/${lang}/contact`}
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-calm-blue-200 bg-white/70 text-calm-blue-700 hover:text-calm-blue-900 hover:bg-calm-blue-50 transition-colors"
          >
            {l(lang, "Contact form", "Formulaire de contact", "Kontaktformular", "Kontaktformulaire")}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
