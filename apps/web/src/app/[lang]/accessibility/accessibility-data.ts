import { type Lang } from "@/lib/i18n";

export type AccessibilitySection = {
  heading: string;
  body: string[];
  links?: Array<{ label: string; href: string; external?: boolean }>;
};

export type AccessibilityPageData = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  lastUpdated: string;
  sections: AccessibilitySection[];
};

export const accessibilityStatementData: Record<Lang, AccessibilityPageData> = {
  en: {
    metaTitle: "Accessibility Statement - Clarvia ASBL",
    metaDescription:
      "WCAG 2.1 Level AA accessibility statement, implemented measures, known limitations, feedback channel, and Luxembourg enforcement reference for Clarvia.org.",
    title: "Accessibility Statement",
    lastUpdated: "Last updated: 5 December 2026",
    sections: [
      {
        heading: "1. Commitment and conformance standard",
        body: [
          "Clarvia ASBL is committed to making clarvia.org accessible to families during difficult life events, regardless of ability, device, or assistive technology.",
          "Our target conformance standard is the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA, aligned with the European Accessibility Act (Directive (EU) 2019/882) and Luxembourg accessibility legislation.",
        ],
      },
      {
        heading: "2. Measures implemented on Clarvia.org",
        body: [
          "• Semantic landmarks (<header>, <nav>, <main>, <footer>), descriptive headings, and a keyboard-accessible “Skip to content” link on site pages.",
          "• Keyboard navigation and visible focus indicators across menus, language switchers, accordions, tables, and forms.",
          "• Explicit language tagging (lang) across pages, plus right-to-left (dir=\"rtl\") layout support on Arabic guidance pages and the Arabic Ask Clarvia entry page.",
          "• Programmatic form labels, error linkage (aria-invalid and aria-describedby), and live status announcements for assistive technologies.",
          "• No autoplaying video or audio; embedded video updates use an explicit user-triggered play button.",
        ],
      },
      {
        heading: "3. Known limitations",
        body: [
          "While we strive for WCAG 2.1 AA conformance across clarvia.org, some areas currently have known limitations:",
          "• Third-party components outside Clarvia’s direct markup control, including the Cloudflare Turnstile anti-bot verification widget, external Stripe Checkout / Open Collective / GitHub Sponsors payment pages, and the embedded YouTube player once activated.",
          "• Printable static brochure flipbooks (/brochure*.html), which are maintained separately from the main Next.js templates; all core information is also available on standard HTML pages.",
          "• Automated checks cover core templates, while comprehensive third-party screen-reader auditing across all 1,000 localized guidance pages is ongoing.",
        ],
      },
      {
        heading: "4. Feedback and assistance",
        body: [
          "If you encounter an accessibility barrier on clarvia.org or need information in an alternative format, please report it via our Contact form. Please include the page URL and a short description of the difficulty.",
          "If you need bereavement or terminal-illness administrative guidance and prefer plain email, you can submit a question through Ask Clarvia.",
        ],
        links: [
          { label: "Report an accessibility barrier (Contact form)", href: "/en/contact" },
          { label: "Ask Clarvia", href: "/ask?lang=en" },
        ],
      },
      {
        heading: "5. Enforcement procedure (Luxembourg)",
        body: [
          "Clarvia ASBL is established in the Grand Duchy of Luxembourg. If you do not receive a satisfactory response to an accessibility notice, you may consult Luxembourg’s accessibility oversight authority, the Office de la surveillance de l’accessibilité des produits et services (OSAPS).",
        ],
        links: [
          {
            label: "OSAPS Luxembourg (accessibilite-produits-services.public.lu)",
            href: "https://accessibilite-produits-services.public.lu/en.html",
            external: true,
          },
        ],
      },
    ],
  },

  fr: {
    metaTitle: "Déclaration d’accessibilité - Clarvia ASBL",
    metaDescription:
      "Déclaration d’accessibilité WCAG 2.1 niveau AA, mesures mises en œuvre, limites connues, retour d’expérience et référence à l’OSAPS au Luxembourg pour Clarvia.org.",
    title: "Déclaration d’accessibilité",
    lastUpdated: "Dernière mise à jour : 5 décembre 2026",
    sections: [
      {
        heading: "1. Engagement et norme de conformité",
        body: [
          "Clarvia ASBL s’engage à rendre clarvia.org accessible à toutes les familles confrontées à la maladie grave ou au deuil, quels que soient leurs capacités, leur appareil ou leurs technologies d’assistance.",
          "Notre objectif de conformité est le niveau AA des règles WCAG 2.1, en cohérence avec l’Acte législatif européen sur l’accessibilité (directive (UE) 2019/882) et le cadre luxembourgeois applicable.",
        ],
      },
      {
        heading: "2. Mesures mises en œuvre sur Clarvia.org",
        body: [
          "• Repères sémantiques (<header>, <nav>, <main>, <footer>), hiérarchie claire des titres et lien d’évitement « Aller au contenu » accessible au clavier.",
          "• Navigation au clavier et indicateurs de focus visibles sur les menus, sélecteurs de langue, tableaux et formulaires.",
          "• Balisage explicite de la langue (lang) et prise en charge du sens de lecture droite-gauche (dir=\"rtl\") pour les guides en arabe et la page Ask Clarvia en arabe.",
          "• Étiquettes de formulaire programmatiques, liaison des erreurs (aria-invalid et aria-describedby) et annonces vocales pour les lecteurs d’écran.",
          "• Absence de lecture automatique vidéo ou audio ; la vidéo d’actualité ne se charge qu’après clic explicite.",
        ],
      },
      {
        heading: "3. Limites connues",
        body: [
          "Malgré nos efforts continus, certains éléments présentent encore des limites connues :",
          "• Composants tiers hors de notre contrôle direct : module anti-bot Cloudflare Turnstile, pages de paiement externes (Stripe Checkout, Open Collective, GitHub Sponsors) et lecteur YouTube intégré après activation.",
          "• Brochures statiques imprimables (/brochure*.html), maintenues séparément des modèles principaux ; l’ensemble des informations essentielles reste disponible en HTML standard sur le site.",
          "• Des contrôles automatisés couvrent nos gabarits principaux, mais un audit complet par lecteur d’écran sur les 1 000 pages de guides multilingues reste un travail continu.",
        ],
      },
      {
        heading: "4. Retour d’information et assistance",
        body: [
          "Si vous rencontrez un obstacle d’accessibilité sur clarvia.org ou avez besoin d’une information dans un autre format, signalez-le via notre formulaire de contact en indiquant l’adresse de la page concernée.",
          "Pour obtenir des réponses pratiques par e-mail dans votre langue, vous pouvez utiliser Demandez à Clarvia.",
        ],
        links: [
          { label: "Signaler un problème d’accessibilité (Formulaire de contact)", href: "/fr/contact" },
          { label: "Demandez à Clarvia", href: "/ask?lang=fr" },
        ],
      },
      {
        heading: "5. Voie de recours (Luxembourg)",
        body: [
          "Clarvia ASBL est établie au Grand-Duché de Luxembourg. En l’absence de réponse satisfaisante à un signalement d’accessibilité, vous pouvez contacter l’autorité luxembourgeoise compétente, l’Office de la surveillance de l’accessibilité des produits et services (OSAPS).",
        ],
        links: [
          {
            label: "OSAPS Luxembourg (accessibilite-produits-services.public.lu)",
            href: "https://accessibilite-produits-services.public.lu/fr.html",
            external: true,
          },
        ],
      },
    ],
  },

  de: {
    metaTitle: "Erklärung zur Barrierefreiheit - Clarvia ASBL",
    metaDescription:
      "Erklärung zur Barrierefreiheit nach WCAG 2.1 Konformitätsstufe AA, umgesetzte Maßnahmen, bekannte Einschränkungen, Feedback-Kanal und Durchsetzungsstelle (OSAPS Luxemburg) für Clarvia.org.",
    title: "Erklärung zur Barrierefreiheit",
    lastUpdated: "Zuletzt aktualisiert: 5. Dezember 2026",
    sections: [
      {
        heading: "1. Verpflichtung und Konformitätsziel",
        body: [
          "Clarvia ASBL setzt sich dafür ein, clarvia.org für alle Familien in belastenden Lebenssituationen zugänglich zu machen – unabhängig von individuellen Fähigkeiten, Endgeräten oder assistiven Technologien.",
          "Unser Ziel ist die Konformität mit den Web Content Accessibility Guidelines (WCAG) 2.1, Konformitätsstufe AA, in Ausrichtung am European Accessibility Act (Richtlinie (EU) 2019/882) und dem luxemburgischen Barrierefreiheitsrecht.",
        ],
      },
      {
        heading: "2. Umgesetzte Maßnahmen auf Clarvia.org",
        body: [
          "• Semantische Seitenbereiche (<header>, <nav>, <main>, <footer>), klare Überschriftenstruktur und tastaturbedienbarer Link „Zum Inhalt springen“.",
          "• Tastaturnavigation und sichtbare Fokusmarkierungen in Menüs, Sprachumschaltern, Tabellen und Formularen.",
          "• Explizite Sprachauszeichnung (lang) sowie Rechts-nach-links-Unterstützung (dir=\"rtl\") für arabische Leitfäden und die arabische Seite von Clarvia fragen.",
          "• Zugängliche Formularbeschriftungen, Fehlerzuordnung (aria-invalid und aria-describedby) und Statusansagen für Screenreader.",
          "• Kein automatisch startendes Video oder Audio; eingebettete Videos werden erst nach aktivem Klick geladen.",
        ],
      },
      {
        heading: "3. Bekannte Einschränkungen",
        body: [
          "Trotz kontinuierlicher Verbesserungen bestehen derzeit folgende bekannte Einschränkungen:",
          "• Drittanbieter-Komponenten außerhalb unserer direkten HTML-Kontrolle, insbesondere das Cloudflare-Turnstile-Prüffeld, externe Zahlungsseiten (Stripe Checkout, Open Collective, GitHub Sponsors) sowie der eingebettete YouTube-Player nach Aktivierung.",
          "• Statische druckbare Broschüren (/brochure*.html), die getrennt von den regulären Seitenvorlagen gepflegt werden; alle wesentlichen Inhalte sind auch auf den regulären HTML-Seiten zugänglich.",
          "• Automatisierte Tests decken die zentralen Vorlagen ab; eine vollständige manuelle Screenreader-Prüfung aller 1.000 mehrsprachigen Leitfäden erfolgt fortlaufend.",
        ],
      },
      {
        heading: "4. Feedback und Unterstützung",
        body: [
          "Wenn Sie auf clarvia.org auf eine Barriere stoßen oder Informationen in einem alternativen Format benötigen, melden Sie uns dies bitte über unser Kontaktformular unter Angabe der betroffenen URL.",
          "Für praktische Hilfe im Trauerfall per E-Mail steht Ihnen jederzeit Clarvia fragen zur Verfügung.",
        ],
        links: [
          { label: "Barriere melden (Kontaktformular)", href: "/de/contact" },
          { label: "Clarvia fragen", href: "/ask?lang=de" },
        ],
      },
      {
        heading: "5. Durchsetzungsstelle (Luxemburg)",
        body: [
          "Clarvia ASBL hat ihren Sitz im Großherzogtum Luxemburg. Sollten Sie auf eine Meldung zur Barrierefreiheit keine zufriedenstellende Rückmeldung erhalten, können Sie sich an die zuständige luxemburgische Aufsichtsbehörde wenden: Office de la surveillance de l’accessibilité des produits et services (OSAPS).",
        ],
        links: [
          {
            label: "OSAPS Luxemburg (accessibilite-produits-services.public.lu)",
            href: "https://accessibilite-produits-services.public.lu/de.html",
            external: true,
          },
        ],
      },
    ],
  },

  lu: {
    metaTitle: "Erklärung zur Zougänglechkeet - Clarvia ASBL",
    metaDescription:
      "Erklärung zur Zougänglechkeet no WCAG 2.1 Niveau AA, ëmgesat Moossnamen, bekannt Aschränkungen, Feedback-Wee an OSAPS Lëtzebuerg fir Clarvia.org.",
    title: "Erklärung zur Zougänglechkeet",
    lastUpdated: "Lescht Aktualiséierung: 5. Dezember 2026",
    sections: [
      {
        heading: "1. Engagement a Konformitéitsstandard",
        body: [
          "Clarvia ASBL engagéiert sech, clarvia.org fir all Familljen a schwéiere Liewenssituatiounen zougänglech ze maachen – onofhängeg vu Fäegkeeten, Apparater oder Hëllefstechnologien.",
          "Eist Zil ass d’Konformitéit mat de Web Content Accessibility Guidelines (WCAG) 2.1 Niveau AA, am Aklang mam European Accessibility Act (Direktiv (EU) 2019/882) an dem lëtzebuergesche Kader fir Zougänglechkeet.",
        ],
      },
      {
        heading: "2. Ëmgesat Moossnamen op Clarvia.org",
        body: [
          "• Semantesch Beräicher (<header>, <nav>, <main>, <footer>), kloer Iwwerschrëften an e Link „Direkt bei den Inhalt sprangen“ fir Tastaturnotzer.",
          "• Tastaturnavigatioun a siichtbar Fokus-Indikatoren a Menüen, Sproochwiesseler, Tabellen a Formulairen.",
          "• Explizit Sproochmarkéierung (lang) a Riets-no-lénks-Ënnerstëtzung (dir=\"rtl\") fir arabesch Guiden an déi arabesch Ask-Clarvia-Säit.",
          "• Zougänglech Formulaire-Labelen, Feelerverknëppung (aria-invalid an aria-describedby) a Live-Unsonge fir Screenreader.",
          "• Keng automatesch ofgespillte Videoen oder Toun; agebette Videoe lueden eréischt nom Klick.",
        ],
      },
      {
        heading: "3. Bekannt Aschränkungen",
        body: [
          "Trotz lafende Verbesserunge ginn et de Moment follgend bekannt Aschränkungen:",
          "• Drëttubidder-Komponenten ausserhalb vun eiser direkter Kontroll, wéi de Cloudflare-Turnstile-Widget, extern Bezuel-Säiten (Stripe Checkout, Open Collective, GitHub Sponsors) an den agebette YouTube-Player nom Aktivéieren.",
          "• Statesch dréckbar Broschüren (/brochure*.html), déi separat gepfleegt ginn; all wichteg Informatioune sinn och op den normale HTML-Säite verfügbar.",
          "• Automatiséiert Tester decken d’Haaptsäiten of; eng manuell Screenreader-Kontroll vun alle 1.000 méisproochege Guiden leeft weider.",
        ],
      },
      {
        heading: "4. Feedback an Hëllef",
        body: [
          "Wann Dir op clarvia.org op eng Barrière stousst oder Informatiounen an engem anere Format braucht, mellt eis dat wgl. iwwer eise Kontaktformulaire mat der Adress vun der Säit.",
          "Fir praktesch Orientéierung am Trauerfall per E-Mail kënnt Dir jederzeit Frot Clarvia benotzen.",
        ],
        links: [
          { label: "Barrière mellen (Kontaktformulaire)", href: "/lu/contact" },
          { label: "Frot Clarvia", href: "/ask?lang=lb" },
        ],
      },
      {
        heading: "5. Kontrollautoritéit (Lëtzebuerg)",
        body: [
          "Clarvia ASBL huet hire Sëtz am Groussherzogtum Lëtzebuerg. Wann Dir op eng Meldung zur Zougänglechkeet keng zefriddestellend Äntwert kritt, kënnt Dir Iech un déi zoustänneg lëtzebuergesch Autoritéit wenden: Office de la surveillance de l’accessibilité des produits et services (OSAPS).",
        ],
        links: [
          {
            label: "OSAPS Lëtzebuerg (osaps.lu)",
            href: "https://www.osaps.lu",
            external: true,
          },
        ],
      },
    ],
  },
};
