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
  introParagraphs: readonly string[];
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
    metaTitle: "Peer AI & Digital Help for Nonprofits | Clarvia",
    metaDescription:
      "Clarvia ASBL sets aside limited remote time each month to help fellow nonprofits, hospices, and foundations adopt AI, reduce repetitive admin, optimize Google Ad Grants and Google Ads, or apply for grants together. All revenue funds our free family guidance.",
    breadcrumbLabel: "Nonprofit services",
    badge: "Peer support for nonprofits · Remote",
    h1: "Practical AI & digital help from a fellow nonprofit",
    introParagraphs: [
      "Building Clarvia to help families worldwide meant learning how to do a lot with a very small team: practical AI tools, multilingual guidance across 14 languages, and reaching people through Google Ad Grants and search.",
      "We set aside a small amount of remote time each month to share that experience with peer nonprofits, foundations, and care organizations. There are no agency retainers or sales pitches. All revenue goes straight toward keeping Clarvia's free bereavement and serious-illness guidance running for families everywhere.",
    ],
    offeringsHeading: "How we can help",
    offerings: [
      {
        title: "Helping your team get comfortable with AI",
        body: "Plain-English remote sessions for staff and leaders to explore how AI can genuinely lighten everyday workloads safely and realistically, without hype or technical jargon.",
      },
      {
        title: "Cutting repetitive admin and reaching more languages",
        body: "Small teams often spend hours on manual admin or struggle to keep helpful information up to date across languages. We help you simplify everyday tasks and publish clear, multilingual resources so your staff can spend more time with the people you serve.",
      },
      {
        title: "Google Ad Grants and Google Ads optimization",
        body: "Hands-on help applying for Google for Nonprofits, getting your website ready for Ad Grants compliance, and setting up or improving both Google Ad Grants and regular Google Ads campaigns so more people actually find your work.",
      },
      {
        title: "Joining your grant applications as a co-applicant",
        body: "If your organization wants to apply for funding to modernize its tools or adopt AI, Clarvia ASBL can join as a nonprofit co-applicant or technical partner, strengthening your proposal with our hands-on experience and helping fund the work through grants rather than your core budget.",
      },
    ],
    eligibilityHeading: "Who we work with",
    eligibilityLead:
      "Our natural home is alongside organizations serving people and families through care, illness, and loss, and we are equally happy to help nonprofits in other areas.",
    eligibilityPoints: [
      {
        label: "Hospices, palliative care & bereavement organizations",
        body: "Helping peers in our broader sector work more efficiently directly expands the support available to families.",
      },
      {
        label: "Nonprofits, charities & foundations in any cause",
        body: "You do not need to work in palliative care or bereavement to reach out. Any registered nonprofit or public-interest organization is warmly welcome.",
      },
      {
        label: "Nonprofits only",
        body: "We keep this exclusively for nonprofits and public-interest organizations, not commercial companies.",
      },
    ],
    detailsHeading: "How it works",
    details: [
      {
        label: "Remote & focused",
        value:
          "Everything happens remotely through practical workshops, short projects, or joint grant applications, with no ongoing agency retainers.",
      },
      {
        label: "Small & intentional",
        value:
          "Helping families remains our primary work, so we take on only a small number of peer collaborations each month.",
      },
      {
        label: "Languages",
        value:
          "We hold calls and workshops in English, while working comfortably on websites, guides, and campaigns in any language (our own guidance runs across 14 languages, with email replies in 100+).",
      },
      {
        label: "Accessible pricing",
        value:
          "Get in touch to talk through what you need. Fees are kept realistic for nonprofit budgets, and all revenue funds Clarvia's free, ad-free guidance for families.",
      },
    ],
    fundingNote:
      "Clarvia ASBL is a registered nonprofit association in Luxembourg (RCS F15680), governed by an unpaid founding board.",
    ctaLabel: "Start a conversation",
    patronHeading: "Want to support Clarvia's free guidance for families?",
    patronBody:
      "Individuals and organizations who want to help keep our 196-country guidance library free and ad-free can join as a Founding Patron (€40/month or €480/year, non-voting Associate Member status with instant Stripe invoice).",
    patronCtaLabel: "Become a Founding Patron →",
  },
  fr: {
    metaTitle: "Entraide IA et numérique entre associations | Clarvia",
    metaDescription:
      "Clarvia ASBL réserve un temps limité à distance chaque mois pour aider d'autres associations, hospices et fondations à adopter l'IA, réduire les tâches répétitives, optimiser Google Ad Grants et Google Ads ou déposer un dossier de subvention ensemble. L'intégralité des recettes finance nos guides gratuits.",
    breadcrumbLabel: "Services aux associations",
    badge: "Entraide entre associations · À distance",
    h1: "Un coup de main pratique en IA et numérique par une autre association",
    introParagraphs: [
      "En construisant Clarvia pour aider les familles dans le monde entier, nous avons appris à accomplir beaucoup avec une toute petite équipe : outils d'IA concrets, guides multilingues en 14 langues et visibilité via Google Ad Grants et les moteurs de recherche.",
      "Nous réservons un peu de temps à distance chaque mois pour partager cette expérience avec d'autres associations, fondations et organisations de soins. Sans abonnement d'agence ni discours commercial. L'intégralité des recettes sert directement à maintenir gratuits les guides de Clarvia pour les familles face à la maladie grave et au deuil.",
    ],
    offeringsHeading: "Comment nous pouvons aider",
    offerings: [
      {
        title: "Aider votre équipe à prendre en main l'IA sereinement",
        body: "Sessions à distance simples et concrètes pour les équipes et directions afin d'explorer comment l'IA peut réellement alléger le quotidien en toute sécurité, sans jargon ni effets d'annonce.",
      },
      {
        title: "Alléger les tâches répétitives et publier en plusieurs langues",
        body: "Les petites équipes perdent souvent des heures en tâches administratives manuelles ou peinent à tenir leurs ressources à jour dans plusieurs langues. Nous vous aidons à simplifier le quotidien et à diffuser des informations claires et multilingues pour consacrer plus de temps aux personnes que vous accompagnez.",
      },
      {
        title: "Optimisation Google Ad Grants et Google Ads",
        body: "Appui concret pour demander Google pour les associations, préparer votre site aux exigences d'Ad Grants et structurer ou améliorer vos campagnes Google Ad Grants comme vos campagnes Google Ads classiques afin que davantage de personnes trouvent votre action.",
      },
      {
        title: "Rejoindre vos demandes de subvention comme co-demandeur",
        body: "Si votre organisation souhaite solliciter une subvention pour moderniser ses outils ou adopter l'IA, Clarvia ASBL peut se joindre au dossier en tant que co-demandeur associatif ou partenaire technique, afin de renforcer votre candidature par notre expérience de terrain et de financer le projet par subvention plutôt que sur votre budget courant.",
      },
    ],
    eligibilityHeading: "Avec qui nous travaillons",
    eligibilityLead:
      "Notre cœur de métier est aux côtés des organisations qui accompagnent les personnes et les familles dans le soin, la maladie et le deuil, et nous aidons avec le même plaisir les associations d'autres domaines.",
    eligibilityPoints: [
      {
        label: "Hospices, soins palliatifs et accompagnement du deuil",
        body: "Aider nos pairs du secteur médico-social et du deuil à gagner en efficacité élargit directement le soutien offert aux familles.",
      },
      {
        label: "Associations et fondations de tout domaine d'intérêt général",
        body: "Il n'est pas nécessaire d'œuvrer dans les soins palliatifs ou le deuil pour nous écrire. Toute association ou fondation d'intérêt général est chaleureusement la bienvenue.",
      },
      {
        label: "Secteur non lucratif uniquement",
        body: "Cet accompagnement est réservé exclusivement aux associations et organisations d'intérêt général, et non aux entreprises commerciales.",
      },
    ],
    detailsHeading: "Comment cela fonctionne",
    details: [
      {
        label: "À distance et ciblé",
        value:
          "Tout se fait à distance sous forme d'ateliers pratiques, de projets courts ou de candidatures conjointes à des subventions, sans abonnement d'agence.",
      },
      {
        label: "Volontairement limité",
        value:
          "Aider les familles reste notre mission première : nous n'acceptons donc qu'un petit nombre de collaborations chaque mois.",
      },
      {
        label: "Langues",
        value:
          "Nos échanges et ateliers se déroulent en anglais, mais nous avons l'habitude de travailler sur des sites, contenus et campagnes dans toutes les langues (nos propres guides couvrent 14 langues et nos réponses par e-mail plus de 100).",
      },
      {
        label: "Tarifs accessibles",
        value:
          "Écrivez-nous pour parler de vos besoins. Les tarifs restent adaptés aux budgets associatifs et toutes les recettes financent les guides gratuits et sans publicité de Clarvia.",
      },
    ],
    fundingNote:
      "Clarvia ASBL est une association sans but lucratif enregistrée au Luxembourg (RCS F15680), dirigée par un conseil fondateur bénévole.",
    ctaLabel: "Engager la discussion",
    patronHeading: "Envie de soutenir les guides gratuits de Clarvia pour les familles ?",
    patronBody:
      "Les particuliers et organisations qui souhaitent aider à maintenir nos guides gratuits et sans publicité dans 196 pays peuvent devenir mécènes fondateurs (40 €/mois ou 480 €/an, statut statutaire sans droit de vote avec facture Stripe immédiate).",
    patronCtaLabel: "Devenir mécène fondateur →",
  },
  de: {
    metaTitle: "Praxisnahe KI- & Digital-Hilfe von Non-Profit zu Non-Profit | Clarvia",
    metaDescription:
      "Clarvia ASBL reserviert monatlich begrenzte Remote-Zeit, um andere gemeinnützige Organisationen, Hospize und Stiftungen bei KI-Einsatz, weniger Routinearbeit, Google Ad Grants & Google Ads oder gemeinsamen Förderanträgen zu unterstützen. Sämtliche Einnahmen finanzieren unsere kostenlosen Familien-Leitfäden.",
    breadcrumbLabel: "Angebote für Non-Profits",
    badge: "Hilfe von Non-Profit zu Non-Profit · Remote",
    h1: "Praxisnahe KI- & Digital-Hilfe von Non-Profit zu Non-Profit",
    introParagraphs: [
      "Beim Aufbau von Clarvia für Familien weltweit haben wir gelernt, mit einem sehr kleinen Team viel zu erreichen: praxisnahe KI-Werkzeuge, mehrsprachige Leitfäden in 14 Sprachen und Reichweite über Google Ad Grants und die Suche.",
      "Jeden Monat stellen wir ein begrenztes Kontingent an Remote-Zeit bereit, um diese Erfahrungen mit anderen gemeinnützigen Organisationen, Stiftungen und Pflegeeinrichtungen zu teilen. Ohne Agentur-Retainer und ohne Verkaufsdruck. Sämtliche Einnahmen fließen direkt in den kostenlosen Betrieb von Clarvias Leitfäden bei schwerer Krankheit und im Trauerfall.",
    ],
    offeringsHeading: "Wobei wir helfen können",
    offerings: [
      {
        title: "Ihr Team entspannt an KI heranführen",
        body: "Verständliche Remote-Sitzungen für Mitarbeitende und Leitung, um realistisch und sicher auszuloten, wo KI den Arbeitsalltag wirklich entlastet, ohne Hype und Fachjargon.",
      },
      {
        title: "Wiederkehrende Verwaltungsarbeit reduzieren und mehr Sprachen erreichen",
        body: "Kleine Teams verbringen oft Stunden mit manueller Routinearbeit oder schaffen es kaum, hilfreiche Informationen in mehreren Sprachen aktuell zu halten. Wir helfen Ihnen, Abläufe zu vereinfachen und klare, mehrsprachige Angebote zu veröffentlichen, damit mehr Zeit für die Menschen bleibt, die Sie begleiten.",
      },
      {
        title: "Google Ad Grants und Google Ads optimieren",
        body: "Praktische Unterstützung bei der Bewerbung für Google für Non-Profits, bei den Website-Anforderungen für Ad Grants sowie beim Aufbau und der Optimierung von Google Ad Grants und regulären Google Ads-Kampagnen, damit Ihre Arbeit tatsächlich gefunden wird.",
      },
      {
        title: "Als Mitantragsteller bei Ihren Förderanträgen unterstützen",
        body: "Wenn Ihre Organisation Fördermittel für Digitalisierung oder den Einsatz von KI beantragen möchte, kann Clarvia ASBL als gemeinnütziger Mitantragsteller oder technischer Partner beitreten. Das stärkt Ihren Antrag mit unserer praktischen Erfahrung und ermöglicht eine Finanzierung über Fördergelder statt aus Ihrem Kernbudget.",
      },
    ],
    eligibilityHeading: "Mit wem wir zusammenarbeiten",
    eligibilityLead:
      "Unser natürliches Umfeld sind Organisationen, die Menschen und Familien bei Pflege, Krankheit und Verlust begleiten; ebenso gerne unterstützen wir gemeinnützige Organisationen in anderen Bereichen.",
    eligibilityPoints: [
      {
        label: "Hospize, Palliativ- und Trauerorganisationen",
        body: "Wenn Partner in unserem weiteren Arbeitsfeld effizienter arbeiten können, vergrößert das unmittelbar die Hilfe für betroffene Familien.",
      },
      {
        label: "Gemeinnützige Vereine und Stiftungen aus allen Bereichen",
        body: "Sie müssen nicht in der Palliativ- oder Trauerarbeit tätig sein, um sich zu melden. Jede eingetragene gemeinnützige Organisation ist herzlich willkommen.",
      },
      {
        label: "Ausschließlich für Non-Profits",
        body: "Dieses Angebot gilt ausschließlich für gemeinnützige Organisationen und Organisationen im öffentlichen Interesse, nicht für kommerzielle Unternehmen.",
      },
    ],
    detailsHeading: "Wie es abläuft",
    details: [
      {
        label: "Remote & fokussiert",
        value:
          "Die Zusammenarbeit erfolgt vollständig remote in praktischen Workshops, kurzen Projekten oder gemeinsamen Förderanträgen, ohne laufende Agentur-Retainer.",
      },
      {
        label: "Bewusst klein gehalten",
        value:
          "Die Hilfe für Familien bleibt unsere Hauptaufgabe, deshalb übernehmen wir pro Monat nur wenige gemeinsame Projekte.",
      },
      {
        label: "Sprachen",
        value:
          "Gespräche und Workshops führen wir auf Englisch, arbeiten aber routiniert an Websites, Inhalten und Kampagnen in jeder Sprache (unsere eigenen Leitfäden laufen in 14 Sprachen, unsere E-Mail-Antworten in über 100).",
      },
      {
        label: "Faire Konditionen",
        value:
          "Melden Sie sich einfach für ein kurzes Gespräch. Die Konditionen bleiben realistisch für Non-Profit-Budgets, und sämtliche Einnahmen finanzieren Clarvias kostenlose, werbefreie Orientierung für Familien.",
      },
    ],
    fundingNote:
      "Clarvia ASBL ist ein in Luxemburg eingetragener gemeinnütziger Verein (RCS F15680) mit ehrenamtlichem Gründungsvorstand.",
    ctaLabel: "Gespräch beginnen",
    patronHeading: "Möchten Sie Clarvias kostenlose Familien-Leitfäden unterstützen?",
    patronBody:
      "Privatpersonen und Organisationen, die unsere kostenlose und werbefreie Leitfaden-Bibliothek für 196 Länder sichern möchten, können als Gründungsförderer beitreten (40 €/Monat oder 480 €/Jahr, stimmrechtsloser Status mit sofortiger Stripe-Rechnung).",
    patronCtaLabel: "Gründungsförderer werden →",
  },
  lu: {
    metaTitle: "Praktesch KI- & Digital-Hëllef vun Non-Profit zu Non-Profit | Clarvia",
    metaDescription:
      "Clarvia ASBL reservéiert all Mount begrenzt Remote-Zäit fir aner Non-Profits, Hospizen a Fondatioune bei KI, manner Routineaarbecht, Google Ad Grants & Google Ads oder gemeinsame Subventiounsdemanden ze hëllefen. All Recetten finanzéieren eis gratis Famillje-Guiden.",
    breadcrumbLabel: "Servicer fir Non-Profits",
    badge: "Hëllef ënner Non-Profits · Remote",
    h1: "Praktesch KI- & Digital-Hëllef vun enger anerer Non-Profit",
    introParagraphs: [
      "Wéi mir Clarvia opgebaut hu fir Famillje weltwäit ze hëllefen, hu mir geléiert mat enger ganz klenger Ekipp vill ze erreechen: praktesch KI-Tools, méisproocheg Guiden a 14 Sproochen a Siichtbarkeet iwwer Google Ad Grants an d'Sich.",
      "Mir reservéieren all Mount e bësse Remote-Zäit, fir dës Erfarung mat aneren Non-Profits, Fondatiounen a Fleegeorganisatiounen ze deelen. Ouni Agence-Retaineren an ouni Verkafsdrock. All Recetten fléissen direkt an d'gratis Begleedung vu Clarvia fir Famillje bei schwéierer Krankheet an am Trauerfall.",
    ],
    offeringsHeading: "Woubäi mir hëllefe kënnen",
    offerings: [
      {
        title: "Är Ekipp entspaant u KI eruféieren",
        body: "Verständlech Remote-Sessioune fir Mataarbechter a Leedung, fir realistesch a sécher ze gesinn, wou KI den Alldag wierklech erliichtert, ouni Hype an ouni Fachjargon.",
      },
      {
        title: "Routineaarbecht reduzéieren a méi Sproochen erreechen",
        body: "Kleng Ekippe verbréngen dacks Stonne mat manueller Administratioun oder packen et kaum, hëllefräich Informatiounen a méi Sproochen aktuell ze halen. Mir hëllefen Iech, Ofleef ze vereinfachen a kloer méisproocheg Inhalter ze verëffentlechen, fir datt méi Zäit fir d'Mënsche bleift.",
      },
      {
        title: "Google Ad Grants a Google Ads optiméieren",
        body: "Praktesch Hëllef bei der Demande fir Google fir Non-Profits, bei den Ufuerderungen un Är Websäit a beim Opbau oder der Verbesserung vu Google Ad Grants wéi och normale Google Ads-Campagnen, fir datt méi Mënschen Är Aarbecht och wierklech fannen.",
      },
      {
        title: "Als Mat-Ufroesteller bei Äre Subventiounsdemande matmaachen",
        body: "Wann Är Organisatioun Subventioune wëll ufroen fir hir Tools ze moderniséieren oder KI anzesetzen, kann Clarvia ASBL als gemeinnëtzege Mat-Ufroesteller oder technesche Partner bäitrieden. Dat stäerkt Ären Dossier mat eiser praktescher Erfarung an hëlleft d'Aarbecht iwwer Subventioune statt iwwer Äre Kärbudget ze finanzéieren.",
      },
    ],
    eligibilityHeading: "Mat wiem mir zesummeschaffen",
    eligibilityLead:
      "Eist natierlecht Ëmfeld sinn Organisatiounen, déi Mënschen a Familljen duerch Fleeg, Krankheet a Verloscht begleeden; mir hëllefen awer genee esou gär Non-Profits aus anere Beräicher.",
    eligibilityPoints: [
      {
        label: "Hospizen, Palliativ- an Trauerorganisatiounen",
        body: "Wa Partner an eisem méi breede Secteur méi effizient schaffe kënnen, wiisst direkt d'Hëllef fir betraffe Familljen.",
      },
      {
        label: "Non-Profits, Veräiner a Fondatiounen an all Beräich",
        body: "Dir musst net an der Palliativ- oder Traueraarbecht aktiv sinn fir Iech ze mellen. All registréiert gemeinnëtzeg Organisatioun ass häerzlech wëllkomm.",
      },
      {
        label: "Nëmme fir Non-Profits",
        body: "Dës Offer ass exklusiv fir Non-Profits an Organisatiounen am ëffentlechen Interessi geduecht, net fir kommerziell Entreprisen.",
      },
    ],
    detailsHeading: "Wéi et ofleeft",
    details: [
      {
        label: "Remote & fokusséiert",
        value:
          "Alles geschitt remote a praktesche Workshops, kuerze Projeten oder gemeinsame Subventiounsdemanden, ouni lafend Agence-Retaineren.",
      },
      {
        label: "Bewosst kleng gehalen",
        value:
          "Familljen ze hëllefe bleift eis Haaptmissioun, dofir iwwerhuele mir all Mount nëmmen e puer gemeinsam Projeten.",
      },
      {
        label: "Sproochen",
        value:
          "Gespréicher a Workshops féiere mir op Englesch, mee mir schaffen ouni Problem u Websäiten, Inhalter a Campagnen an all Sprooch (eis eege Guide lafen a 14 Sproochen, eis E-Mail-Äntwerten an iwwer 100).",
      },
      {
        label: "Zougänglech Präisser",
        value:
          "Mellt Iech gär fir e kuerzt Gespréich. D'Konditioune bleiwe realistesch fir Non-Profit-Budgets, an all Recetten finanzéieren d'gratis Guiden ouni Reklamm vu Clarvia fir Familljen.",
      },
    ],
    fundingNote:
      "Clarvia ASBL ass eng zu Lëtzebuerg registréiert Associatioun ouni Gewënnzweck (RCS F15680) mat benevolem Grënnungsrot.",
    ctaLabel: "E Gespréich ufänken",
    patronHeading: "Wëllt Dir Clarvia seng gratis Famillje-Guiden ënnerstëtzen?",
    patronBody:
      "Privatpersounen an Organisatiounen, déi hëllefe wëllen eis gratis Guiden ouni Reklamm an 196 Länner um Lafen ze halen, kënnen als Grënnungsmäzen bäitrieden (40 €/Mount oder 480 €/Joer, ouni Stëmmrecht a mat direkter Stripe-Rechnung).",
    patronCtaLabel: "Grënnungsmäzen ginn →",
  },
};
