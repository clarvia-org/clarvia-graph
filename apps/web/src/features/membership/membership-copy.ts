import { type Lang, l } from "@/lib/i18n";

export interface MembershipProofStat {
  value: string;
  label: string;
}

export interface MembershipHighlightItem {
  id: "access" | "recognition" | "receipts" | "governance";
  title: string;
  body: string;
}

export interface MembershipFaqItem {
  question: string;
  answer: string;
}

export function getPatronTitle(
  lang: Lang,
  variant: "founding" | "ongoing" = "founding",
): string {
  if (variant === "ongoing") {
    return l(lang, "Patron", "Mécène", "Förderer", "Mäzen");
  }
  return l(
    lang,
    "Founding Patron",
    "Mécène fondateur",
    "Gründungsförderer",
    "Grënnungsmäzen",
  );
}

export function getCertificateStatutoryNote(lang: Lang): string {
  return l(
    lang,
    "Recorded in the statutory register of Clarvia ASBL (RCS F15680) as a non-voting Contributing Associate Member pursuant to Articles 7 and 8 of the Articles of Association (zero fiduciary liability).",
    "Inscrit au registre statutaire de Clarvia ASBL (RCS F15680) en qualité de membre adhérent cotisant sans droit de vote conformément aux articles 7 et 8 des statuts (sans responsabilité fiduciaire).",
    "Eingetragen im satzungsgemäßen Register von Clarvia ASBL (RCS F15680) als beitragendes stimmrechtsloses assoziiertes Mitglied gemäß Artikel 7 und 8 der Satzung (ohne Organhaftung).",
    "Am statutaire Regëster vu Clarvia ASBL (RCS F15680) als bäidroenden assoziéierte Member ouni Stëmmrecht geméiss Artikel 7 an 8 vun de Statuten agedroen (ouni Haftung).",
  );
}

export function getMembershipMeta(lang: Lang): {
  title: string;
  description: string;
} {
  return {
    title: l(
      lang,
      "Become a Founding Patron | Clarvia Nonprofit",
      "Devenir mécène fondateur | Clarvia ASBL",
      "Gründungsförderer werden | Clarvia Non-Profit",
      "Grënnungsmäzen ginn | Clarvia ASBL",
    ),
    description: l(
      lang,
      "Support Clarvia's free guides across 196 countries as a Founding Patron (€40/month or €480/year). Instant Stripe receipt and zero board liability.",
      "Soutenez les guides gratuits de Clarvia dans 196 pays comme mécène fondateur (40 €/mois ou 480 €/an). Reçu Stripe immédiat et zéro responsabilité.",
      "Fördern Sie Clarvias kostenlose Leitfäden in 196 Ländern als Gründungsförderer (40 €/Monat oder 480 €/Jahr). Sofortiger Stripe-Beleg, ohne Haftung.",
      "Ënnerstëtzt d'gratis Guiden vu Clarvia an 196 Länner als Grënnungsmäzen (40 €/Mount oder 480 €/Joer). Direkt Stripe-Quittung, ouni Haftung.",
    ),
  };
}

export function getMembershipProofStats(lang: Lang): MembershipProofStat[] {
  return [
    {
      value: "196",
      label: l(
        lang,
        "countries covered",
        "pays couverts",
        "Länder abgedeckt",
        "Länner ofgedeckt",
      ),
    },
    {
      value: "1,000+",
      label: l(
        lang,
        "free localized guides",
        "guides gratuits en ligne",
        "kostenlose Leitfäden",
        "gratis Guiden live",
      ),
    },
    {
      value: "5,396",
      label: l(
        lang,
        "official source citations",
        "sources officielles citées",
        "amtliche Quellenbelege",
        "offiziell Quellebeleeër",
      ),
    },
    {
      value: "100%",
      label: l(
        lang,
        "unpaid board & ad-free",
        "bénévole et sans pub",
        "ehrenamtlich & werbefrei",
        "benevole & ouni Reklamm",
      ),
    },
  ];
}

export function getMembershipHighlights(lang: Lang): MembershipHighlightItem[] {
  return [
    {
      id: "access",
      title: l(
        lang,
        "Funds free global access",
        "Finance l'accès libre mondial",
        "Sichert kostenlosen Zugang weltweit",
        "Finanzéiert fräien Zougang weltwäit",
      ),
      body: l(
        lang,
        "Keeps all 196-country guides continuously verified against ministries, civil registries, and consulates with zero ads or paywalls.",
        "Permet la vérification continue des guides dans 196 pays auprès des ministères, mairies et consulats, sans publicité ni accès payant.",
        "Hält sämtliche Leitfäden in 196 Ländern laufend mit Ministerien, Standesämtern und Konsulaten abgeglichen, dauerhaft ohne Werbung oder Bezahlschranke.",
        "Hält all Guiden an 196 Länner lafend mat Ministèren, Gemengen a Konsulater ofgeglach, ganz ouni Reklamm oder Paywall.",
      ),
    },
    {
      id: "recognition",
      title: l(
        lang,
        "Optional recognition & President's LinkedIn welcome",
        "Visibilité facultative et accueil sur LinkedIn",
        "Optionale Nennung & LinkedIn-Begrüßung",
        "Optional Visibilitéit & LinkedIn-Begréissung",
      ),
      body: l(
        lang,
        "Choose private support or showcase your name or company logo on clarvia.org, plus an optional personal LinkedIn thank-you and welcome from Clarvia's President.",
        "Soutenez discrètement ou affichez votre nom ou logo sur clarvia.org, accompagné d'un mot de bienvenue personnel sur LinkedIn du président de Clarvia (facultatif).",
        "Unterstützen Sie vertraulich oder zeigen Sie Ihren Namen bzw. Ihr Firmenlogo auf clarvia.org, ergänzt um eine optionale persönliche LinkedIn-Begrüßung durch Clarvias Präsidenten.",
        "Ënnerstëtzt diskret oder weist Ären Numm respektiv Firmelogo op clarvia.org, op Wonsch mat engem perséinleche Merci op LinkedIn vum Clarvia-President.",
      ),
    },
    {
      id: "receipts",
      title: l(
        lang,
        "Instant certificate & clean accounting receipt",
        "Attestation et facture Stripe immédiates",
        "Sofortiges Zertifikat & Buchhaltungsbeleg",
        "Direkt Zertifikat & Comptabilitéitsquittung",
      ),
      body: l(
        lang,
        "Download your printable Admission Certificate on screen right away and receive a Stripe invoice and receipt in your name or company name.",
        "Téléchargez immédiatement votre certificat d'admission imprimable et recevez une facture et un reçu Stripe à votre nom ou celui de votre entreprise.",
        "Laden Sie Ihre druckbare Aufnahmebestätigung direkt herunter und erhalten Sie sofort eine Stripe-Rechnung samt Quittung auf Ihren Namen oder Ihr Unternehmen.",
        "Luet Äert dréckbart Opnam-Zertifikat direkt erof a kritt eng Stripe-Rechnung a Quittung op Ären Numm oder Är Entreprise.",
      ),
    },
    {
      id: "governance",
      title: l(
        lang,
        "Zero board liability or meetings",
        "Zéro responsabilité ni réunion",
        "Keine Haftung & keine Termine",
        "Keng Haftung & keng Versammlungen",
      ),
      body: l(
        lang,
        "Non-voting statutory status with zero fiduciary duty, zero committee obligations, and 1-click cancellation anytime.",
        "Statut sans droit de vote, sans obligation fiduciaire ni réunion, résiliable en un clic à tout moment.",
        "Stimmrechtsloser Satzungsstatus ohne Organhaftung, ohne Gremienpflicht und jederzeit mit einem Klick kündbar.",
        "Status ouni Stëmmrecht, ouni Haftung, ouni Sëtzungen a mat engem Klick zu all Moment kënnegbar.",
      ),
    },
  ];
}

export function getMembershipFaqs(lang: Lang): MembershipFaqItem[] {
  return [
    {
      question: l(
        lang,
        "How is my contribution used, and do I receive a business accounting receipt?",
        "Comment ma cotisation est-elle utilisée et quel justificatif comptable est fourni ?",
        "Wie wird mein Beitrag verwendet und erhalte ich einen Beleg für die Buchhaltung?",
        "Wéi gëtt mäi Bäitrag benotzt a kréien ech eng Quittung fir d'Comptabilitéit?",
      ),
      answer: l(
        lang,
        "Your contribution helps cover Clarvia's running costs (hosting, infrastructure, translation, and maintaining our 1,000+ free public guides) so our guidance stays free and ad-free for everyone. Every payment issues an instant Stripe invoice and receipt from Clarvia ASBL (R.C.S. Luxembourg F15680) in your name or company name (with optional billing address and VAT/Tax ID in Stripe Checkout) for accounting records. Clarvia ASBL does not currently issue charitable tax credit certificates.",
        "Votre cotisation aide à couvrir les frais de fonctionnement de Clarvia (hébergement, infrastructure, traduction et mise à jour de nos plus de 1 000 guides publics gratuits) afin que nos ressources restent gratuites et sans publicité pour tous. Chaque paiement génère immédiatement une facture et un reçu Stripe de Clarvia ASBL (R.C.S. Luxembourg F15680) à votre nom ou raison sociale (avec adresse et numéro de TVA facultatifs) pour votre comptabilité. Clarvia ASBL ne délivre pas actuellement de reçu ouvrant droit à un avantage fiscal.",
        "Ihr Beitrag hilft, die laufenden Betriebskosten von Clarvia zu decken (Hosting, Infrastruktur, Übersetzung und Pflege unserer über 1.000 kostenlosen öffentlichen Leitfäden), damit unsere Informationen für alle kostenlos und werbefrei bleiben. Stripe stellt sofort eine Rechnung und Quittung von Clarvia ASBL (R.C.S. Luxembourg F15680) auf Ihren Namen oder Ihr Unternehmen aus (optional mit Rechnungsadresse und USt-IdNr.) für Ihre Buchhaltung. Clarvia ASBL stellt derzeit keine Belege für einen steuerlichen Spendenabzug aus.",
        "Äre Bäitrag hëlleft, déi lafend Betribskäschte vu Clarvia ze decken (Hosting, Infrastruktur, Iwwersetzung an d'Fleeg vun eisen iwwer 1.000 gratis ëffentleche Guiden), fir datt eis Ressourcen fir jiddereen gratis an ouni Reklamm bleiwen. Stripe stellt direkt eng Rechnung a Quittung vu Clarvia ASBL (R.C.S. Luxembourg F15680) op Ären Numm oder Är Entreprise aus (optional mat Adress an TVA-Nummer) fir d'Comptabilitéit. Clarvia ASBL stellt aktuell keng Beleeër fir e Steierabzug aus.",
      ),
    },
    {
      question: l(
        lang,
        "Is there any board liability, time commitment, or commercial influence?",
        "Y a-t-il une responsabilité juridique, un engagement de temps ou une influence commerciale ?",
        "Besteht eine Vorstandshaftung, Zeitpflicht oder kommerzieller Einfluss?",
        "Gëtt et eng Haftung, eng Zäitverpflichtung oder kommerziellen Afloss?",
      ),
      answer: l(
        lang,
        "No. Founding Patrons are recorded internally under Articles 7 and 8 of Clarvia's Articles of Association as non-voting Contributing Associate Members. You carry zero fiduciary or board liability, zero meeting obligations, and no commercial endorsement, referral, or data access.",
        "Non. Les mécènes fondateurs sont inscrits en interne au titre des articles 7 et 8 des statuts de Clarvia comme membres adhérents cotisants sans droit de vote. Vous n'assumez aucune responsabilité d'administrateur, aucune réunion, ni aucun lien commercial ou accès aux données.",
        "Nein. Gründungsförderer werden intern gemäß Artikel 7 und 8 unserer Satzung als stimmrechtslose beitragende assoziierte Mitglieder geführt. Es besteht keinerlei Vorstands- oder Organhaftung, keine Sitzungspflicht und kein Einfluss auf Inhalte, Empfehlungen oder Daten.",
        "Nee. Grënnungsmäzene ginn intern geméiss Artikel 7 an 8 vun de Statuten als bäidroend assoziéiert Memberen ouni Stëmmrecht gefouert. Et gëtt keng Haftung, keng Sëtzungspflicht a keen Afloss op Inhalter oder Donnéeën.",
      ),
    },
    {
      question: l(
        lang,
        "What happens right after checkout?",
        "Que se passe-t-il juste après le paiement ?",
        "Was passiert direkt nach dem Abschluss?",
        "Wat geschitt direkt nom Ofsloss?",
      ),
      answer: l(
        lang,
        "Your printable Admission Certificate and copy-ready LinkedIn credential (Founding Patron · Clarvia) unlock immediately on screen. If you opted in to public recognition and provided a LinkedIn URL, your card goes live on clarvia.org and Clarvia's President will share a personal thank-you and welcome on LinkedIn within 1 to 2 business days.",
        "Votre certificat d'admission imprimable et la mention LinkedIn prête à copier (Mécène fondateur · Clarvia) s'affichent immédiatement. Si vous avez choisi la mention publique avec votre URL LinkedIn, votre carte est publiée sur clarvia.org et le président de Clarvia vous adresse un mot de bienvenue sur LinkedIn sous 1 à 2 jours ouvrés.",
        "Ihre druckbare Aufnahmebestätigung und der kopierfertige LinkedIn-Eintrag (Gründungsförderer · Clarvia) erscheinen sofort am Bildschirm. Bei gewählter öffentlicher Nennung mit LinkedIn-URL geht Ihre Karte innerhalb von 1 bis 2 Werktagen online und Clarvias Präsident begrüßt Sie persönlich auf LinkedIn.",
        "Äert dréckbart Opnam-Zertifikat an de LinkedIn-Text (Grënnungsmäzen · Clarvia) si direkt um Schierm verfügbar. Wann Dir d'ëffentlech Ernimmung mat LinkedIn-URL gewielt hutt, geet Är Kaart bannent 1 bis 2 Aarbechtsdeeg online an de Clarvia-President begréisst Iech perséinlech op LinkedIn.",
      ),
    },
    {
      question: l(
        lang,
        "Can I cancel anytime, pay by annual SEPA transfer, or make a one-time gift?",
        "Puis-je résilier à tout moment, payer par virement SEPA annuel ou faire un don libre ?",
        "Kann ich jederzeit kündigen, per jährlicher SEPA-Überweisung zahlen oder einmalig spenden?",
        "Kann ech zu all Moment kënnegen, per jährlech SEPA bezuelen oder eemoleg spenden?",
      ),
      answer: l(
        lang,
        "Yes. Monthly (€40/month) and annual (€480/year) plans can be cancelled anytime in 1 click from the Stripe portal with no notice period. You can also pay €480/year via SEPA bank transfer below or make a custom one-time gift on our Support page.",
        "Oui. Les formules mensuelles (40 €/mois) et annuelles (480 €/an) sont résiliables en 1 clic à tout moment via le portail Stripe sans préavis. Vous pouvez aussi régler 480 €/an par virement SEPA ci-dessous ou faire un don libre sur la page Soutenir.",
        "Ja. Monatliche (40 €/Monat) und jährliche (480 €/Jahr) Beiträge lassen sich jederzeit ohne Frist mit 1 Klick im Stripe-Portal beenden. Sie können auch 480 €/Jahr per SEPA-Überweisung unten zahlen oder auf unserer Spendenseite frei beitragen.",
        "Jo. Monatlech (40 €/Mount) a jährlech (480 €/Joer) Bäiträg kënnen zu all Moment ouni Frist mat 1 Klick am Stripe-Portal gekënnegt ginn. Dir kënnt och 480 €/Joer per SEPA ënnen iwwerweisen oder eemoleg op eiser Spendesäit bäidroen.",
      ),
    },
  ];
}
