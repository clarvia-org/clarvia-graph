import { type Lang, l } from "@/lib/i18n";

export interface MembershipBenefitItem {
  id: string;
  icon: "linkedin" | "portrait" | "cohort" | "certificate" | "shield" | "globe";
  title: string;
  body: string;
}

export interface MembershipProofStat {
  value: string;
  label: string;
}

export interface MembershipAudienceCard {
  id: "individuals" | "corporate" | "governance";
  title: string;
  body: string;
}

export interface MembershipTransparencyItem {
  id: "unpaid-board" | "verified-impact" | "flexible-giving" | "clear-governance";
  title: string;
  body: string;
}

export interface MembershipFaqItem {
  question: string;
  answer: string;
}

export function getMembershipMeta(lang: Lang): {
  title: string;
  description: string;
} {
  return {
    title: l(
      lang,
      "Support a Charity Organization & Corporate Giving | Clarvia Nonprofit",
      "Soutenir une Association, Don & Mécénat RSE | Clarvia ASBL",
      "Seriöse Spendenorganisation, Verein & CSR | Clarvia Fördermitgliedschaft",
      "Gemeinnëtzeg Organisatioun ënnerstëtzen & Memberschaft | Clarvia ASBL",
    ),
    description: l(
      lang,
      "Support Clarvia, an independent bereavement charity, grief charity, and humanitarian organization providing 1,000+ free guides across 196 countries. Join as a public charity supporter or nonprofit sponsor through corporate charity sponsorship (€40/month or €480/year) with zero board liability.",
      "Soutenir une association humanitaire et entreprise engagée RSE : devenir mécène, sponsoring associatif, engagement RSE entreprise et RSE Luxembourg (40 €/mois ou 480 €/an) pour financer plus de 1 000 guides gratuits dans 196 pays.",
      "Clarvia als gemeinnützigen Verein unterstützen und soziale Projekte stärken: Fördermitgliedschaft, Corporate Volunteering, als Unternehmen spenden oder Spenden im Trauerfall (40 €/Monat oder 480 €/Jahr) mit optionalem Firmenlogo auf clarvia.org.",
      "Ënnerstëtzt Clarvia, eng onofhängeg gemeinnëtzeg Organisatioun a Lëtzebuerger ASBL (RSE Luxembourg), als assoziéierte Member fir Privatpersounen an Entreprisen (40 €/Mount oder 480 €/Joer) mat optionalem Logo oder Portrait op clarvia.org.",
    ),
  };
}

export function getMembershipProofStats(lang: Lang): MembershipProofStat[] {
  return [
    {
      value: "1,000+",
      label: l(
        lang,
        "localized guides live",
        "guides localisés actifs",
        "lokalisierte Leitfäden live",
        "lokaliséiert Guiden aktiv",
      ),
    },
    {
      value: "196",
      label: l(
        lang,
        "countries & 200 corridors",
        "pays et 200 corridors",
        "Länder & 200 Korridore",
        "Länner & 200 Korridoren",
      ),
    },
    {
      value: "5,396",
      label: l(
        lang,
        "official government citations",
        "sources officielles vérifiées",
        "amtliche Quellenbelege",
        "offiziell Quellebeleeër",
      ),
    },
    {
      value: "100%",
      label: l(
        lang,
        "free, open-source & ad-free",
        "gratuit, open source et sans pub",
        "kostenlos, Open Source & werbefrei",
        "gratis, Open Source & ouni Reklamm",
      ),
    },
  ];
}

export function getMembershipBenefits(lang: Lang): MembershipBenefitItem[] {
  return [
    {
      id: "linkedin",
      icon: "linkedin",
      title: l(
        lang,
        "LinkedIn Affiliation",
        "Affiliation sur LinkedIn",
        "LinkedIn-Zugehörigkeit",
        "LinkedIn-Zougehéieregkeet",
      ),
      body: l(
        lang,
        "Approved Associate Member & Ambassador credentials for your personal profile, company page, or designated contact.",
        "Mention officielle de membre adhérent et ambassadeur pour votre profil personnel, votre page entreprise ou un contact désigné.",
        "Freigegebene Bezeichnung für Ihr persönliches Profil, Ihre Unternehmensseite oder eine benannte Kontaktperson.",
        "Offiziell Bezeechnung fir Äre perséinleche Profil, Är Firmesäit oder eng designéiert Kontaktpersoun.",
      ),
    },
    {
      id: "portrait",
      icon: "portrait",
      title: l(
        lang,
        "Portrait or Logo Listing",
        "Portrait ou logo publié",
        "Porträt oder Logo auf der Website",
        "Portrait oder Logo op der Säit",
      ),
      body: l(
        lang,
        "Public spotlight on clarvia.org: optional 96px card displaying your personal portrait or company logo, title, and LinkedIn link for supporters and partners who choose public recognition.",
        "Mise en avant publique sur clarvia.org : carte facultative de 96 px affichant votre portrait personnel ou le logo de votre entreprise, votre titre et un lien LinkedIn.",
        "Öffentliche Sichtbarkeit auf clarvia.org: optionale 96-px-Karte mit Ihrem Porträt oder Firmenlogo, Titel und direktem LinkedIn-Link für Unterstützende und Partner.",
        "Ëffentlech Visibilitéit op clarvia.org: optional 96-px-Kaart mat Ärem perséinleche Portrait oder Firmelogo, Titel a LinkedIn-Link fir Privatpersounen an Entreprisen.",
      ),
    },
    {
      id: "cohort",
      icon: "cohort",
      title: l(
        lang,
        "Founding Cohort (2026-2027)",
        "Cohorte fondatrice (2026-2027)",
        "Gründerkohorte (2026-2027)",
        "Grënnerkohort (2026-2027)",
      ),
      body: l(
        lang,
        "Inaugural cohort status retained for as long as your membership remains active.",
        "Statut de la cohorte inaugurale conservé tant que votre adhésion reste active.",
        "Status der Gründungskohorte bleibt während der gesamten aktiven Mitgliedschaft erhalten.",
        "Status vun der Grënnerkohort bleift wärend der ganzer aktiver Memberschaft erhalen.",
      ),
    },
    {
      id: "certificate",
      icon: "certificate",
      title: l(
        lang,
        "Instant Admission Certificate",
        "Certificat d'admission immédiat",
        "Sofortiges Aufnahmezertifikat",
        "Direkt Opnam-Zertifikat",
      ),
      body: l(
        lang,
        "Printable PDF confirmation unlocked immediately on screen in your name or company name.",
        "Attestation PDF imprimable débloquée immédiatement à l'écran à votre nom ou à celui de votre entreprise.",
        "Druckbare PDF-Bestätigung sofort am Bildschirm auf Ihren Namen oder Ihr Unternehmen ausgestellt.",
        "Dréckbar PDF-Bestätegung direkt um Schierm op Ären Numm oder Är Entreprise ausgestallt.",
      ),
    },
    {
      id: "shield",
      icon: "shield",
      title: l(
        lang,
        "Zero Board Liability or Meetings",
        "Aucune responsabilité ni réunion",
        "Keine Vorstandshaftung & Termine",
        "Keng Haftung & keng Versammlungen",
      ),
      body: l(
        lang,
        "Non-voting status with zero personal or corporate fiduciary liability, committees, or time quotas.",
        "Statut sans droit de vote, sans responsabilité fiduciaire personnelle ou d'entreprise et sans réunion.",
        "Förderstatus ohne Stimmrecht, ohne persönliche oder betriebliche Organhaftung und ohne Pflichttermine.",
        "Status ouni Stëmmrecht, ouni perséinlech oder geschäftlech Haftung an ouni Zäitverpflichtung.",
      ),
    },
    {
      id: "globe",
      icon: "globe",
      title: l(
        lang,
        "Direct Social Impact (€40/mo)",
        "Impact social direct (40 €/mois)",
        "Direktes soziales Engagement (40 €/Mo.)",
        "Direkten sozialen Impakt (40 €/Mount)",
      ),
      body: l(
        lang,
        "Funds continuous statutory verification across 5,396 official sources so families in 196 countries never face paywalls or ads.",
        "Finance la vérification continue de 5 396 sources officielles afin que les familles de 196 pays disposent d'un accès gratuit et sans publicité.",
        "Finanziert die laufende Prüfung von 5.396 amtlichen Quellen, damit Familien in 196 Ländern dauerhaft kostenlose und werbefreie Hilfe finden.",
        "Finanzéiert déi lafend Iwwerpréiwung vu 5.396 offizielle Quellen, fir datt Familljen an 196 Länner gratis an ouni Reklamm gehollef kréien.",
      ),
    },
  ];
}

export function getMembershipAudienceSection(lang: Lang): {
  badge: string;
  heading: string;
  intro: string;
  cards: MembershipAudienceCard[];
} {
  return {
    badge: l(
      lang,
      "Supporters & Governance",
      "Adhérents et gouvernance",
      "Förderkreis & Governance",
      "Ënnerstëtzer & Gouvernance",
    ),
    heading: l(
      lang,
      "Built for Principled Individual & Corporate Philanthropy",
      "Conçu pour l'engagement associatif et le mécénat d'entreprise",
      "Für wirksames soziales Engagement und verantwortungsvolle Unternehmen",
      "Fir engagéiert Privatpersounen, Stëftungen a verantwortungsvoll Entreprisen",
    ),
    intro: l(
      lang,
      "Associate Membership is designed for supporters who want verifiable global social impact and transparent governance without operational burden.",
      "Le statut de membre adhérent s'adresse aux personnes et organisations qui recherchent un impact social vérifiable et une gouvernance transparente, sans charge opérationnelle.",
      "Die Fördermitgliedschaft richtet sich an Unterstützerinnen, Unterstützer und Unternehmen, die transparente gemeinnützige Arbeit ohne operativen Aufwand stärken möchten.",
      "D'assoziéiert Memberschaft riicht sech u Leit an Entreprisen, déi e konkrete sozialen Impakt an eng transparent Gouvernance ouni administrativen Opwand ënnerstëtze wëllen.",
    ),
    cards: [
      {
        id: "individuals",
        title: l(
          lang,
          "Executives, Advisors & Philanthropy Allies",
          "Dirigeants, conseils et acteurs de la philanthropie",
          "Führungskräfte, Beratende & Fördermitglieder",
          "Féierungskräften, Beroder & Philanthropie-Partner",
        ),
        body: l(
          lang,
          "Ideal for advisors, family offices, and individuals comparing charity organizations, international charities, and bereavement charity options, whether joining as a public charity supporter, honoring legacy giving, making an in memory donation or tribute donation alongside philanthropy foundation peers, or carrying official LinkedIn recognition without charity trustee liability.",
          "Idéal pour les personnes et conseils souhaitant aider une association, soutenir une association humanitaire ou devenir mécène par une adhésion association et un projet d'intérêt général, avec reconnaissance publique sur clarvia.org et mention LinkedIn officielle de membre ou ambassadeur, sans mandat d'administrateur.",
          "Ideal für Unterstützende, Fachleute und Privatpersonen, die einen gemeinnützigen Verein unterstützen oder mit Spenden statt Geschenke bzw. gezielten Spenden im Trauerfall seriöse Hilfe stärken möchten, um soziales Engagement sichtbar ohne Organhaftung zu verbinden.",
          "Ideal fir Fach- a Féierungskräften souwéi Privatpersounen, déi e gemeinnëtzege Veräin ënnerstëtze wëllen, mat optionaler ëffentlecher Unerkennung um Site an offizieller LinkedIn-Affiliatioun ouni d'Flichte vun engem Verwaltungsrotsmember.",
        ),
      },
      {
        id: "corporate",
        title: l(
          lang,
          "Companies, CSR & ESG Strategy Teams",
          "Entreprises, démarche RSE et mécénat",
          "Unternehmen, CSR-Strategie & ESG",
          "Entreprisen, CSR-Strategie & ESG",
        ),
        body: l(
          lang,
          "A straightforward way for employers and firms to partner as a visible nonprofit sponsor and charity partner / nonprofit partner via corporate charity sponsorship, nonprofit sponsorship, and corporate giving programs within your corporate social responsibility (CSR), corporate philanthropy, and ESG strategy: showcase your logo and LinkedIn link in Clarvia's Founding Cohort directory.",
          "Une formule claire pour toute entreprise engagée RSE souhaitant structurer un sponsoring associatif, sponsoring association ou action RSE au cœur de sa responsabilité sociétale (RSE entreprise), politique RSE et engagement RSE entreprise : ancrez votre don entreprise ou mécénat associatif avec logo, titre et lien LinkedIn visibles sur clarvia.org.",
          "Wenn Unternehmen spenden, eine Stiftung spenden-Alternative prüfen oder Corporate Volunteering, Sponsoring Verein sowie soziale Projekte und gemeinnützige Projekte im Bereich CSR Unternehmen verankern möchten: präsentieren Sie Ihren Beitrag in Ihrer CSR-Strategie öffentlich mit Firmenlogo und LinkedIn-Link.",
          "E klore Wee fir Entreprisen am Kader vun hirer RSE Luxembourg an ESG-Strategie: weist Äert gesellschaftlecht Engagement op Wunsch ëffentlech mat Ärem Firmelogo a LinkedIn-Link an der Grënnerkohort op clarvia.org.",
        ),
      },
      {
        id: "governance",
        title: l(
          lang,
          "Independent Global NGO Scope, Transparent Roots",
          "Portée internationale et gouvernance ouverte",
          "Internationale Reichweite & transparente Struktur",
          "International Reechwäit & Lëtzebuerger Wuerzelen",
        ),
        body: l(
          lang,
          "Standing alongside global charities and grief charity peers, Clarvia operates as a charity association and international NGO registered as a local nonprofit among charities in Luxembourg and NGO in Luxembourg peers (Clarvia ASBL, RCS F15680). Our unpaid founding board archives open datasets on CERN Zenodo and the EU OSOR, with support letters from Trauerwee ASBL and TSC Real Estate.",
          "Acteur de la RSE Luxembourg et de l'écosystème associatif au Luxembourg pour tout don Luxembourg auprès des associations caritatives et fondation caritative (Clarvia ASBL, RCS F15680), notre conseil bénévole archive ses données ouvertes sur CERN Zenodo et l'OSOR, avec le soutien initial de Trauerwee ASBL et TSC Real Estate.",
          "Gegründet als gemeinnütziger Verein in Luxemburg (Clarvia ASBL, RCS F15680) verbindet Clarvia globale Trauerhilfe mit maximaler Kostendisziplin als Alternative zu einer klassischen Spenden-Stiftung. Unser ehrenamtlicher Vorstand archiviert offene Datensätze auf CERN Zenodo und dem EU OSOR, begleitet von Trauerwee ASBL und TSC Real Estate.",
          "Clarvia verbënnt déi weltwäit Reechwäit vun enger internationaler ONG mat enger schlanker, benevoler Féierung. Gegrënnt als lokal Lëtzebuerger ASBL (Clarvia ASBL, RCS F15680) sinn eis oppen Datesätz op CERN Zenodo an um EU OSOR archivéiert, mat Ënnerstëtzungsbréiwer vun Trauerwee ASBL an TSC Real Estate.",
        ),
      },
    ],
  };
}

export function getMembershipTransparencySection(lang: Lang): {
  badge: string;
  heading: string;
  intro: string;
  items: MembershipTransparencyItem[];
} {
  return {
    badge: l(
      lang,
      "Transparency & Accountability",
      "Transparence et impact",
      "Transparenz & Wirkung",
      "Transparenz & Impakt",
    ),
    heading: l(
      lang,
      "Why Supporters Evaluating Charity Organizations Choose Clarvia",
      "Pourquoi les donateurs et partenaires RSE choisissent Clarvia",
      "Warum Fördernde auf der Suche nach seriösen Spendenorganisationen Clarvia wählen",
      "Firwat Ënnerstëtzer a Partner Clarvia wielen",
    ),
    intro: l(
      lang,
      "If you are researching reputable charities to donate to, nonprofits to donate to, corporate charity sponsorship, or a public nonprofit sponsor partnership with measurable output, here is how Clarvia governs every euro and recognizes public allies.",
      "Si vous comparez plusieurs associations caritatives pour faire un don association, structurer un engagement RSE entreprise ou devenir mécène avec reconnaissance publique sur clarvia.org, voici nos engagements vérifiables.",
      "Wer sich fragt „Wohin spenden?“, seriöse Spendenorganisationen prüft, Corporate Volunteering plant oder als Unternehmen spenden und öffentlich als Partner sichtbar sein möchte, findet bei Clarvia belegbare Fakten.",
      "Wien sech iwwer gemeinnëtzeg Organisatiounen, RSE Luxembourg a konkret Sozialprojeten informéiert, erwaart kloer a préifbar Fakten. Hei sinn eis Prinzipien.",
    ),
    items: [
      {
        id: "unpaid-board",
        title: l(
          lang,
          "100% Unpaid Founding Board & Zero Commercial Ads",
          "Conseil 100 % bénévole et zéro publicité",
          "100 % ehrenamtlicher Vorstand & werbefrei",
          "100 % benevole Verwaltungsrot & ouni Reklamm",
        ),
        body: l(
          lang,
          "Clarvia pays zero board stipends, zero external fundraising commissions, and runs zero commercial advertising on any guide page. Every contribution supports direct statutory research and free public access.",
          "Aucun administrateur ne perçoit de rémunération et aucune commission de collecte n'est versée. Chaque don association ou cotisation finance directement la vérification juridique et l'accès libre aux guides.",
          "Der Vorstand arbeitet vollständig unentgeltlich und es fließen keine Provisionen an externe Fundraiser. Jeder Beitrag unterstützt unmittelbar das gemeinnützige Projekt und kostenlose Checklisten.",
          "De Verwaltungsrot schafft komplett benevole an et gëtt keng extern Spendeprovisioun. All Bäitrag finanzéiert direkt déi juristesch Recherche an de fräien Zougang.",
        ),
      },
      {
        id: "verified-impact",
        title: l(
          lang,
          "5,396 Verified Official Sources Across 196 Countries",
          "5 396 sources publiques dans 196 pays",
          "5.396 amtliche Quellen in 196 Ländern",
          "5.396 offiziell Quellen an 196 Länner",
        ),
        body: l(
          lang,
          "Every bereaved family and hospital team can inspect the exact ministry, civil registry, and embassy source cited on every page, backed by open datasets published on CERN Zenodo.",
          "Chaque famille, travailleur social ou entreprise peut vérifier les références exactes des ministères, mairies et consulats citées sur chaque guide, avec jeux de données ouverts sur CERN Zenodo.",
          "Jede betroffene Familie und jede Fachstelle kann sämtliche Behörden, Standesämter und Konsulate im Original nachprüfen, ergänzt durch offene Datensätze auf CERN Zenodo.",
          "All Famill an all Institutioun kann déi exakt Ministèren, Gemengen a Konsulater nokucken, ergänzt duerch oppen Datesätz op CERN Zenodo.",
        ),
      },
      {
        id: "flexible-giving",
        title: l(
          lang,
          "Monthly Card, Annual SEPA, or Custom One-Time Gift",
          "Cotisation mensuelle, virement SEPA annuel ou don libre",
          "Monatliche Mitgliedschaft, SEPA jährlich oder Einzelspende",
          "Monatlech Memberschaft, jährlech SEPA oder fräien Don",
        ),
        body: l(
          lang,
          "Whether individuals donate to nonprofit infrastructure at €40/month, companies sponsor a charity at €480/year via SEPA, or supporters choose a custom gift, every supporter sees clear terms and 1-click cancellation.",
          "Que vous optiez pour une adhésion association à 40 €/mois, un don entreprise de 480 €/an par virement SEPA ou un don ponctuel sur la page Soutenir, les conditions restent simples et résiliables en un clic.",
          "Wenn ein gemeinnütziger Verein Spenden monatlich (40 €/Monat) oder im Bereich soziale Projekte per SEPA jährlich (480 €/Jahr) für offene Infrastruktur einsetzt, erwarten Fördernde volle Klarheit: alle Beiträge lassen sich jederzeit mit einem Klick kündigen.",
          "Egal ob Dir mat 40 €/Mount ënnerstëtzt, als Entreprise 480 €/Joer per SEPA bäidréit oder en eenzelnen Don maacht: all Konditioune bleiwen einfach a mat engem Klick kënnegbar.",
        ),
      },
      {
        id: "clear-governance",
        title: l(
          lang,
          "Open Governance & Honest Scope",
          "Gouvernance associative claire et honnête",
          "Offene Vereinsstruktur & klare Angaben",
          "Offen Gouvernance & éierlech Informatioun",
        ),
        body: l(
          lang,
          "For donors comparing the best charities to donate to and top charities to support, we publish our statute rules openly: Associate Membership provides transparent public accountability and optional cohort listing while keeping legal board control strictly independent.",
          "Pour comparer avec clarté les associations caritatives et toute organisation caritative sérieuse, nous publions nos règles statutaires ouvertement : vous choisissez librement votre visibilité LinkedIn tout en préservant l'indépendance éditoriale de l'ASBL.",
          "Wer seriöse Spendenorganisationen und eine verlässliche Spenden Aktion vergleicht, erhält bei Clarvia vollständige Klarheit über Satzung, Verwendungszweck und optionale LinkedIn-Nennung bei voller redaktioneller Unabhängigkeit.",
          "Wien gemeinnëtzeg Organisatiounen a Veräiner vergläicht, kritt bei Clarvia vollstänneg Kloerheet iwwer Statuten, Asaz vun de Mëttelen an optional LinkedIn-Nennung.",
        ),
      },
    ],
  };
}

export function getMembershipFaqs(lang: Lang): MembershipFaqItem[] {
  return [
    {
      question: l(
        lang,
        "Who can join, and does membership confer commercial influence?",
        "Qui peut adhérer et l'adhésion donne-t-elle un droit commercial ?",
        "Wer kann beitreten und entsteht daraus kommerzieller Einfluss?",
        "Wie ka bäitrieden a gëtt dat kommerziellen Afloss?",
      ),
      answer: l(
        lang,
        "Individuals, philanthropy foundations, and companies join as non-voting Associate Members under Clarvia's nonprofit statutes. Whether you join personally or as a corporate social responsibility partner, membership never confers editorial input, referrals, commercial endorsement, or access to user data.",
        "Les particuliers, fondations et entreprises adhèrent comme membres sans droit de vote selon les statuts de notre association à but non lucratif. Qu'il s'agisse d'un engagement personnel ou d'une démarche RSE, l'adhésion ne donne aucune influence éditoriale, recommandation commerciale ni accès aux données.",
        "Einzelpersonen, Stiftungen und Unternehmen treten gemäß der gemeinnützigen Satzung von Clarvia stimmrechtslos im Rahmen einer Fördermitgliedschaft bei. Ob privat oder im Rahmen Ihrer CSR-Strategie: Die Mitgliedschaft gewährt keinen Einfluss auf Inhalte, keine Empfehlungen und keinen Datenzugang.",
        "Privatpersounen, Stëftungen an Entreprisen trieden no de gemeinnëtzege Statute vu Clarvia ouni Stëmmrecht als assoziéiert Memberen bäi. Egal ob privat oder am Kader vun Ärer CSR-Strategie: d'Memberschaft gëtt keen Afloss op d'Inhalter, keng kommerziell Recommandatiounen a keen Zougang zu Donnéeën.",
      ),
    },
    {
      question: l(
        lang,
        "How does Associate Membership differ from being a charity trustee or board member?",
        "Quelle différence avec un mandat d'administrateur au conseil ?",
        "Worin liegt der Unterschied zu einem Vorstandsmandat oder Kuratorium?",
        "Wat ass den Ënnerscheed zu engem Mandat am Verwaltungsrot?",
      ),
      answer: l(
        lang,
        "Voting directors and charity trustees carry statutory governance and fiduciary duties. Associate Members hold an honorary, non-voting supporter status under Articles 7 and 8 of our statutes: you support global social impact and receive official LinkedIn credentials with zero board liability, zero meetings, and zero time obligations.",
        "Les administrateurs ayant droit de vote assument des obligations statutaires et fiduciaires. Les membres adhérents disposent d'un statut honorifique sans droit de vote au titre des articles 7 et 8 de nos statuts : vous soutenez la vie associative et notre impact social mondial avec mention LinkedIn officielle, sans responsabilité juridique ni réunion.",
        "Stimmberechtigte Vorstandsmitglieder tragen gesetzliche Leitungs- und Haftungspflichten. Assoziierte Fördermitglieder erhalten gemäß Artikel 7 und 8 unserer Satzung einen ehrenvollen Status ohne Stimmrecht: Sie fördern gemeinnützige Arbeit weltweit und erhalten offizielle LinkedIn-Referenzen ohne Vorstandshaftung, Gremiensitzungen oder Zeitpflichten.",
        "Stëmmberechtegt Membere vum Verwaltungsrot droe gesetzlech Gouvernance- an Haftungsflichten. Assoziéiert Memberen hunn no Artikel 7 an 8 vun eise Statuten en honorifesche Status ouni Stëmmrecht: Dir stäerkt eise sozialen Impakt weltwäit a kritt offiziell LinkedIn-Referenzen ouni Haftung, Sëtzungen oder Zäitflichten.",
      ),
    },
    {
      question: l(
        lang,
        "When do I receive my certificate, LinkedIn kit, and optional directory card?",
        "Quand reçois-je mon certificat, le kit LinkedIn et ma carte publique ?",
        "Wann erhalte ich Zertifikat, LinkedIn-Kit und den optionalen Eintrag?",
        "Wéini kréien ech mäin Zertifikat, de LinkedIn-Kit an d'ëffentlech Kaart?",
      ),
      answer: l(
        lang,
        "Your printable Admission Certificate and LinkedIn kit unlock immediately on screen after Stripe checkout. Opted-in portrait or company logo cards go live in the cohort directory within 1 to 2 business days and can be removed anytime.",
        "Votre certificat d'admission imprimable et le kit LinkedIn s'affichent immédiatement après le paiement Stripe. Les cartes avec photo ou logo sont publiées dans le répertoire sous 1 à 2 jours ouvrés et retirables à tout moment.",
        "Ihr druckbares Aufnahmezertifikat und das LinkedIn-Kit stehen sofort nach der Stripe-Zahlung am Bildschirm bereit. Optionale Porträt- oder Logokarten erscheinen innerhalb von 1 bis 2 Werktagen im Verzeichnis und sind jederzeit widerrufbar.",
        "Äert dréckbart Opnam-Zertifikat an de LinkedIn-Kit sinn direkt no der Stripe-Bezuelung um Schierm verfügbar. Optional Foto- oder Logokaarte ginn bannent 1 bis 2 Aarbechtsdeeg opgeschalt a kënnen zu all Moment geläscht ginn.",
      ),
    },
    {
      question: l(
        lang,
        "How is Clarvia governed, and can I cancel my membership anytime?",
        "Comment Clarvia est-elle gouvernée et puis-je résilier à tout moment ?",
        "Wie ist Clarvia organisiert und kann ich jederzeit kündigen?",
        "Wéi ass Clarvia organiséiert a kann ech zu all Moment kënnegen?",
      ),
      answer: l(
        lang,
        "Clarvia is an independent nonprofit organization registered as a Luxembourg ASBL (RCS F15680) and governed by an unpaid board, operating open-source public infrastructure across 196 countries. Monthly (€40/month) and annual (€480/year) memberships can be updated or cancelled in one click anytime via the Stripe portal, with no notice period.",
        "Clarvia est une association à but non lucratif indépendante enregistrée comme ASBL au Luxembourg (RCS F15680) et dirigée par un conseil bénévole, opérant une infrastructure publique open source dans 196 pays. Les adhésions mensuelles (40 €/mois) et annuelles (480 €/an) se gèrent ou se résilient en un clic à tout moment via le portail Stripe, sans préavis.",
        "Clarvia ist ein unabhängiger gemeinnütziger Verein, eingetragen als ASBL mit Sitz in Luxemburg (RCS F15680) unter Leitung eines ehrenamtlichen Vorstands, und betreibt quelloffene Infrastruktur für 196 Länder. Monatliche (40 €/Monat) und jährliche (480 €/Jahr) Fördermitgliedschaften lassen sich jederzeit ohne Frist mit einem Klick im Stripe-Portal beenden.",
        "Clarvia ass eng onofhängeg gemeinnëtzeg Organisatioun, registréiert als Lëtzebuerger ASBL (RCS F15680) mat engem benevole Verwaltungsrot, a bedreift Open-Source-Infrastruktur fir 196 Länner. Monatlech (40 €/Mount) a jährlech (480 €/Joer) Memberschafte kënnen zu all Moment ouni Frist mat engem Klick am Stripe-Portal gekënnegt ginn.",
      ),
    },
    {
      question: l(
        lang,
        "How does Clarvia compare when choosing charities to support or fund?",
        "Comment situer Clarvia parmi les associations caritatives à soutenir ?",
        "Wie lässt sich Clarvia mit anderen Hilfsorganisationen und Stiftungen vergleichen?",
        "Wéi steet Clarvia am Verglach mat anere gemeinnëtzege Veräiner?",
      ),
      answer: l(
        lang,
        "Unlike large charities with administrative overhead, 100% of Clarvia's founding board is unpaid, all guides remain open access, and every page links straight to official government sources. Choosing Clarvia among global charities and charities to support funds verifiable public information rather than marketing.",
        "Contrairement aux grandes structures à frais élevés, le conseil fondateur de Clarvia est 100 % bénévole, chaque guide reste ouvert gratuitement et chaque source publique est vérifiable. Choisir Clarvia parmi les associations à soutenir finance directement une information publique utile.",
        "Anders als Organisationen mit hohem Verwaltungsapparat arbeitet der Vorstand von Clarvia zu 100 % ehrenamtlich, jede Checkliste bleibt frei zugänglich und verweist direkt auf amtliche Stellen. Eine echte Alternative zu klassischen gemeinnützigen Stiftungen oder großen Spendenorganisationen.",
        "Anescht wéi grouss Strukturen mat héije Verwaltungskäschte schafft de Grënnerrot vu Clarvia zu 100 % benevole, all Guide bleift fräi zougänglech a verlinkt direkt op offiziell Autoritéiten.",
      ),
    },
    {
      question: l(
        lang,
        "Can I support Clarvia without recurring Associate Membership?",
        "Puis-je aider l'association par un don ponctuel sans adhésion récurrente ?",
        "Kann man auch einmalig spenden statt Fördermitglied zu werden?",
        "Kann ech och eemoleg spenden amplaz vun enger Memberschaft?",
      ),
      answer: l(
        lang,
        "Yes. Supporters who prefer a one-time contribution, in memory donation, or tribute donation rather than recurring Associate Membership or corporate giving programs can make a custom one-time gift anytime via our Support page.",
        "Oui. Les particuliers ou entreprises qui préfèrent une action RSE ponctuelle ou un don libre plutôt qu'une adhésion mensuelle ou un sponsoring associatif annuel peuvent contribuer à tout moment sur la page Soutenir.",
        "Ja. Wer statt einer monatlichen Fördermitgliedschaft lieber gezielt soziale Projekte, Spenden im Trauerfall oder Spenden statt Geschenke einmalig unterstützen möchte, kann jederzeit über unsere Spendenseite beitragen.",
        "Jo. Wien léiwer en eenzelnen Don amplaz vun enger monatlecher Memberschaft mécht, kann zu all Moment iwwer eis Spendesäit en individuellen Bäitrag leeschten.",
      ),
    },
  ];
}
