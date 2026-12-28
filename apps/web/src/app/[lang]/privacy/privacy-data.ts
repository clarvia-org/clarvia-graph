import { type Lang } from "@/lib/i18n";

export type PolicySection = {
  heading: string;
  body: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
};

export type PolicyData = {
  title: string;
  lastUpdated: string;
  sections: PolicySection[];
};

export const privacyCookiePolicy: Record<Exclude<Lang, "lu">, PolicyData> = {
  en: {
    title: "Privacy & Cookie Policy",
    lastUpdated: "Last updated: 28 December 2026",
    sections: [
      {
        heading: "1. What Clarvia.org collects",
        body: [
          "Clarvia ASBL operates Clarvia.org. We respect your privacy and do not sell personal data or run personalized advertising.",
          "Clarvia.org collects limited technical information needed to keep the website secure and working.",
          "Clarvia.org also uses cookieless Cloudflare Web Analytics to measure aggregate page views and site performance without storing cookies or tracking individuals across sites (Article 6(1)(f) GDPR — legitimate interest in operating and improving the service).",
          "Where permitted under section 2, Clarvia.org uses Google Analytics (G-K67M5B4932) and Google Ads conversion measurement to understand website traffic, improve our bereavement checklists, and measure whether outreach helps families find our free guides and Ask Clarvia.",
          "We do not use advertising personalization or remarketing (ad_personalization and personalization_storage remain denied globally).",
          "If you contact us for free bereavement administrative guidance or support, we also process the personal data you choose to share as described in section 5.",
        ],
      },
      {
        heading: "2. Cookies, regional consent defaults, and choices",
        body: [
          "For visitors in the European Economic Area (EEA), the United Kingdom, and Switzerland (32 regions), optional Google Analytics and Google Ads cookies are disabled by default (Consent Mode v2 defaults analytics_storage, ad_storage, and ad_user_data to denied). No optional analytics or advertising cookies are written to your device unless you click “Accept all”.",
          "Outside the EEA, the United Kingdom, and Switzerland, non-personalized analytics and conversion measurement are enabled by default unless you click “Decline / Essential only”. Advertising personalization and remarketing remain disabled globally.",
          "If you click “Decline / Essential only”, optional cookies remain blocked. Google may receive limited cookieless measurement signals where supported by Google Consent Mode, but analytics and advertising storage remain denied.",
          "You can change or withdraw your choice at any time by clicking “Cookie settings” in the website footer.",
        ],
      },
      {
        heading: "3. Cookies and browser storage Clarvia.org uses",
        body: [
          "Actual cookies and storage entries depend on your region, your consent choice, and the features you use. Browser localStorage and sessionStorage items listed as strictly necessary stay on your device to remember your preferences, protect forms against automated abuse, or prevent duplicate technical beacons.",
        ],
        table: {
          headers: ["Name", "Provider / Type", "Purpose", "Expiry / Retention"],
          rows: [
            [
              "clarvia-consent",
              "Clarvia.org (localStorage, strictly necessary)",
              "Stores your cookie consent status, version, and timestamp so your choice is respected on return visits.",
              "Until cleared in browser settings",
            ],
            [
              "clarvia-ask-locale",
              "Clarvia.org (localStorage, strictly necessary)",
              "Remembers your selected display language on Ask Clarvia (/ask).",
              "Until cleared in browser settings",
            ],
            [
              "clarvia-ask-submitted / clarvia-ask-ref / clarvia-ask-market",
              "Clarvia.org (sessionStorage, strictly necessary)",
              "Confirms a completed Ask Clarvia submission on the confirmation screen and keeps coarse partner or guide context for the active browser tab.",
              "End of browser tab session",
            ],
            [
              "clarvia-donation-tracked-*",
              "Clarvia.org (localStorage, strictly necessary)",
              "Prevents duplicate confirmation events if a Stripe donation or membership confirmation page is reloaded.",
              "Until cleared in browser settings",
            ],
            [
              "clarvia-care-tracked-*",
              "Clarvia.org (localStorage, strictly necessary)",
              "Prevents duplicate confirmation events if a Clarvia Care subscription confirmation page is reloaded.",
              "Until cleared in browser settings",
            ],
            [
              "clarvia-patron-pending-name",
              "Clarvia.org (sessionStorage, strictly necessary)",
              "Temporarily keeps the patron or company display name across the Stripe Checkout redirect so the Admission Certificate opens pre-filled on return.",
              "Cleared on confirmation or end of browser tab session",
            ],
            [
              "Cloudflare WAF / Turnstile tokens (e.g., __cf_bm)",
              "Cloudflare (strictly necessary security)",
              "Protects Clarvia.org and form endpoints against bots and automated abuse.",
              "Session / up to 30 minutes",
            ],
            [
              "_ga",
              "Google Analytics (optional cookie)",
              "Distinguishes users for website analytics when measurement storage is permitted.",
              "Up to 2 years",
            ],
            [
              "_ga_K67M5B4932",
              "Google Analytics (optional cookie)",
              "Persists session state for analytics when measurement storage is permitted.",
              "Up to 2 years",
            ],
            [
              "_gcl_au",
              "Google Ads / Google Tag (optional cookie)",
              "Measures advertising and outreach conversions when measurement storage is permitted.",
              "Up to 3 months",
            ],
            [
              "_gcl_aw",
              "Google Ads (optional cookie)",
              "Stores Google ad click information for conversion attribution when measurement storage is permitted.",
              "Up to 90 days",
            ],
          ],
        },
      },
      {
        heading: "4. Donations, Founding Patrons (Associate Membership), and external payment services",
        body: [
          "Clarvia.org may link to or redirect you to external payment and donation services, such as Stripe, GitHub Sponsors, or Open Collective.",
          "Those services are separate from Clarvia.org and operate under their own privacy and cookie policies. Clarvia ASBL is not responsible for cookies or tracking used on external websites.",
          "If you apply to join Clarvia ASBL as a Founding Patron (statutorily recorded as a non-voting Associate Member, either as an individual or on behalf of an organisation), we record your name or organisation name and designated contact, email address, admission date, billing interval, and membership status in our internal Register of Associate Members as required under our Articles of Association and Luxembourg non-profit law (Articles 6(1)(b) and 6(1)(c) GDPR). During Stripe Checkout, you may optionally provide a billing address, company name, and Tax or VAT ID so Stripe can issue an accounting invoice and receipt.",
          "Public recognition on Clarvia.org and an optional public thank-you and welcome post on LinkedIn by Clarvia's President (displaying your name or organisation name, portrait or company logo, short title, and personal or company LinkedIn link) are strictly optional and processed only with your explicit opt-in consent (Article 6(1)(a) GDPR). You may withdraw publication consent and request removal of your public listing at any time via our Contact form without affecting your membership.",
          "Please do not include sensitive family, health, or bereavement details in payment references or donation messages.",
        ],
      },
      {
        heading: "5. Lex, contact and support requests",
        body: [
          "The Ask us form on Clarvia.org starts the same automated email guidance as writing to Clarvia. Replies may be sent automatically and are signed Lex at Clarvia. You can also contact us by email or submit a contact or experience-feedback form. We process the information needed to respond, including your email address, preferred language, message content, email thread history, and the addresses of anyone you include in the conversation.",
          "Please do not include identification numbers, bank details, or names of living people unless they are needed for us to answer. Although the GDPR generally does not apply to deceased people, information about a death may still identify or concern living people, so please share only what is necessary.",
          "Lex is the name used to sign Clarvia’s automated end-of-life and bereavement information emails. We use artificial intelligence tools, including large language models, to translate messages, research relevant information, and prepare conversational replies with sources and suggested next steps.",
          "Lex replies may be sent automatically without prior review by a Clarvia volunteer. Authorised Clarvia staff and volunteers may review conversations afterward for safety, quality, or support purposes.",
          "For Ask Clarvia (Lex), our AI and infrastructure providers process information on Clarvia’s behalf and under Clarvia’s instructions. We use providers with appropriate data-processing agreements. Under our arrangements with them, they are not permitted to use message content to train their general-purpose models.",
          "Clarvia Care (optional paid hands-on administrative support): If you request a free evaluation, subscribe to Clarvia Care, or submit a contract withdrawal request, we process your email address, administrative context, correspondence, and billing records to evaluate your situation, deliver the service, or process cancellation and refunds (Article 6(1)(b) GDPR: pre-contractual steps and performance of a contract; Article 6(1)(c) GDPR: statutory 10-year retention of Stripe billing and accounting records under Luxembourg law). Please do not send medical records, clinical diagnoses, passwords, PINs, or payment card numbers.",
          "Clarvia Care AI-assisted drafting and retention: Clarvia Care uses major third-party artificial intelligence and large language model tools alongside human review to assist our team with research and document drafting; every substantive outgoing reply is reviewed by our team before sending. Depending on the AI tool used, processing may take place outside the EEA (including in the United States, using applicable transfer safeguards such as the EU-US Data Privacy Framework or Standard Contractual Clauses where available) and provider-standard terms may apply; we ask for your explicit approval before you submit an evaluation or subscribe. Clarvia Care replies strictly to the sender only (never Reply All) and stores case correspondence in Clarvia Care’s dedicated mailbox, with lean non-sensitive operational alerts routed to Clarvia’s general team inbox. Case emails from ended subscriptions and evaluations that do not convert are scheduled for deletion during the following calendar quarter, or sooner upon request.",
          "Lawful basis for the Ask us form: your consent under Article 6(1)(a) of the GDPR. If you choose to include health information in your question, we process that special-category data under Article 9(2)(a) (explicit consent). You can withdraw consent at any time by contacting us using the contact form. Withdrawal does not affect the lawfulness of processing carried out before you withdrew consent. We will then stop using that information to send further automated guidance, and you may also request deletion as described in section 6.",
          "Lawful basis for other correspondence (including when you email Clarvia or submit our contact or feedback form): Clarvia’s legitimate interests under Article 6(1)(f) of the GDPR, specifically providing the free information, institutional reply, or site improvement requested accurately and efficiently, or steps prior to entering into a contract under Article 6(1)(b) where you ask to be contacted about optional paid administrative support or Clarvia’s paid peer-nonprofit services.",
          "Retention: We keep correspondence for as long as reasonably necessary to provide the guidance or support you requested and to maintain continuity, including where a matter remains unresolved or may require follow-up over an extended period. We periodically review requests to determine whether the correspondence is still needed. Once a matter is concluded and related follow-up is no longer reasonably expected, we delete or anonymise the correspondence unless continued retention is required by law or necessary to establish, exercise, or defend legal claims.",
          "Access: Human access is limited to authorised Clarvia staff and volunteers handling your request. Our contracted service providers may process the data only as needed to provide their services to Clarvia and in accordance with our instructions.",
        ],
      },
      {
        heading: "6. Your rights and choices",
        body: [
          "You can control cookies through your browser settings or change your preferences at any time using the “Cookie settings” link in the footer. Withdrawing consent does not affect the lawfulness of processing carried out before the withdrawal.",
          "Under the GDPR, you have the right to:",
          "• access your personal data (Article 15);",
          "• rectify inaccurate or incomplete personal data (Article 16);",
          "• request erasure of your personal data (Article 17);",
          "• request restriction of processing (Article 18);",
          "• receive personal data you provided on the basis of consent or contract in a portable format (Article 20); and",
          "• object to processing based on Clarvia’s legitimate interests (Article 21).",
          "These rights may be subject to conditions and exceptions under applicable law.",
          "If you believe your data is handled incorrectly, you have the right to lodge a complaint with Luxembourg’s data protection authority, the Commission nationale pour la protection des données (CNPD).",
        ],
      },
      {
        heading: "7. International data transfers",
        body: [
          "Some of Clarvia’s service providers, including Google and providers used to assist with contact and support requests, may process personal data outside the European Economic Area.",
          "Where a provider in the United States is certified under the EU-US Data Privacy Framework, Clarvia may rely on that framework as the recognized transfer mechanism. Where the framework does not apply, Clarvia uses another valid transfer mechanism where required, such as the European Commission’s Standard Contractual Clauses, together with any additional safeguards required by law.",
          "Accepting optional cookies controls whether Clarvia permits optional Google Analytics and Google Ads storage on your device. It is separate from the legal safeguards Clarvia uses for any international transfer of personal data.",
        ],
      },
      {
        heading: "8. Controller and contact details",
        body: [
          "Clarvia ASBL, registered with the Luxembourg RCS under number F15680, with registered office at 46, Rue de la Lavande, L-1923 Luxembourg, is the data controller for Clarvia.org.",
          "For privacy questions or to exercise your data-protection rights, please contact us using the contact form on our Contact page.",
        ],
      },
      {
        heading: "9. Changes",
        body: [
          "We may update this policy when Clarvia.org, our donation setup, our measurement tools, or the way we handle contact and support requests changes.",
        ],
      },
    ],
  },

  fr: {
    title: "Politique de confidentialité et de cookies",
    lastUpdated: "Dernière mise à jour : 28 décembre 2026",
    sections: [
      {
        heading: "1. Ce que Clarvia.org collecte",
        body: [
          "Clarvia ASBL exploite Clarvia.org. Nous respectons votre vie privée, ne vendons aucune donnée personnelle et n’affichons pas de publicité personnalisée.",
          "Clarvia.org collecte des informations techniques limitées nécessaires au bon fonctionnement et à la sécurité du site.",
          "Clarvia.org utilise également Cloudflare Web Analytics sans cookies afin de mesurer les visites agrégées et les performances techniques du site sans déposer de cookies ni suivre les personnes d’un site à l’autre (article 6(1)(f) du RGPD — intérêt légitime à exploiter et améliorer le service).",
          "Lorsque la section 2 le permet, Clarvia.org utilise Google Analytics (G-K67M5B4932) et la mesure de conversions Google Ads afin de comprendre le trafic du site, d’améliorer nos guides et listes de démarches et de mesurer si nos campagnes aident les familles à accéder à nos ressources gratuites.",
          "Nous n’utilisons pas la personnalisation publicitaire ni le remarketing (ad_personalization et personalization_storage restent refusés à l’échelle mondiale).",
          "Si vous nous contactez pour obtenir des conseils administratifs ou un soutien gratuits suite à un décès, nous traitons également les données personnelles que vous choisissez de partager, comme décrit à la section 5.",
        ],
      },
      {
        heading: "2. Cookies, paramètres régionaux par défaut et consentement",
        body: [
          "Pour les visiteurs situés dans l’Espace économique européen (EEE), au Royaume-Uni et en Suisse (32 régions), les cookies optionnels de Google Analytics et Google Ads sont désactivés par défaut (Google Consent Mode v2 définit analytics_storage, ad_storage et ad_user_data sur refusé). Aucun cookie optionnel d’analyse ou de publicité n’est écrit sur votre appareil sauf si vous cliquez sur « Tout accepter ».",
          "En dehors de l’EEE, du Royaume-Uni et de la Suisse, la mesure analytique et de conversions sans personnalisation publicitaire est activée par défaut sauf si vous cliquez sur « Refuser / Essentiel uniquement ». La personnalisation publicitaire et le remarketing restent désactivés partout.",
          "Si vous cliquez sur « Refuser / Essentiel uniquement », les cookies optionnels restent bloqués. Google peut recevoir des signaux de mesure limités sans cookies lorsque Google Consent Mode le permet, mais le stockage analytique et publicitaire reste refusé.",
          "Vous pouvez modifier ou retirer votre choix à tout moment en cliquant sur « Paramètres des cookies » dans le pied de page du site.",
        ],
      },
      {
        heading: "3. Cookies et stockage navigateur utilisés par Clarvia.org",
        body: [
          "Les cookies et entrées de stockage effectivement utilisés dépendent de votre région, de votre choix de consentement et des fonctionnalités utilisées. Les entrées localStorage et sessionStorage indiquées comme strictement nécessaires restent sur votre appareil pour mémoriser vos préférences, protéger les formulaires contre les abus automatisés ou éviter les signaux techniques en double.",
        ],
        table: {
          headers: ["Nom", "Fournisseur / Type", "Finalité", "Durée / Conservation"],
          rows: [
            [
              "clarvia-consent",
              "Clarvia.org (localStorage, strictement nécessaire)",
              "Enregistre votre choix de consentement aux cookies, sa version et sa date afin de le respecter lors de vos visites ultérieures.",
              "Jusqu’à suppression dans le navigateur",
            ],
            [
              "clarvia-ask-locale",
              "Clarvia.org (localStorage, strictement nécessaire)",
              "Mémorise la langue choisie sur Demandez à Clarvia (/ask).",
              "Jusqu’à suppression dans le navigateur",
            ],
            [
              "clarvia-ask-submitted / clarvia-ask-ref / clarvia-ask-market",
              "Clarvia.org (sessionStorage, strictement nécessaire)",
              "Confirme l’envoi d’une question sur l’écran de confirmation et conserve le contexte général de partenaire ou de guide pour l’onglet actif.",
              "Fin de session de l’onglet",
            ],
            [
              "clarvia-donation-tracked-*",
              "Clarvia.org (localStorage, strictement nécessaire)",
              "Évite l’envoi en double d’un événement de confirmation si une page de retour Stripe est rechargée.",
              "Jusqu’à suppression dans le navigateur",
            ],
            [
              "clarvia-care-tracked-*",
              "Clarvia.org (localStorage, strictement nécessaire)",
              "Évite l’envoi en double d’un événement de confirmation si une page de confirmation d’abonnement Clarvia Care est rechargée.",
              "Jusqu’à suppression dans le navigateur",
            ],
            [
              "clarvia-patron-pending-name",
              "Clarvia.org (sessionStorage, strictement nécessaire)",
              "Conserve temporairement le nom du mécène ou de l’entreprise le temps de la redirection Stripe afin de pré-remplir le certificat d’admission au retour.",
              "Supprimé à la confirmation ou en fin de session",
            ],
            [
              "Jetons Cloudflare WAF / Turnstile (ex. __cf_bm)",
              "Cloudflare (sécurité strictement nécessaire)",
              "Protège Clarvia.org et les formulaires contre les robots et abus automatisés.",
              "Session / jusqu’à 30 minutes",
            ],
            [
              "_ga",
              "Google Analytics (cookie optionnel)",
              "Distingue les utilisateurs à des fins d’analyse du site lorsque le stockage de mesure est autorisé.",
              "Jusqu’à 2 ans",
            ],
            [
              "_ga_K67M5B4932",
              "Google Analytics (cookie optionnel)",
              "Conserve l’état de session pour l’analyse lorsque le stockage de mesure est autorisé.",
              "Jusqu’à 2 ans",
            ],
            [
              "_gcl_au",
              "Google Ads / Google Tag (cookie optionnel)",
              "Aide à mesurer les conversions publicitaires et de dons lorsque le stockage de mesure est autorisé.",
              "Jusqu’à 3 mois",
            ],
            [
              "_gcl_aw",
              "Google Ads (cookie optionnel)",
              "Stocke les informations de clic publicitaire Google pour l’attribution des conversions lorsque le stockage est autorisé.",
              "Jusqu’à 90 jours",
            ],
          ],
        },
      },
      {
        heading: "4. Dons, mécènes fondateurs (membres adhérents) et services de paiement externes",
        body: [
          "Clarvia.org peut contenir des liens vers des services de paiement et de don externes ou vous y rediriger, notamment Stripe, GitHub Sponsors ou Open Collective.",
          "Ces services sont distincts de Clarvia.org et fonctionnent selon leurs propres politiques de confidentialité et de cookies. Clarvia ASBL n’est pas responsable des cookies ou du suivi utilisés sur des sites externes.",
          "Si vous rejoignez Clarvia ASBL comme mécène fondateur (statutairement inscrit en tant que membre adhérent sans droit de vote, à titre individuel ou pour une organisation), nous inscrivons votre nom ou la dénomination de l’organisation et du contact désigné, votre adresse e-mail, la date d’admission, la périodicité de cotisation et votre statut dans notre registre interne des membres adhérents conformément à nos statuts et au droit luxembourgeois des associations (articles 6(1)(b) et 6(1)(c) du RGPD). Lors du paiement Stripe, vous pouvez facultativement indiquer une adresse de facturation, une raison sociale et un numéro de TVA pour votre facture comptable.",
          "La mention publique sur Clarvia.org et un message de bienvenue facultatif sur LinkedIn par le président de Clarvia (nom ou dénomination, photo ou logo, titre court et lien LinkedIn personnel ou d’entreprise) sont strictement facultatifs et reposent sur votre consentement explicite (article 6(1)(a) du RGPD). Vous pouvez retirer ce consentement et demander le retrait de votre mention publique à tout moment via notre formulaire de contact sans affecter votre adhésion.",
          "Veuillez ne pas inclure d’informations sensibles concernant votre famille, votre santé ou un deuil dans les références de paiement ou les messages de don.",
        ],
      },
      {
        heading: "5. Lex, demandes de contact et d’assistance",
        body: [
          "Le formulaire Demandez à Clarvia déclenche le même service automatisé d’orientation par e-mail que lorsque vous écrivez à Clarvia. Les réponses peuvent être envoyées automatiquement et sont signées Lex chez Clarvia. Vous pouvez également nous contacter par e-mail ou via notre formulaire de contact ou de retour d’expérience. Nous traitons les informations nécessaires pour vous répondre : adresse e-mail, langue préférée, contenu du message, historique des échanges et adresses des personnes que vous incluez dans la conversation.",
          "Veuillez ne pas inclure de numéros d’identification, de coordonnées bancaires ou de noms de personnes vivantes sauf si cela est nécessaire pour vous répondre. Bien que le RGPD ne s’applique généralement pas aux personnes décédées, les informations relatives à un décès peuvent néanmoins identifier ou concerner des personnes vivantes : partagez uniquement ce qui est nécessaire.",
          "Lex est le nom utilisé pour signer les e-mails automatisés d’information de Clarvia consacrés à la fin de vie et au deuil. Nous utilisons des outils d’intelligence artificielle, notamment de grands modèles linguistiques, pour traduire les messages, rechercher des informations pertinentes et préparer des réponses conversationnelles comprenant des sources et des prochaines étapes suggérées.",
          "Les réponses de Lex peuvent être envoyées automatiquement sans examen préalable par un membre de Clarvia. Des collaborateurs et bénévoles autorisés de Clarvia peuvent examiner les conversations ultérieurement à des fins de sécurité, de qualité ou d’assistance.",
          "Pour Demandez à Clarvia (Lex), nos prestataires d’intelligence artificielle et d’infrastructure traitent les informations pour le compte de Clarvia et selon ses instructions, dans le cadre d’accords de traitement des données appropriés. Conformément à ces accords, ils ne sont pas autorisés à utiliser le contenu des messages pour entraîner leurs modèles généraux.",
          "Clarvia Care (accompagnement administratif payant facultatif) : Si vous demandez une évaluation gratuite, souscrivez à Clarvia Care ou utilisez le formulaire de rétractation, nous traitons votre adresse e-mail, le contexte administratif, la correspondance et les données de facturation afin d’évaluer votre demande, de fournir le service ou de traiter l’annulation et les remboursements (article 6(1)(b) du RGPD : mesures précontractuelles et exécution d’un contrat ; article 6(1)(c) du RGPD : conservation comptable légale de 10 ans des factures Stripe au Luxembourg). Veuillez ne pas envoyer de dossiers médicaux, diagnostics cliniques, mots de passe, codes PIN ou numéros de carte bancaire.",
          "Clarvia Care (rédaction assistée par IA et conservation) : Clarvia Care recourt à des outils tiers d’intelligence artificielle et de grands modèles linguistiques combinés à une relecture humaine pour aider l’équipe à effectuer des recherches et préparer des projets de documents ; chaque réponse substantielle est vérifiée par un membre de l’équipe avant envoi. Selon l’outil utilisé, le traitement peut avoir lieu hors de l’EEE (notamment aux États-Unis, avec les garanties de transfert applicables) et les conditions standards du fournisseur peuvent s’appliquer ; nous demandons votre approbation explicite avant toute demande d’évaluation ou souscription. Clarvia Care répond uniquement à l’expéditeur (jamais en « Répondre à tous ») et conserve la correspondance dans une boîte dédiée, avec des alertes opérationnelles non sensibles transmises à la boîte générale de l’équipe. Les e-mails des abonnements terminés et des évaluations qui ne donnent pas lieu à un abonnement sont supprimés au cours du trimestre civil suivant, ou plus tôt sur demande.",
          "Base légale pour le formulaire Demandez à Clarvia : votre consentement au titre de l’article 6(1)(a) du RGPD. Si vous choisissez d’inclure des informations relatives à la santé dans votre question, nous traitons ces données particulières sur la base de votre consentement explicite au titre de l’article 9(2)(a) du RGPD. Vous pouvez retirer votre consentement à tout moment via notre formulaire de contact. Ce retrait n’affecte pas la licéité du traitement effectué auparavant ; nous cesserons alors d’utiliser ces informations pour envoyer de nouvelles réponses automatisées et vous pouvez également demander leur suppression (section 6).",
          "Base légale pour les autres échanges (y compris les e-mails directs ou les formulaires de contact et de retour d’expérience) : les intérêts légitimes de Clarvia en vertu de l’article 6(1)(f) du RGPD, à savoir fournir les informations gratuites, la réponse institutionnelle ou l’amélioration demandée de manière exacte et efficace, ou l’exécution de mesures précontractuelles au titre de l’article 6(1)(b) du RGPD lorsque vous demandez à être recontacté au sujet d’un accompagnement administratif payant facultatif ou des services payants de Clarvia destinés aux associations.",
          "Conservation : Nous conservons la correspondance aussi longtemps que raisonnablement nécessaire pour fournir les conseils ou l’assistance demandés et assurer la continuité, y compris lorsqu’une affaire reste non résolue ou peut nécessiter un suivi sur une période prolongée. Nous révisons périodiquement les demandes et supprimons ou anonymisons la correspondance une fois le dossier clos et tout suivi raisonnablement achevé, sauf obligation légale ou défense de droits en justice.",
          "Accès : L’accès humain est limité aux membres et bénévoles autorisés de Clarvia traitant votre demande. Nos prestataires sous contrat ne peuvent traiter les données que dans la mesure nécessaire à leurs services et conformément à nos instructions.",
        ],
      },
      {
        heading: "6. Vos droits et choix",
        body: [
          "Vous pouvez contrôler les cookies via les paramètres de votre navigateur ou modifier vos préférences à tout moment en utilisant le lien « Paramètres des cookies » dans le pied de page. Le retrait du consentement n’affecte pas la licéité du traitement effectué avant ce retrait.",
          "En vertu du RGPD, vous avez le droit de :",
          "• accéder à vos données personnelles (article 15) ;",
          "• rectifier des données personnelles inexactes ou incomplètes (article 16) ;",
          "• demander l’effacement de vos données personnelles (article 17) ;",
          "• demander la limitation du traitement (article 18) ;",
          "• recevoir dans un format portable les données fournies sur la base de votre consentement ou d’un contrat (article 20) ; et",
          "• vous opposer au traitement fondé sur les intérêts légitimes de Clarvia (article 21).",
          "Ces droits peuvent être soumis à des conditions et exceptions prévues par la loi applicable.",
          "Si vous estimez que vos données sont traitées de manière incorrecte, vous avez le droit d’introduire une réclamation auprès de l’autorité luxembourgeoise de protection des données, la CNPD — Commission nationale pour la protection des données.",
        ],
      },
      {
        heading: "7. Transferts internationaux de données",
        body: [
          "Certains prestataires de services de Clarvia, y compris Google et les prestataires utilisés pour répondre aux demandes de contact et d’assistance, peuvent traiter des données personnelles en dehors de l’Espace économique européen.",
          "Lorsqu’un prestataire aux États-Unis est certifié au titre du cadre de protection des données UE–États-Unis (EU–US Data Privacy Framework), Clarvia peut s’appuyer sur ce cadre comme mécanisme de transfert reconnu. Lorsque ce cadre ne s’applique pas, Clarvia utilise un autre mécanisme de transfert valide si nécessaire, tel que les clauses contractuelles types de la Commission européenne, ainsi que toute garantie supplémentaire requise par la loi.",
          "L’acceptation des cookies optionnels contrôle si Clarvia autorise le stockage optionnel de Google Analytics et Google Ads sur votre appareil. Cela est distinct des garanties juridiques que Clarvia utilise pour tout transfert international de données personnelles.",
        ],
      },
      {
        heading: "8. Responsable du traitement et coordonnées",
        body: [
          "Clarvia ASBL, inscrite au RCS Luxembourg sous le numéro F15680, dont le siège social est établi au 46, Rue de la Lavande, L-1923 Luxembourg, est le responsable du traitement de vos données pour Clarvia.org.",
          "Pour toute question relative à la confidentialité ou pour exercer vos droits en matière de protection des données, veuillez nous contacter au moyen du formulaire de contact disponible sur notre page Contact.",
        ],
      },
      {
        heading: "9. Modifications",
        body: [
          "Nous pouvons mettre à jour cette politique lorsque Clarvia.org, notre système de dons, nos outils de mesure ou la façon dont nous traitons les demandes de contact et d’assistance changent.",
        ],
      },
    ],
  },

  de: {
    title: "Datenschutz- und Cookie-Richtlinie",
    lastUpdated: "Zuletzt aktualisiert: 28. Dezember 2026",
    sections: [
      {
        heading: "1. Was Clarvia.org erhebt",
        body: [
          "Clarvia ASBL betreibt Clarvia.org. Wir respektieren Ihre Privatsphäre, verkaufen keine personenbezogenen Daten und schalten keine personalisierte Werbung.",
          "Clarvia.org erhebt begrenzte technische Informationen, die erforderlich sind, um die Website sicher und funktionsfähig zu halten.",
          "Clarvia.org nutzt zudem cookieloses Cloudflare Web Analytics, um aggregierte Seitenaufrufe und die technische Leistung der Website ohne Cookies und ohne websiteübergreifendes Tracking zu messen (Artikel 6 Absatz 1 Buchstabe f DSGVO — berechtigtes Interesse am Betrieb und an der Verbesserung des Dienstes).",
          "Soweit nach Abschnitt 2 zulässig, verwendet Clarvia.org Google Analytics (G-K67M5B4932) und Google Ads-Conversion-Messung, um die Website-Nutzung zu verstehen, unsere Checklisten zu verbessern und zu messen, ob Hinweise Familien zu unseren kostenlosen Angeboten führen.",
          "Wir verwenden keine personalisierte Werbung und kein Remarketing (ad_personalization und personalization_storage bleiben weltweit verweigert).",
          "Wenn Sie uns für eine kostenlose administrative Beratung oder Unterstützung im Trauerfall kontaktieren, verarbeiten wir auch die personenbezogenen Daten, die Sie uns mitteilen, wie in Abschnitt 5 beschrieben.",
        ],
      },
      {
        heading: "2. Cookies, regionale Voreinstellungen und Einwilligung",
        body: [
          "Für Besucher im Europäischen Wirtschaftsraum (EWR), im Vereinigten Königreich und in der Schweiz (32 Regionen) sind optionale Cookies von Google Analytics und Google Ads standardmäßig deaktiviert (Google Consent Mode v2 setzt analytics_storage, ad_storage und ad_user_data standardmäßig auf abgelehnt). Es werden keine optionalen Analyse- oder Werbe-Cookies gespeichert, sofern Sie nicht auf „Alle akzeptieren“ klicken.",
          "Außerhalb des EWR, des Vereinigten Königreichs und der Schweiz ist die nicht personalisierte Analyse- und Conversion-Messung standardmäßig aktiv, sofern Sie nicht auf „Ablehnen / Nur erforderlich“ klicken. Personalisierte Werbung und Remarketing bleiben weltweit deaktiviert.",
          "Wenn Sie auf „Ablehnen / Nur erforderlich“ klicken, bleiben optionale Cookies blockiert. Google kann, sofern von Google Consent Mode unterstützt, begrenzte cookielose Messsignale erhalten; Analyse- und Werbespeicherung bleiben jedoch verweigert.",
          "Sie können Ihre Auswahl jederzeit ändern oder widerrufen, indem Sie im Footer der Website auf „Cookie-Einstellungen“ klicken.",
        ],
      },
      {
        heading: "3. Cookies und Browser-Speicher auf Clarvia.org",
        body: [
          "Welche Cookies und Speichereinträge gesetzt werden, hängt von Ihrer Region, Ihrer Einwilligungsentscheidung und den genutzten Funktionen ab. Als unbedingt erforderlich ausgewiesene localStorage- und sessionStorage-Einträge verbleiben auf Ihrem Gerät, um Einstellungen zu speichern, Formulare vor Missbrauch zu schützen oder doppelte technische Meldungen zu verhindern.",
        ],
        table: {
          headers: ["Name", "Anbieter / Art", "Zweck", "Ablauf / Speicherdauer"],
          rows: [
            [
              "clarvia-consent",
              "Clarvia.org (localStorage, unbedingt erforderlich)",
              "Speichert Ihre Cookie-Auswahl, Version und Zeitstempel für künftige Besuche.",
              "Bis zur Löschung im Browser",
            ],
            [
              "clarvia-ask-locale",
              "Clarvia.org (localStorage, unbedingt erforderlich)",
              "Merkt sich die gewählte Sprache auf Clarvia fragen (/ask).",
              "Bis zur Löschung im Browser",
            ],
            [
              "clarvia-ask-submitted / clarvia-ask-ref / clarvia-ask-market",
              "Clarvia.org (sessionStorage, unbedingt erforderlich)",
              "Bestätigt den Versand einer Frage auf der Bestätigungsseite und hält grobe Partner- oder Leitfaden-Hinweise für den aktiven Tab fest.",
              "Bis zum Schließen des Browser-Tabs",
            ],
            [
              "clarvia-donation-tracked-*",
              "Clarvia.org (localStorage, unbedingt erforderlich)",
              "Verhindert doppelte Bestätigungsereignisse beim Neuladen einer Stripe-Rückleitungsseite.",
              "Bis zur Löschung im Browser",
            ],
            [
              "clarvia-care-tracked-*",
              "Clarvia.org (localStorage, unbedingt erforderlich)",
              "Verhindert doppelte Bestätigungsereignisse beim Neuladen einer Clarvia-Care-Bestätigungsseite.",
              "Bis zur Löschung im Browser",
            ],
            [
              "clarvia-patron-pending-name",
              "Clarvia.org (sessionStorage, unbedingt erforderlich)",
              "Hält den Namen oder Firmennamen vorübergehend über die Stripe-Weiterleitung fest, damit die Aufnahmebestätigung bei Rückkehr vorausgefüllt erscheint.",
              "Gelöscht nach Bestätigung oder Sitzungsende",
            ],
            [
              "Cloudflare WAF / Turnstile-Tokens (z. B. __cf_bm)",
              "Cloudflare (unbedingt erforderliche Sicherheit)",
              "Schützt Clarvia.org und Formulare vor Bots und automatisiertem Missbrauch.",
              "Sitzung / bis zu 30 Minuten",
            ],
            [
              "_ga",
              "Google Analytics (optionales Cookie)",
              "Unterscheidet Nutzer für Website-Analysen, sofern Messspeicherung zulässig ist.",
              "Bis zu 2 Jahre",
            ],
            [
              "_ga_K67M5B4932",
              "Google Analytics (optionales Cookie)",
              "Speichert den Sitzungsstatus für Analysen, sofern Messspeicherung zulässig ist.",
              "Bis zu 2 Jahre",
            ],
            [
              "_gcl_au",
              "Google Ads / Google Tag (optionales Cookie)",
              "Hilft bei der Messung von Werbung und Spenden-Conversions, sofern Messspeicherung zulässig ist.",
              "Bis zu 3 Monate",
            ],
            [
              "_gcl_aw",
              "Google Ads (optionales Cookie)",
              "Speichert Informationen zu Google-Anzeigenklicks für die Conversion-Zuordnung, sofern Messspeicherung zulässig ist.",
              "Bis zu 90 Tage",
            ],
          ],
        },
      },
      {
        heading: "4. Spenden, Gründungsförderer (assoziierte Mitgliedschaft) und externe Zahlungsdienste",
        body: [
          "Clarvia.org kann auf externe Zahlungs- und Spendendienste wie Stripe, GitHub Sponsors oder Open Collective verlinken oder Sie dorthin weiterleiten.",
          "Diese Dienste sind von Clarvia.org getrennt und unterliegen ihren eigenen Datenschutz- und Cookie-Richtlinien. Clarvia ASBL ist nicht verantwortlich für Cookies oder Tracking auf externen Websites.",
          "Wenn Sie Clarvia ASBL als Gründungsförderer beitreten (satzungsgemäß erfasst als stimmrechtsloses assoziiertes Mitglied, als Einzelperson oder für ein Unternehmen bzw. eine Organisation), erfassen wir Ihren Namen bzw. den Unternehmensnamen und die Kontaktperson, Ihre E-Mail-Adresse, das Aufnahmedatum, das Abrechnungsintervall und Ihren Mitgliedsstatus im internen Register der assoziierten Mitglieder gemäß unserer Satzung und dem luxemburgischen Vereinsrecht (Artikel 6 Absatz 1 Buchstaben b und c DSGVO). Im Stripe-Checkout können Sie optional eine Rechnungsadresse, einen Firmennamen und eine Umsatzsteuer-ID für Ihre Buchhaltungsrechnung angeben.",
          "Die öffentliche Nennung auf Clarvia.org sowie eine optionale öffentliche Begrüßung auf LinkedIn durch den Präsidenten von Clarvia (Name bzw. Unternehmensname, Porträt oder Unternehmenslogo, Kurzbezeichnung und persönlicher oder Unternehmens-LinkedIn-Link) sind freiwillig und erfolgen ausschließlich auf Grundlage Ihrer ausdrücklichen Einwilligung (Artikel 6 Absatz 1 Buchstabe a DSGVO). Sie können diese Einwilligung jederzeit über unser Kontaktformular widerrufen, ohne dass Ihre Mitgliedschaft davon berührt wird.",
          "Bitte geben Sie keine sensiblen Informationen zu Familie, Gesundheit oder Trauerfällen in Zahlungsreferenzen oder Spendennachrichten an.",
        ],
      },
      {
        heading: "5. Lex, Kontakt- und Unterstützungsanfragen",
        body: [
          "Das Formular „Clarvia fragen“ startet denselben automatisierten E-Mail-Informationsdienst wie eine direkte E-Mail an Clarvia. Antworten können automatisch versendet werden und sind mit Lex bei Clarvia signiert. Sie können uns auch per E-Mail oder über das Kontakt- bzw. Erfahrungsformular schreiben. Wir verarbeiten die zur Beantwortung erforderlichen Angaben einschließlich Ihrer E-Mail-Adresse, bevorzugten Sprache, Nachrichteninhalte, des E-Mail-Verlaufs und der Adressen weiterer von Ihnen einbezogener Personen.",
          "Bitte geben Sie keine Identifikationsnummern, Bankdaten oder Namen lebender Personen an, sofern diese für eine Antwort nicht erforderlich sind. Obwohl die DSGVO grundsätzlich nicht für verstorbene Personen gilt, können Informationen über einen Todesfall lebende Personen identifizieren oder betreffen. Teilen Sie daher bitte nur das Notwendige mit.",
          "Lex ist die Bezeichnung für Clarvias automatisierte Informations-E-Mails rund um das Lebensende und die Zeit nach einem Todesfall. Wir verwenden Werkzeuge der künstlichen Intelligenz, einschließlich großer Sprachmodelle, um Nachrichten zu übersetzen, relevante Informationen zu recherchieren und verständliche Antworten mit Quellen und möglichen nächsten Schritten zu erstellen.",
          "Antworten von Lex können automatisch und ohne vorherige Prüfung durch ein Mitglied von Clarvia versendet werden. Autorisierte Mitarbeitende und Ehrenamtliche von Clarvia können Unterhaltungen anschließend zu Sicherheits-, Qualitäts- oder Unterstützungszwecken überprüfen.",
          "Für Clarvia fragen (Lex) verarbeiten unsere KI- und Infrastruktur-Anbieter Informationen im Auftrag und nach Weisung von Clarvia auf Basis geeigneter Auftragsverarbeitungsverträge. Gemäß unseren Vereinbarungen ist es ihnen nicht gestattet, Nachrichteninhalte zum Training ihrer allgemeinen Modelle zu verwenden.",
          "Clarvia Care (optionale kostenpflichtige administrative Unterstützung): Wenn Sie eine kostenlose Ersteinschätzung anfordern, Clarvia Care abonnieren oder das Widerrufsformular nutzen, verarbeiten wir Ihre E-Mail-Adresse, den administrativen Kontext, die Korrespondenz und Abrechnungsdaten zur Bearbeitung Ihrer Anfrage, zur Vertragserfüllung oder zur Abwicklung von Kündigungen und Erstattungen (Artikel 6 Absatz 1 Buchstabe b DSGVO: vorvertragliche Maßnahmen und Vertragserfüllung; Artikel 6 Absatz 1 Buchstabe c DSGVO: gesetzliche 10-jährige Aufbewahrung von Stripe-Rechnungsdaten nach luxemburgischem Recht). Bitte senden Sie keine Krankenakten, medizinischen Diagnosen, Passwörter, PINs oder Zahlungskartendaten.",
          "Clarvia Care (KI-gestützte Entwürfe und Speicherdauer): Clarvia Care nutzt gängige Drittanbieter-Werkzeuge der künstlichen Intelligenz und großer Sprachmodelle in Kombination mit menschlicher Prüfung für Recherche und Dokumentenentwürfe; jede inhaltliche Antwort wird vor dem Versand von unserem Team geprüft. Je nach eingesetztem Werkzeug kann eine Verarbeitung außerhalb des EWR (einschließlich der USA, unter Nutzung anwendbarer Übermittlungsgarantien) erfolgen und es können die Standardbedingungen des jeweiligen Anbieters gelten; wir holen hierfür vorab Ihre ausdrückliche Zustimmung ein. Clarvia Care antwortet ausschließlich an den Absender (nie „Allen antworten“) und speichert Fallkorrespondenz in einem eigenen Postfach, während lediglich knappe, nicht sensible Betriebshinweise an das allgemeine Teampostfach gehen. E-Mails beendeter Abonnements sowie von Ersteinschätzungen, die nicht zu einem Abonnement führen, werden im darauffolgenden Kalenderquartal gelöscht, auf Wunsch auch früher.",
          "Rechtsgrundlage für das Formular „Clarvia fragen“: Ihre Einwilligung gemäß Artikel 6 Absatz 1 Buchstabe a DSGVO. Sofern Sie in Ihrer Frage freiwillig Gesundheitsdaten mitteilen, verarbeiten wir diese besonderen Kategorien personenbezogener Daten auf Grundlage Ihrer ausdrücklichen Einwilligung gemäß Artikel 9 Absatz 2 Buchstabe a DSGVO. Sie können Ihre Einwilligung jederzeit über unser Kontaktformular widerrufen; die Rechtmäßigkeit der bis zum Widerruf erfolgten Verarbeitung bleibt unberührt. Wir senden dann keine weiteren automatisierten Antworten mehr und Sie können die Löschung nach Abschnitt 6 verlangen.",
          "Rechtsgrundlage für sonstige Korrespondenz (einschließlich direkter E-Mails sowie Kontakt- und Feedbackformulare): Die berechtigten Interessen von Clarvia gemäß Artikel 6 Absatz 1 Buchstabe f DSGVO, konkret die genaue und effiziente Bereitstellung der angeforderten kostenlosen Informationen, institutionellen Antworten, Rückmeldungen oder Verbesserungen, sowie vorvertragliche Maßnahmen gemäß Artikel 6 Absatz 1 Buchstabe b DSGVO, sofern Sie um Rückmeldung zu einer optionalen kostenpflichtigen administrativen Unterstützung oder zu Clarvias kostenpflichtigen Angeboten für Non-Profits bitten.",
          "Speicherdauer: Wir bewahren die Korrespondenz so lange auf, wie es für die Erbringung der angeforderten Orientierung oder Unterstützung und zur Wahrung der Kontinuität erforderlich ist. Wir überprüfen Anfragen regelmäßig und löschen oder anonymisieren die Korrespondenz nach Abschluss einer Angelegenheit, sofern keine gesetzliche Aufbewahrungspflicht oder Geltendmachung bzw. Verteidigung von Rechtsansprüchen entgegensteht.",
          "Zugriff: Der menschliche Zugriff ist auf autorisierte Mitarbeitende und Ehrenamtliche von Clarvia beschränkt. Vertraglich gebundene Dienstleister dürfen Daten nur im Rahmen ihrer Leistungserbringung und nach unseren Weisungen verarbeiten.",
        ],
      },
      {
        heading: "6. Ihre Rechte und Wahlmöglichkeiten",
        body: [
          "Sie können Cookies über Ihre Browsereinstellungen kontrollieren oder Ihre Präferenzen jederzeit über den Link „Cookie-Einstellungen“ im Footer ändern. Der Widerruf der Einwilligung berührt nicht die Rechtmäßigkeit der bis zum Widerruf erfolgten Verarbeitung.",
          "Nach der DSGVO haben Sie das Recht auf:",
          "• Auskunft über Ihre personenbezogenen Daten (Artikel 15);",
          "• Berichtigung unrichtiger oder unvollständiger Daten (Artikel 16);",
          "• Löschung Ihrer personenbezogenen Daten (Artikel 17);",
          "• Einschränkung der Verarbeitung (Artikel 18);",
          "• Datenübertragbarkeit für Daten, die Sie auf Basis einer Einwilligung oder eines Vertrags bereitgestellt haben (Artikel 20); und",
          "• Widerspruch gegen die Verarbeitung auf Grundlage berechtigter Interessen von Clarvia (Artikel 21).",
          "Diese Rechte können an Bedingungen und Ausnahmen nach geltendem Recht geknüpft sein.",
          "Wenn Sie der Ansicht sind, dass Ihre Daten falsch behandelt werden, haben Sie das Recht, eine Beschwerde bei der luxemburgischen Datenschutzbehörde, der CNPD — Commission nationale pour la protection des données, einzureichen.",
        ],
      },
      {
        heading: "7. Internationale Datenübermittlungen",
        body: [
          "Einige Dienstanbieter von Clarvia, einschließlich Google und Dienstanbietern zur Unterstützung bei Kontakt- und Unterstützungsanfragen, können personenbezogene Daten außerhalb des Europäischen Wirtschaftsraums verarbeiten.",
          "Wenn ein Anbieter in den USA nach dem EU–US Data Privacy Framework zertifiziert ist, kann sich Clarvia auf diesen Rahmen als anerkannten Übermittlungsmechanismus stützen. Wo dieser Rahmen nicht gilt, nutzt Clarvia bei Bedarf einen anderen gültigen Übermittlungsmechanismus, wie die Standardvertragsklauseln der Europäischen Kommission, zusammen mit allen gesetzlich erforderlichen zusätzlichen Schutzmaßnahmen.",
          "Die Akzeptanz optionaler Cookies steuert, ob Clarvia die optionale Speicherung von Google Analytics und Google Ads auf Ihrem Gerät zulässt. Dies ist getrennt von den rechtlichen Schutzmaßnahmen, die Clarvia für internationale Übermittlungen personenbezogener Daten anwendet.",
        ],
      },
      {
        heading: "8. Verantwortlicher und Kontaktdaten",
        body: [
          "Clarvia ASBL, eingetragen im RCS Luxemburg unter der Nummer F15680, mit Sitz in 46, Rue de la Lavande, L-1923 Luxemburg, ist der Verantwortliche für die Verarbeitung Ihrer Daten auf Clarvia.org.",
          "Bei Fragen zum Datenschutz oder zur Ausübung Ihrer Datenschutzrechte kontaktieren Sie uns bitte über das Kontaktformular auf unserer Kontaktseite.",
        ],
      },
      {
        heading: "9. Änderungen",
        body: [
          "Wir können diese Richtlinie aktualisieren, wenn sich Clarvia.org, unser Spendensystem, unsere Messwerkzeuge oder die Art und Weise, wie wir Kontakt- und Unterstützungsanfragen bearbeiten, ändern.",
        ],
      },
    ],
  },
} as const;
