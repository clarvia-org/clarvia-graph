import { parseAskLocale, siteAskHref } from "@/lib/ask-entry";
import {
  type GuidanceHubLang,
  type Lang,
  adsLanguageCode,
  l,
  tr,
} from "@/lib/i18n";
import CareCtaLink from "@/components/CareCtaLink";
import PatronCtaLink from "@/components/PatronCtaLink";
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

function f(
  displayLang: GuidanceHubLang,
  lang: Lang,
  en: string,
  fr: string,
  de: string,
  lu: string,
  es: string,
  ar: string,
): string {
  if (displayLang === "es") return es;
  if (displayLang === "ar") return ar;
  return l(lang, en, fr, de, lu);
}

export default function FooterSection({
  lang,
  displayLang,
  askLocale,
}: {
  lang: Lang;
  displayLang?: GuidanceHubLang;
  askLocale?: string;
}) {
  const effective: GuidanceHubLang = displayLang ?? lang;
  const parsedAskLocale = askLocale ? parseAskLocale(askLocale) : null;
  const askHref = parsedAskLocale
    ? `/ask?lang=${parsedAskLocale}`
    : effective === "es" || effective === "ar"
      ? `/ask?lang=${effective}`
      : siteAskHref(lang);
  const guidanceHref = `/${effective}/guidance`;

  const groups = [
    {
      title: f(
        effective,
        lang,
        tr("en", "Get help"),
        tr("fr", "Get help"),
        tr("de", "Get help"),
        tr("lu", "Get help"),
        "Obtener ayuda",
        "الحصول على المساعدة",
      ),
      links: [
        {
          href: askHref,
          label: f(
            effective,
            lang,
            tr("en", "Ask Clarvia"),
            tr("fr", "Ask Clarvia"),
            tr("de", "Ask Clarvia"),
            tr("lu", "Ask Clarvia"),
            "Preguntar a Clarvia",
            "اسأل كلارفيا",
          ),
        },
        {
          href: guidanceHref,
          label: f(
            effective,
            lang,
            tr("en", "Guidance"),
            tr("fr", "Guidance"),
            tr("de", "Guidance"),
            tr("lu", "Guidance"),
            "Guías prácticas",
            "الأدلة الإرشادية",
          ),
        },
        ...(lang === "en" && effective === "en"
          ? [{ href: "/en/care", label: "Clarvia Care" }]
          : []),
      ],
    },
    {
      title: f(
        effective,
        lang,
        tr("en", "About Clarvia"),
        tr("fr", "About Clarvia"),
        tr("de", "About Clarvia"),
        tr("lu", "About Clarvia"),
        "Sobre Clarvia",
        "عن كلارفيا",
      ),
      links: [
        {
          href: `/${lang}/about`,
          label: f(effective, lang, "About", "À propos", "Über uns", "Iwwer eis", "Acerca de (EN)", "عن كلارفيا (EN)"),
        },
        {
          href: `/${lang}/how-it-works`,
          label: f(
            effective,
            lang,
            tr("en", "How it works"),
            tr("fr", "How it works"),
            tr("de", "How it works"),
            tr("lu", "How it works"),
            "Cómo funciona (EN)",
            "كيف يعمل (EN)",
          ),
        },
        {
          href: { en: "/brochure.html", fr: "/brochure-fr.html", de: "/brochure-de.html", lu: "/brochure-lb.html" }[lang],
          label: f(effective, lang, "Brochure", "Brochure", "Broschüre", "Broschür", "Folleto (EN)", "الكتيّب (EN)"),
        },
        {
          href: `/${lang}/updates`,
          label: f(effective, lang, "Latest", "Actualités", "Aktuelles", "Neiegkeeten", "Actualidad (EN)", "المستجدات (EN)"),
        },
        {
          href: `/${lang}/contact`,
          label: f(effective, lang, "Contact", "Contact", "Kontakt", "Kontakt", "Contacto", "اتصل بنا"),
        },
      ],
    },
    {
      title: f(
        effective,
        lang,
        tr("en", "Participate"),
        tr("fr", "Participate"),
        tr("de", "Participate"),
        tr("lu", "Participate"),
        "Participar",
        "المشاركة",
      ),
      links: [
        {
          href: `/${lang}/support`,
          label: f(effective, lang, "Donate", "Faire un don", "Spenden", "Spenden", "Donar", "تبرع"),
        },
        {
          href: `/${lang}/membership`,
          label: f(
            effective,
            lang,
            "Founding Patrons",
            "Mécènes fondateurs",
            "Gründungsförderer",
            "Grënnungsmäzen",
            "Mecenas fundadores (EN)",
            "الداعمون المؤسسون (EN)",
          ),
        },
        {
          href: `/${lang}/contribute`,
          label: f(effective, lang, "Contribute", "Contribuer", "Mitwirken", "Matmaachen", "Contribuir (EN)", "المساهمة (EN)"),
        },
        {
          href: `/${lang}/for-institutions`,
          label: f(
            effective,
            lang,
            tr("en", "For institutions"),
            tr("fr", "For institutions"),
            tr("de", "For institutions"),
            tr("lu", "For institutions"),
            "Para instituciones (EN)",
            "للمؤسسات (EN)",
          ),
        },
        {
          href: `/${lang}/partners`,
          label: f(
            effective,
            lang,
            tr("en", "For organisations"),
            tr("fr", "For organisations"),
            tr("de", "For organisations"),
            tr("lu", "For organisations"),
            "Para organizaciones (EN)",
            "للمنظمات (EN)",
          ),
        },
        {
          href: `/${lang}/services`,
          label: f(
            effective,
            lang,
            "Nonprofit services",
            "Services aux associations",
            "Angebote für Non-Profits",
            "Servicer fir Non-Profits",
            "Servicios para ONG (EN)",
            "خدمات للجمعيات (EN)",
          ),
        },
        {
          href: "/en/resources/global-employer-bereavement-caregiver-leave",
          label: f(
            effective,
            lang,
            "Employer Leave Guide",
            "Congés proches aidants (EN)",
            "Pflegezeit-Übersicht (EN)",
            "Fleegzäit-Iwwersiicht (EN)",
            "Permisos laborales por duelo (EN)",
            "دليل إجازات العمل للوفاة (EN)",
          ),
        },
        {
          href: "/en/resources/cross-border-estate-apostille-reference",
          label: f(
            effective,
            lang,
            "Estate & Apostille Desk",
            "Successions & Apostille (EN)",
            "Nachlass & Apostille (EN)",
            "Successioun & Apostille (EN)",
            "Sucesiones y Apostilla (EN)",
            "التركات والأبوستيل (EN)",
          ),
        },
        {
          href: "/en/resources/workplace-bereavement-kit",
          label: f(
            effective,
            lang,
            "Workplace Bereavement Kit",
            "Kit employeurs deuil (EN)",
            "Arbeitgeber-Leitfaden (EN)",
            "Arbechtsplaz-Kit (EN)",
            "Kit laboral ante el duelo (EN)",
            "دليل جهات العمل للوفاة (EN)",
          ),
        },
      ],
    },
    {
      title: f(
        effective,
        lang,
        tr("en", "Trust and openness"),
        tr("fr", "Trust and openness"),
        tr("de", "Trust and openness"),
        tr("lu", "Trust and openness"),
        "Transparencia y confianza",
        "الثقة والشفافية",
      ),
      links: [
        {
          href: `/${lang}/legal`,
          label: f(
            effective,
            lang,
            "Legal Notice",
            "Mentions légales",
            "Impressum",
            "Rechtlech Hiwäiser",
            "Aviso legal (EN)",
            "إشعار قانوني (EN)",
          ),
        },
        {
          href: `/${lang}/privacy`,
          label: f(
            effective,
            lang,
            "Privacy Policy",
            "Politique de confidentialité",
            "Datenschutzerklärung",
            "Dateschutzerklärung",
            "Política de privacidad (EN)",
            "سياسة الخصوصية (EN)",
          ),
        },
        {
          href: `/${lang}/accessibility`,
          label: f(
            effective,
            lang,
            "Accessibility",
            "Accessibilité",
            "Barrierefreiheit",
            "Zougänglechkeet",
            "Accesibilidad (EN)",
            "إمكانية الوصول (EN)",
          ),
        },
        ...(lang === "en" && effective === "en"
          ? [{ href: "/en/care/withdraw", label: "Withdraw from contract" }]
          : []),
        {
          href: "/en/research",
          label: f(
            effective,
            lang,
            "Research",
            "Recherche (EN)",
            "Forschung (EN)",
            "Fuerschung (EN)",
            "Investigación (EN)",
            "الأبحاث (EN)",
          ),
        },
        {
          href: "https://data.public.lu/en/organizations/clarvia-asbl/",
          label: f(
            effective,
            lang,
            tr("en", "Open data"),
            tr("fr", "Open data"),
            tr("de", "Open data"),
            tr("lu", "Open data"),
            "Datos abiertos",
            "البيانات المفتوحة",
          ),
          external: true,
        },
        { href: "https://github.com/clarvia-org/clarvia-graph", label: "GitHub", external: true },
        {
          href: "https://github.com/clarvia-org/clarvia-graph/blob/main/docs/REVIEW_POLICY.md",
          label: f(
            effective,
            lang,
            tr("en", "Governance / review policy"),
            tr("fr", "Governance / review policy"),
            tr("de", "Governance / review policy"),
            tr("lu", "Governance / review policy"),
            "Política de revisión (EN)",
            "سياسة المراجعة (EN)",
          ),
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
              {f(
                effective,
                lang,
                "Free terminal-illness and bereavement guidance for families.",
                "Un accompagnement administratif gratuit pour les familles face à la maladie grave ou au décès d'un proche.",
                "Kostenlose Orientierung bei schwerer Krankheit und im Trauerfall für Familien.",
                "Gratis Orientéierung bei schwéierer Krankheet an am Trauerfall fir Familljen.",
                "Orientación administrativa gratuita para familias ante una enfermedad grave o el fallecimiento de un ser querido.",
                "إرشاد إداري مجاني للعائلات في حالات المرض الخطير أو بعد الوفاة.",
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
                  ) : link.href === `/${lang}/membership` ? (
                    <PatronCtaLink
                      key={link.href}
                      href={link.href}
                      sourceSurface="footer"
                      language={adsLanguageCode(lang)}
                      className="text-sm text-calm-blue-600 hover:text-calm-blue-800 transition-colors"
                    >
                      {link.label}
                    </PatronCtaLink>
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
            {f(
              effective,
              lang,
              "Clarvia ASBL is an independent non-profit association. Clarvia provides practical guidance and signposting. We do not provide emergency, legal, tax, medical, psychological, notarial, banking, financial, or succession advice. Families should consult official sources and qualified professionals for advice about their specific situation.",
              "Clarvia ASBL est une association indépendante à but non lucratif. Clarvia propose des informations pratiques et oriente les familles vers les services compétents. Nous n’assurons pas de service d’urgence et ne fournissons aucun conseil juridique, fiscal, médical, psychologique, notarial, bancaire, financier ou successoral. Pour toute question liée à leur situation personnelle, les familles sont invitées à consulter les sources officielles et à s’adresser à des professionnels qualifiés.",
              "Clarvia ASBL ist ein unabhängiger, gemeinnütziger Verein. Clarvia bietet praktische Orientierung und verweist an die zuständigen Anlaufstellen. Wir leisten keine Notfallhilfe und bieten keine Rechts-, Steuer-, medizinische, psychologische, notarielle, Bank-, Finanz- oder Erbrechtsberatung an. Familien sollten sich bei Fragen zu ihrer persönlichen Situation an offizielle Stellen und entsprechend qualifizierte Fachleute wenden.",
              "Clarvia ASBL ass en onofhängegen, net gewënnorientéierte Veräin. Clarvia bitt praktesch Orientéierung a weist Familljen un déi zoustänneg Servicer an Ulafstellen weider. Mir sinn keen Noutdéngscht a bidden och keng juristesch, steierlech, medezinesch, psychologesch, notariell, Bank-, Finanz- oder Ierfschaftsberodung un. Bei Froen zu hirer perséinlecher Situatioun solle Familljen offiziell Informatiounsquellen consultéieren a sech u qualifizéiert Fachleit wenden.",
              "Clarvia ASBL es una asociación independiente sin ánimo de lucro. Clarvia ofrece orientación práctica y remite a fuentes oficiales. No prestamos servicios de emergencia ni asesoramiento jurídico, fiscal, médico, psicológico, notarial, bancario, financiero o sucesorio. Las familias deben consultar las fuentes oficiales y a profesionales cualificados para su situación concreta.",
              "كلارفيا (Clarvia ASBL) جمعية مستقلة غير ربحية تقدم إرشاداً عملياً وإحالة إلى المصادر الرسمية. نحن لا نقدم خدمات طوارئ ولا نقدم استشارات قانونية أو ضريبية أو طبية أو نفسية أو توثيقية أو مصرفية أو مالية أو متعلقة بالميراث. يُنصح بالرجوع إلى الجهات الرسمية والمختصين المؤهلين لكل حالة.",
            )}
          </p>
          <p className="font-medium">
            {f(
              effective,
              lang,
              "Clarvia is not an emergency service. If there is an immediate risk to life or safety, please contact your local emergency services immediately.",
              "Clarvia n’est pas un service d’urgence. En cas de danger immédiat pour la vie ou la sécurité d’une personne, veuillez contacter sans délai les services d’urgence locaux.",
              "Clarvia ist kein Notfalldienst. Besteht eine unmittelbare Gefahr für Leben oder Sicherheit, wenden Sie sich bitte sofort an die örtlichen Rettungsdienste.",
              "Clarvia ass keen Noutdéngscht. Wann eng Persoun direkt a Liewensgefor ass oder hir Sécherheet akut menacéiert ass, kontaktéiert wgl. direkt déi lokal Noutdéngschter.",
              "Clarvia no es un servicio de emergencias. Si existe un riesgo inmediato para la vida o la seguridad, contacte de inmediato con los servicios de emergencia locales.",
              "كلارفيا ليست خدمة طوارئ. في حال وجود خطر فوري على الحياة أو السلامة، يُرجى الاتصال بخدمات الطوارئ المحلية فوراً.",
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
              {f(
                effective,
                lang,
                "Contact form",
                "Formulaire de contact",
                "Kontaktformular",
                "Kontaktformulaire",
                "Formulario de contacto",
                "نموذج التواصل",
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
            <CookieSettingsTrigger lang={lang} displayLang={effective} />
          </p>
          <p className="pt-2">
            <LinkedInLogoLink />
          </p>
        </div>
      </div>
    </footer>
  );
}
