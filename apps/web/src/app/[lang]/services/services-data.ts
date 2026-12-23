import { type Lang } from "@/lib/i18n";

export interface ServiceOffering {
  title: string;
  body: string;
}

export interface ServicesCopy {
  metaTitle: string;
  metaDescription: string;
  breadcrumbLabel: string;
  badge: string;
  h1: string;
  intro: string;
  offeringsHeading: string;
  offerings: readonly ServiceOffering[];
  eligibilityHeading: string;
  eligibilityLead: string;
  eligibilityPoints: readonly { label: string; body: string }[];
  detailsHeading: string;
  details: readonly { label: string; value: string }[];
  fundingNote: string;
  ctaLabel: string;
  patronHeading: string;
  patronBody: string;
  patronCtaLabel: string;
}

export const SERVICES_SUBJECT_BY_LANG: Record<Lang, string> = {
  en: "Nonprofit services inquiry",
  fr: "Demande de services aux associations",
  de: "Anfrage: Angebote für Non-Profits",
  lu: "Ufro: Servicer fir Non-Profits",
};

export const SERVICES_COPY: Record<Lang, ServicesCopy> = {
  en: {
    metaTitle: "Nonprofit AI & Digital Services | Clarvia",
    metaDescription:
      "Clarvia ASBL makes limited remote time available each month to help peer nonprofits, hospices, and foundations adopt practical AI tools, multilingual workflows, and Google Ad Grants. 100% of fees fund our free family guidance.",
    breadcrumbLabel: "Nonprofit services",
    badge: "Nonprofits only · Remote · Limited monthly availability",
    h1: "Practical AI & digital services for peer nonprofits",
    intro:
      "We make limited time available each month to help peer nonprofits, foundations, and care organizations practically discover and adopt AI tools. No agency retainers. 100% of fees fund Clarvia's free bereavement and serious-illness guidance for families.",
    offeringsHeading: "How we help",
    offerings: [
      {
        title: "Team AI discovery workshops",
        body: "Practical, jargon-free remote sessions for leadership and staff to identify realistic, safe ways to use AI in daily operations.",
      },
      {
        title: "Workflow automation & multilingual content systems",
        body: "Hands-on architecture and prototyping built on the patterns behind Clarvia's own 1,000+ localized guidance pages across 14 languages.",
      },
      {
        title: "Google Ad Grants & digital outreach optimization",
        body: "Guidance on Google for Nonprofits eligibility, Ad Grants applications, website compliance checks, and search campaign structure.",
      },
    ],
    eligibilityHeading: "Who this is for",
    eligibilityLead:
      "Our priority is strengthening organizations that share our broader cause, while keeping our doors open to peer nonprofits across all public-interest sectors.",
    eligibilityPoints: [
      {
        label: "Care, hospice & bereavement nonprofits",
        body: "Hospices, palliative care providers, bereavement charities, hospitals, and social-care organizations are our natural core focus.",
      },
      {
        label: "Other registered nonprofits & foundations",
        body: "Charities, associations, and public-interest foundations outside palliative care and bereavement are warmly welcome to get in touch.",
      },
      {
        label: "Not for commercial companies",
        body: "We do not provide paid consulting or agency services to for-profit businesses.",
      },
    ],
    detailsHeading: "Format & pricing",
    details: [
      { label: "Delivery", value: "100% remote, finite fixed-scope workshops or sprints (no retainers)." },
      { label: "Availability", value: "Limited slots each month alongside Clarvia's core public-interest work." },
      { label: "Pricing", value: "Contact for pricing, scoped practically for nonprofit budgets." },
    ],
    fundingNote:
      "Clarvia ASBL (RCS Luxembourg F15680) is a registered non-profit association governed by an unpaid founding board. Every euro earned from peer-nonprofit services goes directly toward keeping Clarvia's global family guidance free and ad-free.",
    ctaLabel: "Contact us to discuss a project",
    patronHeading: "Commercial company, or want to support Clarvia instead?",
    patronBody:
      "We do not take on commercial consulting clients. Businesses and individuals wishing to sustain Clarvia's free 196-country guidance library can join as a Founding Patron (€40/month or €480/year, statutory non-voting Associate Member status with instant Stripe invoice).",
    patronCtaLabel: "Become a Founding Patron →",
  },
  fr: {
    metaTitle: "Services IA et numériques pour associations | Clarvia",
    metaDescription:
      "Clarvia ASBL consacre un temps limité chaque mois pour aider les associations, hospices et fondations à adopter l'IA, les flux multilingues et Google Ad Grants. 100 % des honoraires financent nos guides gratuits.",
    breadcrumbLabel: "Services aux associations",
    badge: "Associations uniquement · À distance · Disponibilité mensuelle limitée",
    h1: "Services IA et numériques pratiques pour associations",
    intro:
      "Nous réservons un temps limité chaque mois pour aider d'autres associations, fondations et organisations de soins à découvrir et adopter concrètement des outils d'IA. Sans abonnement d'agence. 100 % des honoraires financent l'accompagnement gratuit de Clarvia pour les familles.",
    offeringsHeading: "Comment nous aidons",
    offerings: [
      {
        title: "Ateliers pratiques de découverte de l'IA",
        body: "Sessions à distance concrètes et accessibles pour vos équipes et directions afin d'identifier des usages réalistes et sûrs au quotidien.",
      },
      {
        title: "Automatisation et systèmes de contenu multilingues",
        body: "Accompagnement pratique inspiré des méthodes utilisées pour bâtir et maintenir les plus de 1 000 pages multilingues de Clarvia en 14 langues.",
      },
      {
        title: "Google Ad Grants et optimisation de la visibilité",
        body: "Appui à la candidature Google pour les associations, conformité du site web et structuration de campagnes de recherche efficaces.",
      },
    ],
    eligibilityHeading: "À qui s'adresse ce service",
    eligibilityLead:
      "Nous souhaitons avant tout renforcer les acteurs proches de notre mission, tout en restant ouverts aux associations d'intérêt général d'autres domaines.",
    eligibilityPoints: [
      {
        label: "Secteur des soins, soins palliatifs et deuil",
        body: "Hospices, équipes de soins palliatifs, associations d'accompagnement du deuil et acteurs médico-sociaux sont notre cœur de cible naturel.",
      },
      {
        label: "Autres associations et fondations reconnues",
        body: "Les associations, fondations et ONG actives dans d'autres domaines d'intérêt général sont chaleureusement invitées à nous contacter.",
      },
      {
        label: "Réservé au secteur non lucratif",
        body: "Nous ne proposons pas de prestations de conseil aux entreprises commerciales.",
      },
    ],
    detailsHeading: "Format et tarification",
    details: [
      { label: "Format", value: "100 % à distance, missions courtes à périmètre défini (sans abonnement d'agence)." },
      { label: "Disponibilité", value: "Créneaux limités chaque mois en parallèle de nos programmes gratuits." },
      { label: "Tarifs", value: "Sur demande, adaptés aux budgets associatifs." },
    ],
    fundingNote:
      "Clarvia ASBL (RCS Luxembourg F15680) est une association sans but lucratif dirigée par un conseil bénévole. L'intégralité des recettes issues de ces interventions finance directement nos guides gratuits et sans publicité pour les familles.",
    ctaLabel: "Nous contacter pour un projet",
    patronHeading: "Entreprise commerciale ou envie de soutenir Clarvia autrement ?",
    patronBody:
      "Nous ne réalisons pas de conseil pour le secteur marchand. Les entreprises et particuliers souhaitant soutenir nos guides gratuits dans 196 pays peuvent devenir mécènes fondateurs (40 €/mois ou 480 €/an, statut statutaire sans droit de vote avec facture Stripe immédiate).",
    patronCtaLabel: "Devenir mécène fondateur →",
  },
  de: {
    metaTitle: "KI- & Digital-Angebote für Non-Profits | Clarvia",
    metaDescription:
      "Clarvia ASBL stellt monatlich begrenzte Remote-Kapazitäten für gemeinnützige Organisationen, Hospize und Stiftungen rund um KI-Einsatz, Mehrsprachigkeit und Google Ad Grants bereit. 100 % der Einnahmen finanzieren unsere kostenlosen Familien-Leitfäden.",
    breadcrumbLabel: "Angebote für Non-Profits",
    badge: "Nur für Non-Profits · Remote · Begrenzte monatliche Kapazität",
    h1: "Praxisnahe KI- & Digital-Angebote für Non-Profits",
    intro:
      "Wir stellen jeden Monat begrenzte Kapazitäten bereit, um andere gemeinnützige Organisationen, Stiftungen und Pflegeeinrichtungen praktisch bei der Einführung von KI-Werkzeugen zu unterstützen. Keine Agentur-Retainer. 100 % der Einnahmen finanzieren Clarvias kostenlose Orientierung für Familien.",
    offeringsHeading: "Wobei wir unterstützen",
    offerings: [
      {
        title: "Praxisnahe KI-Einführungsworkshops für Teams",
        body: "Verständliche Remote-Workshops für Leitung und Mitarbeitende, um realistische und sichere KI-Anwendungen im Arbeitsalltag zu finden.",
      },
      {
        title: "Workflow-Automatisierung & mehrsprachige Inhaltssysteme",
        body: "Konkrete Umsetzungshilfe auf Basis der Ansätze hinter Clarvias eigenen über 1.000 mehrsprachigen Leitfäden in 14 Sprachen.",
      },
      {
        title: "Google Ad Grants & digitale Reichweite",
        body: "Unterstützung bei der Antragstellung für Google für Non-Profits, Website-Richtlinienprüfung und dem Aufbau sauberer Suchkampagnen.",
      },
    ],
    eligibilityHeading: "Für wen das Angebot gedacht ist",
    eligibilityLead:
      "Unser Schwerpunkt liegt auf Organisationen im Umfeld unserer Mission; gleichzeitig stehen wir ausdrücklich auch gemeinnützigen Organisationen aus anderen Bereichen offen.",
    eligibilityPoints: [
      {
        label: "Hospize, Palliativ-, Pflege- und Trauerorganisationen",
        body: "Hospize, Palliativdienste, Trauervereine, Kliniken und soziale Träger stehen unserer Kernmission am nächsten.",
      },
      {
        label: "Weitere gemeinnützige Vereine und Stiftungen",
        body: "Eingetragene gemeinnützige Organisationen und Stiftungen außerhalb von Palliativ- und Trauerarbeit sind ebenso herzlich willkommen anzufragen.",
      },
      {
        label: "Nicht für kommerzielle Unternehmen",
        body: "Wir bieten keine bezahlten Beratungs- oder Agenturleistungen für gewinnorientierte Unternehmen an.",
      },
    ],
    detailsHeading: "Rahmen & Konditionen",
    details: [
      { label: "Format", value: "100 % remote, klar abgegrenzte Workshops oder Sprints (keine laufenden Retainer)." },
      { label: "Kapazität", value: "Begrenzte Plätze pro Monat neben Clarvias kostenlosen Kernprogrammen." },
      { label: "Preise", value: "Auf Anfrage, pragmatisch auf Non-Profit-Budgets zugeschnitten." },
    ],
    fundingNote:
      "Clarvia ASBL (RCS Luxemburg F15680) ist ein gemeinnütziger Verein mit ehrenamtlichem Gründungsvorstand. Sämtliche Einnahmen aus diesem Angebot fließen zu 100 % in unsere kostenlosen, werbefreien Leitfäden für Familien weltweit.",
    ctaLabel: "Projekt anfragen",
    patronHeading: "Unternehmen oder Unterstützung ohne Projektanfrage?",
    patronBody:
      "Wir beraten keine kommerziellen Unternehmen. Firmen und Privatpersonen, die Clarvias kostenlose Leitfäden in 196 Ländern fördern möchten, können als Gründungsförderer beitreten (40 €/Monat oder 480 €/Jahr, stimmrechtsloser Status mit sofortiger Stripe-Rechnung).",
    patronCtaLabel: "Gründungsförderer werden →",
  },
  lu: {
    metaTitle: "KI- & Digital-Servicer fir Non-Profits | Clarvia",
    metaDescription:
      "Clarvia ASBL reservéiert all Mount begrenzt Remote-Zäit fir aner Non-Profits, Hospizen a Fondatioune bei praktescher KI, méisproochege Systemer a Google Ad Grants ze hëllefen. 100 % vun de Fraise finanzéieren eis gratis Famillje-Guiden.",
    breadcrumbLabel: "Servicer fir Non-Profits",
    badge: "Nëmme fir Non-Profits · Remote · Begrenzt monatlech Kapazitéit",
    h1: "Praktesch KI- & Digital-Servicer fir Non-Profits",
    intro:
      "Mir reservéieren all Mount begrenzt Zäit, fir aner Non-Profits, Fondatiounen a Fleegeorganisatiounen dobäi ze hëllefen, KI-Tools praktesch ze entdecken an anzesetzen. Keng Agence-Retaineren. 100 % vun de Fraise finanzéieren d'gratis Begleedung vu Clarvia fir Familljen.",
    offeringsHeading: "Woubäi mir hëllefen",
    offerings: [
      {
        title: "Praktesch KI-Workshops fir Ekippen",
        body: "Verständlech Remote-Sessioune fir d'Leedung an d'Mataarbechter, fir realistesch a sécher KI-Uwendungen am Alldag ze fannen.",
      },
      {
        title: "Workflow-Automatiséierung & méisproocheg Inhaltssystemer",
        body: "Konkret Ënnerstëtzung op Basis vun de Musteren hannert Clarvia sengen iwwer 1.000 méisproochege Guiden a 14 Sproochen.",
      },
      {
        title: "Google Ad Grants & digital Siichtbarkeet",
        body: "Hëllef bei der Demande fir Google fir Non-Profits, Kontroll vun der Websäit an Opbau vu kloere Sich-Campagnen.",
      },
    ],
    eligibilityHeading: "Fir wien dës Offer geduecht ass",
    eligibilityLead:
      "Eise Fokus läit op Organisatiounen ronderëm eis Missioun, mee aner gemeinnëtzeg Organisatiounen aus anere Beräicher si genee esou wëllkomm.",
    eligibilityPoints: [
      {
        label: "Hospizen, Palliativ-, Fleege- an Trauerorganisatiounen",
        body: "Hospizen, Palliativservicer, Trauerveräiner a sozial Organisatioune stinn eiser Missioun am noosten.",
      },
      {
        label: "Aner registréiert Non-Profits a Fondatiounen",
        body: "Associatiounen, Fondatiounen an ONGen ausserhalb vun der Palliativ- an Traueraarbecht kënne gär ufroen.",
      },
      {
        label: "Net fir kommerziell Entreprisen",
        body: "Mir bidden keng bezuelte Berodung fir gewënnorientéiert Entreprisen un.",
      },
    ],
    detailsHeading: "Format & Präisser",
    details: [
      { label: "Format", value: "100 % remote, kloer ofgegrenzt Workshops oder Sprints (keng lafend Retaineren)." },
      { label: "Disponibilitéit", value: "Begrenzt Plazen all Mount nieft Clarvia senge gratis Kärprogrammer." },
      { label: "Präisser", value: "Op Ufro, praktesch op Non-Profit-Budgets ofgestëmmt." },
    ],
    fundingNote:
      "Clarvia ASBL (RCS Lëtzebuerg F15680) ass eng gemeinnëtzeg Associatioun mat benevolem Grënnungsrot. 100 % vun den Einnahmen aus dësem Service fléissen direkt an eis gratis Guiden ouni Reklamm fir Famillje weltwäit.",
    ctaLabel: "Projet ufroen",
    patronHeading: "Kommerziell Entreprise oder Clarvia anescht ënnerstëtzen?",
    patronBody:
      "Mir beroden keng kommerziell Entreprisen. Firmen a Privatpersounen, déi d'gratis Guiden vu Clarvia an 196 Länner wëllen ënnerstëtzen, kënnen als Grënnungsmäzen bäitrieden (40 €/Mount oder 480 €/Joer, ouni Stëmmrecht a mat direkter Stripe-Rechnung).",
    patronCtaLabel: "Grënnungsmäzen ginn →",
  },
};
