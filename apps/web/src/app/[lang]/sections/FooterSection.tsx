import { siteAskHref } from "@/lib/ask-entry";
import { type Lang, l, tr } from "@/lib/i18n";
import CareCtaLink from "@/components/CareCtaLink";
import CookieSettingsTrigger from "@/components/CookieSettingsTrigger";
import { LinkedInLogoLink } from "@/components/LinkedInLink";
import Image from "next/image";

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="text-sm text-calm-blue-600 hover:text-calm-blue-800 transition-colors"
    >
      {children}
    </a>
  );
}

export default function FooterSection({ lang }: { lang: Lang }) {
  const groups = [
    {
      title: tr(lang, "Get help"),
      links: [
        { href: siteAskHref(lang), label: tr(lang, "Ask Clarvia") },
        { href: `/${lang}/guidance`, label: tr(lang, "Guidance") },
        ...(lang === "en"
          ? [{ href: "/en/care", label: "Clarvia Care" }]
          : []),
      ],
    },
    {
      title: tr(lang, "About Clarvia"),
      links: [
        { href: `/${lang}/about`, label: l(lang, "About", "À propos", "Über uns", "Iwwer eis") },
        { href: `/${lang}/how-it-works`, label: tr(lang, "How it works") },
        {
          href: { en: "/brochure.html", fr: "/brochure-fr.html", de: "/brochure-de.html", lu: "/brochure-lb.html" }[lang],
          label: l(lang, "Brochure", "Brochure", "Broschüre", "Broschür"),
        },
        {
          href: `/${lang}/updates`,
          label: l(lang, "Latest", "Actualités", "Aktuelles", "Neiegkeeten"),
        },
        { href: `/${lang}/contact`, label: l(lang, "Contact", "Contact", "Kontakt", "Kontakt") },
      ],
    },
    {
      title: tr(lang, "Participate"),
      links: [
        {
          href: `/${lang}/support`,
          label: l(lang, "Donate", "Faire un don", "Spenden", "Spenden"),
        },
        {
          href: `/${lang}/membership`,
          label: l(
            lang,
            "Founding Patrons",
            "Mécènes fondateurs",
            "Gründungsförderer",
            "Grënnungsmäzen",
          ),
        },
        {
          href: `/${lang}/contribute`,
          label: l(lang, "Contribute", "Contribuer", "Mitwirken", "Matmaachen"),
        },
        { href: `/${lang}/for-institutions`, label: tr(lang, "For institutions") },
        { href: `/${lang}/partners`, label: tr(lang, "For organisations") },
        {
          href: `/${lang}/services`,
          label: l(
            lang,
            "Nonprofit services",
            "Services aux associations",
            "Angebote für Non-Profits",
            "Servicer fir Non-Profits",
          ),
        },
        {
          href: "/en/resources/global-employer-bereavement-caregiver-leave",
          label: l(
            lang,
            "Employer Leave Guide",
            "Congés proches aidants (EN)",
            "Pflegezeit-Übersicht (EN)",
            "Fleegzäit-Iwwersiicht (EN)",
          ),
        },
        {
          href: "/en/resources/cross-border-estate-apostille-reference",
          label: l(
            lang,
            "Estate & Apostille Desk",
            "Successions & Apostille (EN)",
            "Nachlass & Apostille (EN)",
            "Successioun & Apostille (EN)",
          ),
        },
        {
          href: "/en/resources/workplace-bereavement-kit",
          label: l(
            lang,
            "Workplace Bereavement Kit",
            "Kit employeurs deuil (EN)",
            "Arbeitgeber-Leitfaden (EN)",
            "Arbechtsplaz-Kit (EN)",
          ),
        },
      ],
    },
    {
      title: tr(lang, "Trust and openness"),
      links: [
        {
          href: `/${lang}/legal`,
          label: l(
            lang,
            "Legal Notice",
            "Mentions légales",
            "Impressum",
            "Rechtlech Hiwäiser",
          ),
        },
        {
          href: `/${lang}/privacy`,
          label: l(
            lang,
            "Privacy Policy",
            "Politique de confidentialité",
            "Datenschutzerklärung",
            "Dateschutzerklärung",
          ),
        },
        {
          href: `/${lang}/accessibility`,
          label: l(
            lang,
            "Accessibility",
            "Accessibilité",
            "Barrierefreiheit",
            "Zougänglechkeet",
          ),
        },
        ...(lang === "en"
          ? [{ href: "/en/care/withdraw", label: "Withdraw from contract" }]
          : []),
        {
          href: "/en/research",
          label: l(lang, "Research", "Recherche (EN)", "Forschung (EN)", "Fuerschung (EN)"),
        },
        {
          href: "https://data.public.lu/en/organizations/clarvia-asbl/",
          label: tr(lang, "Open data"),
          external: true,
        },
        { href: "https://github.com/clarvia-org/clarvia-graph", label: "GitHub", external: true },
        {
          href: "https://github.com/clarvia-org/clarvia-graph/blob/main/docs/REVIEW_POLICY.md",
          label: tr(lang, "Governance / review policy"),
          external: true,
        },
      ],
    },
  ];

  return (
    <footer className="py-12 border-t border-calm-blue-200/50">
      <div className="max-w-5xl mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">
          <div>
            <Image
              src="/clarvia-logo.webp"
              alt="Clarvia logo"
              width={96}
              height={48}
              className="h-12 w-auto mb-4"
            />
            <p className="text-sm text-calm-blue-600 leading-relaxed">
              {l(
                lang,
                "Free terminal-illness and bereavement guidance for families.",
                "Un accompagnement administratif gratuit pour les familles face à la maladie grave ou au décès d'un proche.",
                "Kostenlose Orientierung bei schwerer Krankheit und im Trauerfall für Familien.",
                "Gratis Orientéierung bei schwéierer Krankheet an am Trauerfall fir Familljen.",
              )}
            </p>
          </div>
          {groups.map((group) => (
            <div key={group.title}>
              <div className="text-sm font-semibold text-calm-blue-700 mb-3">{group.title}</div>
              <nav className="flex flex-col gap-2" aria-label={group.title}>
                {group.links.map((link) =>
                  "external" in link && link.external ? (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-calm-blue-600 hover:text-calm-blue-800 transition-colors"
                    >
                      {link.label}
                    </a>
                  ) : link.href === "/en/care" ? (
                    <CareCtaLink
                      key={link.href}
                      href={link.href}
                      sourceSurface="footer"
                      className="text-sm text-calm-blue-600 hover:text-calm-blue-800 transition-colors"
                    >
                      {link.label}
                    </CareCtaLink>
                  ) : (
                    <FooterLink key={link.href} href={link.href}>
                      {link.label}
                    </FooterLink>
                  ),
                )}
              </nav>
            </div>
          ))}
        </div>

        <div className="text-xs text-calm-blue-500 leading-relaxed space-y-3 pt-6 border-t border-calm-blue-200/50">
          <p>
            {l(
              lang,
              "Clarvia ASBL is an independent non-profit association. Clarvia provides practical guidance and signposting. We do not provide emergency, legal, tax, medical, psychological, notarial, banking, financial, or succession advice. Families should consult official sources and qualified professionals for advice about their specific situation.",
              "Clarvia ASBL est une association indépendante à but non lucratif. Clarvia propose des informations pratiques et oriente les familles vers les services compétents. Nous n’assurons pas de service d’urgence et ne fournissons aucun conseil juridique, fiscal, médical, psychologique, notarial, bancaire, financier ou successoral. Pour toute question liée à leur situation personnelle, les familles sont invitées à consulter les sources officielles et à s’adresser à des professionnels qualifiés.",
              "Clarvia ASBL ist ein unabhängiger, gemeinnütziger Verein. Clarvia bietet praktische Orientierung und verweist an die zuständigen Anlaufstellen. Wir leisten keine Notfallhilfe und bieten keine Rechts-, Steuer-, medizinische, psychologische, notarielle, Bank-, Finanz- oder Erbrechtsberatung an. Familien sollten sich bei Fragen zu ihrer persönlichen Situation an offizielle Stellen und entsprechend qualifizierte Fachleute wenden.",
              "Clarvia ASBL ass en onofhängegen, net gewënnorientéierte Veräin. Clarvia bitt praktesch Orientéierung a weist Familljen un déi zoustänneg Servicer an Ulafstellen weider. Mir sinn keen Noutdéngscht a bidden och keng juristesch, steierlech, medezinesch, psychologesch, notariell, Bank-, Finanz- oder Ierfschaftsberodung un. Bei Froen zu hirer perséinlecher Situatioun solle Familljen offiziell Informatiounsquellen consultéieren a sech u qualifizéiert Fachleit wenden.",
            )}
          </p>
          <p className="font-medium">
            {l(
              lang,
              "Clarvia is not an emergency service. If there is an immediate risk to life or safety, please contact your local emergency services immediately.",
              "Clarvia n’est pas un service d’urgence. En cas de danger immédiat pour la vie ou la sécurité d’une personne, veuillez contacter sans délai les services d’urgence locaux.",
              "Clarvia ist kein Notfalldienst. Besteht eine unmittelbare Gefahr für Leben oder Sicherheit, wenden Sie sich bitte sofort an die örtlichen Rettungsdienste.",
              "Clarvia ass keen Noutdéngscht. Wann eng Persoun direkt a Liewensgefor ass oder hir Sécherheet akut menacéiert ass, kontaktéiert wgl. direkt déi lokal Noutdéngschter.",
            )}
          </p>
        </div>

        <div id="cookie-consent-slot-footer" className="mt-8" />

        <div className="text-center text-xs text-calm-blue-500 pt-6 mt-6 border-t border-calm-blue-200/50 space-y-1">
          <p className="font-medium text-sm">Clarvia ASBL</p>
          <p>R.C.S. Luxembourg F15680</p>
          <p>46, Rue de la Lavande · L-1923 Luxembourg</p>
          <p>
            <a href={`/${lang}/contact`} className="hover:text-calm-blue-800 transition-colors">
              {l(
                lang,
                "Contact form",
                "Formulaire de contact",
                "Kontaktformular",
                "Kontaktformulaire",
              )}
            </a>
          </p>
          <p className="mt-2 text-calm-blue-400">
            {l(
              lang,
              "clarvia.org · clarvia.eu",
              "clarvia.org · clarvia.eu",
              "clarvia.org · clarvia.eu",
              "clarvia.org · clarvia.eu",
            )}
            {" · "}
            <CookieSettingsTrigger lang={lang} />
          </p>
          <p className="pt-2">
            <LinkedInLogoLink />
          </p>
        </div>
      </div>
    </footer>
  );
}
