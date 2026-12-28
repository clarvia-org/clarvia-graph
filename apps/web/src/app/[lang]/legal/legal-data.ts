import { type Lang } from "@/lib/i18n";

export type LegalSection = {
  heading: string;
  body: string[];
  links?: Array<{ label: string; href: string; external?: boolean }>;
};

export type LegalPageData = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
};

export const legalNoticeData: Record<Lang, LegalPageData> = {
  en: {
    metaTitle: "Legal Notice & AI Transparency - Clarvia ASBL",
    metaDescription:
      "Statutory imprint, legal identity, hosting details, open licensing, and EU AI Act Article 50 transparency disclosures for Clarvia ASBL (RCS Luxembourg F15680).",
    title: "Legal Notice & AI Transparency",
    lastUpdated: "Last updated: 28 December 2026",
    sections: [
      {
        heading: "1. Publisher and legal identity",
        body: [
          "Website domains: clarvia.org and clarvia.eu.",
          "Operator: CLARVIA ASBL, an independent non-profit association (Association sans but lucratif) governed by Luxembourg law.",
          "Registry number: Registre de Commerce et des Sociétés (RCS) Luxembourg F15680.",
          "Registered office: 46, Rue de la Lavande, L-1923 Luxembourg.",
          "Founded: May 2026.",
          "Governance and statutory directors: Unpaid co-founders and directors Günther Schriver and Tommi Lindfors, supported by core staff and open-source contributors.",
        ],
      },
      {
        heading: "2. Contact",
        body: [
          "For general, institutional, legal, privacy, or accessibility inquiries, please use our Contact form. Families seeking free practical bereavement or terminal-illness guidance should use Ask Clarvia.",
        ],
        links: [
          { label: "Contact form", href: "/en/contact" },
          { label: "Ask Clarvia", href: "/ask?lang=en" },
        ],
      },
      {
        heading: "3. Hosting and technical infrastructure",
        body: [
          "Clarvia.org is hosted on Google Cloud Platform infrastructure in the European Union (europe-west1, Belgium) and delivered behind Cloudflare edge security and caching services.",
          "Automated Ask Clarvia email processing runs on Google Cloud Run in the European Union (europe-west1).",
        ],
      },
      {
        heading: "4. EU AI Act (Article 50) transparency disclosure",
        body: [
          "In accordance with Article 50 of Regulation (EU) 2024/1689 (EU Artificial Intelligence Act), Clarvia discloses where artificial intelligence systems are used in its public services:",
          "• Ask Clarvia (Lex): Inquiries submitted via Ask Clarvia or sent to Lex by email are processed by an automated guidance pipeline using large language models and verification scripts to research official sources, translate messages, and compose structured replies. Replies are signed Lex at Clarvia, may be sent automatically without prior human review, and include official source links so families can verify every step.",
          "• Clarvia Care (optional hands-on support): Third-party artificial intelligence and large language model tools assist our team with research and document drafting; every substantive outgoing reply is reviewed by our team before sending.",
          "• Published multilingual guidance: AI assists with source discovery, drafting, and translation across 14 languages. Published pages undergo automated citation and schema checks plus ongoing staff and community review.",
          "• Clarvia Consequence Graph: Formal checklist assertions in Clarvia Graph require human reviewer approval under our public Review Policy; AI-assisted records remain labelled as AI-assisted after approval.",
        ],
        links: [
          { label: "How Clarvia works", href: "/en/how-it-works" },
          {
            label: "Public Review Policy (GitHub)",
            href: "https://github.com/clarvia-org/clarvia-graph/blob/main/docs/REVIEW_POLICY.md",
            external: true,
          },
        ],
      },
      {
        heading: "5. Scope and non-advice disclaimer",
        body: [
          "Clarvia's public guides, interactive checklist, and Ask Clarvia are free for everyone. Clarvia also offers optional paid personal administrative support (Clarvia Care, in English, for a limited number of families at a time) and limited peer-nonprofit support to help cover running costs and sustain its free mission.",
          "Neither Clarvia's free resources nor its optional paid services constitute an emergency service or individualized legal, tax, medical, psychological, notarial, banking, financial, or succession advice.",
          "Official laws, procedures, fees, and deadlines can change. Always verify critical steps with official public authorities or qualified professionals.",
        ],
      },
      {
        heading: "6. Open-source and open-data licensing",
        body: [
          "Clarvia publishes its software and public-interest data openly: the web application is licensed under Apache-2.0, the Clarvia Graph toolchain under EUPL-1.2, and Clarvia's guidance corpus and research datasets under CC-BY-4.0. Official government and statutory source texts cited by Clarvia remain subject to the terms of their respective publishers.",
          "For security vulnerability disclosures, consult our Security Policy and RFC 9116 security.txt file.",
        ],
        links: [
          {
            label: "clarvia-graph repository (GitHub)",
            href: "https://github.com/clarvia-org/clarvia-graph",
            external: true,
          },
          {
            label: "Governance Document (GitHub)",
            href: "https://github.com/clarvia-org/.github/blob/main/GOVERNANCE.md",
            external: true,
          },
          { label: "security.txt", href: "/.well-known/security.txt" },
        ],
      },
    ],
  },

  fr: {
    metaTitle: "Mentions légales et transparence IA - Clarvia ASBL",
    metaDescription:
      "Mentions légales, identité de l’association, hébergement, licences ouvertes et informations de transparence au titre de l’article 50 du règlement européen sur l’IA pour Clarvia ASBL (RCS Luxembourg F15680).",
    title: "Mentions légales et transparence IA",
    lastUpdated: "Dernière mise à jour : 28 décembre 2026",
    sections: [
      {
        heading: "1. Éditeur et identité légale",
        body: [
          "Noms de domaine : clarvia.org et clarvia.eu.",
          "Éditeur : CLARVIA ASBL, association sans but lucratif indépendante régie par le droit luxembourgeois.",
          "Immatriculation : Registre de Commerce et des Sociétés (RCS) Luxembourg F15680.",
          "Siège social : 46, Rue de la Lavande, L-1923 Luxembourg.",
          "Date de fondation : mai 2026.",
          "Gouvernance et administrateurs statutaires : Günther Schriver et Tommi Lindfors (cofondateurs et administrateurs bénévoles), appuyés par l’équipe salariée et les contributeurs open source.",
        ],
      },
      {
        heading: "2. Contact",
        body: [
          "Pour toute demande générale, institutionnelle, juridique, relative à la protection des données ou à l’accessibilité, veuillez utiliser notre formulaire de contact. Pour obtenir une orientation pratique gratuite face à une maladie grave ou à un décès, utilisez Demandez à Clarvia.",
        ],
        links: [
          { label: "Formulaire de contact", href: "/fr/contact" },
          { label: "Demandez à Clarvia", href: "/ask?lang=fr" },
        ],
      },
      {
        heading: "3. Hébergement et infrastructure technique",
        body: [
          "Clarvia.org est hébergé sur Google Cloud Platform dans l’Union européenne (europe-west1, Belgique) et protégé par les services de sécurité et de mise en cache Cloudflare.",
          "Le traitement automatisé des e-mails Ask Clarvia fonctionne sur Google Cloud Run dans l’Union européenne (europe-west1).",
        ],
      },
      {
        heading: "4. Transparence au titre de l’article 50 du règlement européen sur l’IA",
        body: [
          "Conformément à l’article 50 du règlement (UE) 2024/1689 (AI Act), Clarvia informe les utilisateurs de l’usage de systèmes d’intelligence artificielle dans ses services publics :",
          "• Demandez à Clarvia (Lex) : Les questions envoyées via le formulaire ou par e-mail à Lex sont traitées par un système automatisé utilisant de grands modèles linguistiques et des scripts de vérification afin de rechercher des sources officielles, traduire les messages et préparer une réponse structurée. Les réponses sont signées Lex chez Clarvia, peuvent être envoyées automatiquement sans relecture humaine préalable et incluent des liens vers les sources officielles.",
          "• Clarvia Care (accompagnement facultatif) : Des outils tiers d’intelligence artificielle et de grands modèles linguistiques aident notre équipe pour la recherche et la préparation des projets de documents ; chaque réponse substantielle est vérifiée par notre équipe avant envoi.",
          "• Guides multilingues publiés : L’IA aide à repérer les sources, rédiger et traduire les guides en 14 langues. Les pages publiées font l’objet de contrôles automatisés des citations et schémas ainsi que de révisions par l’équipe et les contributeurs.",
          "• Clarvia Graph : Les assertions formelles publiées dans la liste de démarches nécessitent une approbation humaine selon notre politique de révision publique ; les fiches assistées par IA restent signalées comme telles après validation.",
        ],
        links: [
          { label: "Comment fonctionne Clarvia", href: "/fr/how-it-works" },
          {
            label: "Politique de révision publique (GitHub)",
            href: "https://github.com/clarvia-org/clarvia-graph/blob/main/docs/REVIEW_POLICY.md",
            external: true,
          },
        ],
      },
      {
        heading: "5. Champ d’application et absence de conseil professionnel",
        body: [
          "Les guides publics, la liste de démarches interactive et Demandez à Clarvia sont gratuits pour tous. Clarvia propose également, à titre facultatif et payant, un accompagnement administratif individuel (Clarvia Care, en anglais, pour un nombre limité de familles à la fois) ainsi qu’un soutien limité aux associations partenaires afin d’aider à couvrir ses frais de fonctionnement et de soutenir sa mission gratuite.",
          "Ni les ressources gratuites de Clarvia ni ses services payants facultatifs ne constituent un service d’urgence ni un conseil juridique, fiscal, médical, psychologique, notarial, bancaire, financier ou successoral personnalisé.",
          "Les lois, procédures, tarifs et délais officiels peuvent évoluer. Vérifiez toujours les démarches essentielles auprès des autorités officielles ou de professionnels qualifiés.",
        ],
      },
      {
        heading: "6. Licences open source et données ouvertes",
        body: [
          "Clarvia publie ouvertement son code et ses données d’intérêt public : l’application web est publiée sous licence Apache-2.0, les outils Clarvia Graph sous EUPL-1.2, et les guides ainsi que les jeux de données de recherche sous CC-BY-4.0. Les textes officiels des autorités cités par Clarvia restent soumis aux conditions de leurs éditeurs respectifs.",
          "Pour signaler une vulnérabilité de sécurité, consultez notre politique de sécurité et notre fichier security.txt (RFC 9116).",
        ],
        links: [
          {
            label: "Dépôt clarvia-graph (GitHub)",
            href: "https://github.com/clarvia-org/clarvia-graph",
            external: true,
          },
          {
            label: "Document de gouvernance (GitHub)",
            href: "https://github.com/clarvia-org/.github/blob/main/GOVERNANCE.md",
            external: true,
          },
          { label: "security.txt", href: "/.well-known/security.txt" },
        ],
      },
    ],
  },

  de: {
    metaTitle: "Impressum & KI-Transparenz - Clarvia ASBL",
    metaDescription:
      "Impressum, rechtliche Angaben, Hosting, offene Lizenzen und Transparenzhinweise gemäß Artikel 50 der EU-KI-Verordnung für Clarvia ASBL (RCS Luxemburg F15680).",
    title: "Impressum & KI-Transparenz",
    lastUpdated: "Zuletzt aktualisiert: 28. Dezember 2026",
    sections: [
      {
        heading: "1. Anbieter und rechtliche Angaben",
        body: [
          "Webdomains: clarvia.org und clarvia.eu.",
          "Betreiber: CLARVIA ASBL, unabhängiger gemeinnütziger Verein (Association sans but lucratif) nach luxemburgischem Recht.",
          "Registereintrag: Registre de Commerce et des Sociétés (RCS) Luxemburg F15680.",
          "Vereinssitz: 46, Rue de la Lavande, L-1923 Luxemburg.",
          "Gründung: Mai 2026.",
          "Vorstand und satzungsgemäße Vertretung: Günther Schriver und Tommi Lindfors (ehrenamtliche Mitgründer und Vorstandsmitglieder), unterstützt durch das hauptamtliche Kernteam und Open-Source-Mitwirkende.",
        ],
      },
      {
        heading: "2. Kontakt",
        body: [
          "Für allgemeine, institutionelle, rechtliche, datenschutzrechtliche oder barrierefreiheitsbezogene Anfragen nutzen Sie bitte unser Kontaktformular. Familien mit konkreten Fragen zu schwerer Krankheit oder Trauerfall nutzen bitte Clarvia fragen.",
        ],
        links: [
          { label: "Kontaktformular", href: "/de/contact" },
          { label: "Clarvia fragen", href: "/ask?lang=de" },
        ],
      },
      {
        heading: "3. Hosting und technische Infrastruktur",
        body: [
          "Clarvia.org wird auf Google-Cloud-Platform-Infrastruktur innerhalb der Europäischen Union (europe-west1, Belgien) betrieben und über Cloudflare-Sicherheits- und Caching-Dienste ausgeliefert.",
          "Die automatisierte E-Mail-Verarbeitung von Ask Clarvia läuft auf Google Cloud Run in der Europäischen Union (europe-west1).",
        ],
      },
      {
        heading: "4. Transparenzhinweis gemäß Artikel 50 EU-KI-Verordnung (AI Act)",
        body: [
          "Gemäß Artikel 50 der Verordnung (EU) 2024/1689 (EU-KI-Verordnung) legt Clarvia offen, wo Systeme künstlicher Intelligenz eingesetzt werden:",
          "• Clarvia fragen (Lex): Anfragen über das Formular oder per E-Mail an Lex werden von einer automatisierten Informations-Pipeline mit großen Sprachmodellen und Prüfskripten verarbeitet, um offizielle Quellen zu recherchieren, Nachrichten zu übersetzen und strukturierte Antworten zu erstellen. Antworten werden mit Lex bei Clarvia signiert, können automatisch ohne vorherige menschliche Prüfung versendet werden und enthalten Links zu den amtlichen Quellen.",
          "• Clarvia Care (optionale Unterstützung): Drittanbieter-Werkzeuge der künstlichen Intelligenz und große Sprachmodelle unterstützen unser Team bei Recherche und Dokumentenentwürfen; jede inhaltliche Antwort wird vor dem Versand von unserem Team geprüft.",
          "• Veröffentlichte mehrsprachige Leitfäden: KI unterstützt bei Quellenrecherche, Entwurf und Übersetzung in 14 Sprachen. Veröffentlichte Seiten durchlaufen automatisierte Quellen- und Schemaprüfungen sowie laufende Prüfungen durch Team und Community.",
          "• Clarvia Graph: Formale Checklisten-Aussagen im Clarvia Graph erfordern vor Veröffentlichung eine menschliche Freigabe gemäß unserer öffentlichen Review Policy; KI-gestützte Datensätze bleiben auch nach Freigabe entsprechend gekennzeichnet.",
        ],
        links: [
          { label: "So funktioniert Clarvia", href: "/de/how-it-works" },
          {
            label: "Öffentliche Review Policy (GitHub)",
            href: "https://github.com/clarvia-org/clarvia-graph/blob/main/docs/REVIEW_POLICY.md",
            external: true,
          },
        ],
      },
      {
        heading: "5. Inhaltliche Abgrenzung und Haftungshinweis",
        body: [
          "Clarvias öffentliche Leitfäden, die interaktive Checkliste und Clarvia fragen sind für alle kostenlos. Clarvia bietet zudem optional kostenpflichtige persönliche administrative Unterstützung (Clarvia Care, auf Englisch, für eine begrenzte Anzahl von Familien gleichzeitig) sowie begrenzte Unterstützung für andere gemeinnützige Organisationen an, um die laufenden Kosten zu decken und die kostenlose Mission zu tragen.",
          "Weder die kostenlosen Angebote noch die optionalen kostenpflichtigen Leistungen von Clarvia stellen einen Notfalldienst oder eine individuelle Rechts-, Steuer-, medizinische, psychologische, notarielle, Bank-, Finanz- oder Erbrechtsberatung dar.",
          "Gesetze, Verfahren, Gebühren und Fristen können sich ändern. Prüfen Sie verbindliche Schritte stets anhand amtlicher Stellen oder mit qualifizierten Fachleuten.",
        ],
      },
      {
        heading: "6. Open-Source- und Open-Data-Lizenzen",
        body: [
          "Clarvia veröffentlicht Code und Daten im öffentlichen Interesse offen: die Webanwendung unter Apache-2.0, die Clarvia-Graph-Werkzeuge unter EUPL-1.2 sowie Leitfäden und Forschungsdatensätze unter CC-BY-4.0. Zitierte amtliche Gesetzestexte und Behördendokumente unterliegen den Bedingungen ihrer jeweiligen Herausgeber.",
          "Hinweise zur Meldung von Sicherheitslücken finden Sie in unserer Sicherheitsrichtlinie und unter security.txt (RFC 9116).",
        ],
        links: [
          {
            label: "Repository clarvia-graph (GitHub)",
            href: "https://github.com/clarvia-org/clarvia-graph",
            external: true,
          },
          {
            label: "Governance-Dokument (GitHub)",
            href: "https://github.com/clarvia-org/.github/blob/main/GOVERNANCE.md",
            external: true,
          },
          { label: "security.txt", href: "/.well-known/security.txt" },
        ],
      },
    ],
  },

  lu: {
    metaTitle: "Rechtlech Hiwäiser & KI-Transparenz - Clarvia ASBL",
    metaDescription:
      "Rechtlech Identitéit, Hosting, oppe Lizenzen an Transparenz-Informatiounen nom Artikel 50 vum EU AI Act fir Clarvia ASBL (RCS Lëtzebuerg F15680).",
    title: "Rechtlech Hiwäiser & KI-Transparenz",
    lastUpdated: "Lescht Aktualiséierung: 28. Dezember 2026",
    sections: [
      {
        heading: "1. Editeur a juristesch Identitéit",
        body: [
          "Websäiten: clarvia.org a clarvia.eu.",
          "Bedreiwer: CLARVIA ASBL, onofhängeg Associatioun ouni Gewënnzweck no lëtzebuergeschem Recht.",
          "Registréierung: Registre de Commerce et des Sociétés (RCS) Lëtzebuerg F15680.",
          "Sëtz: 46, Rue de la Lavande, L-1923 Lëtzebuerg.",
          "Grënnung: Mee 2026.",
          "Governance an Administrateuren: Günther Schriver an Tommi Lindfors (benevole Matgrënner an Administrateuren), ënnerstëtzt vum haaptamtleche Kärteam an Open-Source-Contributeuren.",
        ],
      },
      {
        heading: "2. Kontakt",
        body: [
          "Fir allgemeng, institutionell, rechtlech, Dateschutz- oder Zougänglechkeetsufroe benotzt wgl. eise Kontaktformulaire. Familljen, déi gratis praktesch Orientéierung bei enger schwéierer Krankheet oder engem Doudesfall sichen, kënnen Ask Clarvia notzen.",
        ],
        links: [
          { label: "Kontaktformulaire", href: "/lu/contact" },
          { label: "Frot Clarvia", href: "/ask?lang=lb" },
        ],
      },
      {
        heading: "3. Hosting an technesch Infrastruktur",
        body: [
          "Clarvia.org gëtt op Google-Cloud-Platform-Infrastruktur an der Europäescher Unioun (europe-west1, Belsch) gehost an iwwer Cloudflare-Sécherheets- a Caching-Servicer ausgeléiwert.",
          "Déi automatiséiert E-Mail-Verschaffung vun Ask Clarvia leeft op Google Cloud Run an der Europäescher Unioun (europe-west1).",
        ],
      },
      {
        heading: "4. Transparenz nom Artikel 50 vum EU AI Act",
        body: [
          "Geméiss Artikel 50 vun der EU-Veruerdnung 2024/1689 (EU AI Act) informéiert Clarvia iwwer den Asaz vu kënschtlecher Intelligenz:",
          "• Frot Clarvia (Lex): Froen iwwer de Formulaire oder per E-Mail u Lex gi vun enger automatiséierter Pipeline mat grousse Sproochmodeller a Verifizéierungsskripter verschafft, fir offiziell Quellen ze recherchéieren, Noriichten ze iwwersetzen a strukturéiert Äntwerten ze erstellen. D’Äntwerte si mat Lex bei Clarvia ënnerschriwwen, kënnen automatesch ouni virdru mënschlech Kontroll geschéckt ginn a enthalen offiziell Quellelinken.",
          "• Clarvia Care (optional Ënnerstëtzung): Drëttubidder-KI-Tools a grouss Sproochmodeller hëllefen eiser Ekipp bei der Recherche a beim Entwerfe vun Dokumenter; all inhaltlech Äntwert gëtt virum Schécke vun eiser Ekipp iwwerpréift.",
          "• Verëffentlecht méisproocheg Guiden: KI hëlleft bei der Quellensich, dem Entworf an der Iwwersetzung a 14 Sproochen. All Säite ginn automatiséiert op Quellen a Schema gepréift a vum Team a Contributeure weider kontrolléiert.",
          "• Clarvia Graph: Formal Checklëscht-Aussoen am Clarvia Graph musse virun der Verëffentlechung vun engem Mënsch no eiser ëffentlecher Review Policy approuvéiert ginn; KI-ënnerstëtzt Donnéeë bleiwen als solch markéiert.",
        ],
        links: [
          { label: "Wéi Clarvia funktionéiert", href: "/lu/how-it-works" },
          {
            label: "Ëffentlech Review Policy (GitHub)",
            href: "https://github.com/clarvia-org/clarvia-graph/blob/main/docs/REVIEW_POLICY.md",
            external: true,
          },
        ],
      },
      {
        heading: "5. Ofgrenzung a keng professionell Berodung",
        body: [
          "D’ëffentlech Guiden, déi interaktiv Checklëscht a Frot Clarvia si fir jiddereen gratis. Clarvia bitt zousätzlech op optionaler, bezuelter Basis perséinlech administrativ Ënnerstëtzung (Clarvia Care, op Englesch, fir eng begrenzt Zuel vu Famillje gläichzäiteg) souwéi begrenzt Ënnerstëtzung fir aner Non-Profits un, fir déi lafend Käschten ze decken an déi gratis Missioun ze droen.",
          "Weder déi gratis Offeren nach déi optional bezuelte Servicer vu Clarvia sinn en Noutdéngscht oder eng individuell juristesch, steierlech, medezinesch, psychologesch, notariell, Bank-, Finanz- oder Ierfschaftsberodung.",
          "Gesetzer, Prozeduren, Fraisen a Friste kënne sech änneren. Kontrolléiert wichteg Schrëtt ëmmer bei offiziellen Autoritéiten oder qualifizéierte Fachleit.",
        ],
      },
      {
        heading: "6. Open-Source- an Open-Data-Lizenzen",
        body: [
          "Clarvia verëffentlecht säi Code a seng Donnéeën am ëffentlechen Interessi oppen: d’Webapplikatioun ënner Apache-2.0, d’Clarvia-Graph-Tools ënner EUPL-1.2, an d’Guiden a Fuerschungsdatesätz ënner CC-BY-4.0. Zitéiert offiziell Texter vun Autoritéiten ënnerleien de Konditioune vun hire jeeweilegen Editeuren.",
          "Fir Sécherheetslücken ze mellen, consultéiert eis Sécherheetsrichtlinn an d’Datei security.txt (RFC 9116).",
        ],
        links: [
          {
            label: "clarvia-graph Repository (GitHub)",
            href: "https://github.com/clarvia-org/clarvia-graph",
            external: true,
          },
          {
            label: "Governance-Dokument (GitHub)",
            href: "https://github.com/clarvia-org/.github/blob/main/GOVERNANCE.md",
            external: true,
          },
          { label: "security.txt", href: "/.well-known/security.txt" },
        ],
      },
    ],
  },
};
