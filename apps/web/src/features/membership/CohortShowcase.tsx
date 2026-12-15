import Image from "next/image";
import { FOUNDING_STORIES, SUPPORTERS, headlineStyle } from "@/app/[lang]/data";
import {
  computeMemberInitials,
  FOUNDING_COHORT_YEARS,
  localizeMemberCopy,
  PUBLISHED_ASSOCIATE_MEMBERS,
  type MemberKind,
} from "@/content/associate-members";
import { type Lang, l } from "@/lib/i18n";
import { getPatronTitle } from "./membership-copy";

export interface CohortShowcaseProps {
  lang: Lang;
  previewName: string;
  previewPublish: boolean;
  previewKind?: MemberKind;
}

function LinkedInBadgeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
      <path d="M19 3A2 2 0 0121 5v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

export default function CohortShowcase({
  lang,
  previewName,
  previewPublish,
  previewKind = "individual",
}: CohortShowcaseProps) {
  const patronTitle = getPatronTitle(lang);
  const trimmedName = previewName.trim();
  const isOrg = previewKind === "organization";
  const displayPreviewName =
    trimmedName ||
    (isOrg
      ? l(lang, "Your Company", "Votre entreprise", "Ihr Unternehmen", "Är Entreprise")
      : l(lang, "Your Name", "Votre nom", "Ihr Name", "Ären Numm"));
  const previewInitials = trimmedName
    ? computeMemberInitials(trimmedName)
    : isOrg
      ? "CO"
      : l(lang, "YN", "VN", "IN", "ÄN");

  return (
    <section
      aria-labelledby="cohort-heading"
      className="mt-14 pt-12 border-t border-calm-blue-200/50 no-print space-y-6"
    >
      <div className="max-w-3xl">
        <span className="badge badge-build mb-3">
          {l(
            lang,
            `Stewardship & Founding Patrons · ${FOUNDING_COHORT_YEARS}`,
            `Gouvernance et mécènes fondateurs · ${FOUNDING_COHORT_YEARS}`,
            `Leitung & Gründungsförderer · ${FOUNDING_COHORT_YEARS}`,
            `Stewardship & Grënnungsmäzen · ${FOUNDING_COHORT_YEARS}`,
          )}
        </span>
        <h2
          id="cohort-heading"
          className="text-2xl sm:text-3xl font-semibold text-calm-blue-800 mb-2 text-balance"
          style={headlineStyle}
        >
          {l(
            lang,
            "Stewarded in public, backed by early supporters",
            "Gouvernance ouverte et premiers soutiens",
            "Offene Leitung & erste Unterstützer",
            "Offen Gouvernance & éischt Ënnerstëtzer",
          )}
        </h2>
        <p className="text-base text-calm-blue-600 leading-relaxed text-pretty">
          {l(
            lang,
            "Clarvia is led by an unpaid founding board and already backed by non-financial institutional endorsements and pro bono engineering.",
            "Clarvia est dirigée par un conseil fondateur bénévole et déjà soutenue par des lettres d'appui et du mécénat technologique.",
            "Clarvia wird von einem ehrenamtlichen Gründungsvorstand geführt und bereits durch institutionelle Unterstützungsschreiben sowie Pro-bono-Engineering getragen.",
            "Clarvia gëtt vun engem benevole Grënnerrot gefouert a gëtt scho vun institutionellen Ënnerstëtzungsbréiwer a Pro-bono-Engineering gedroen.",
          )}
        </p>
      </div>

      {/* Founding Board Stewards (96px portraits) */}
      <div className="glass-panel p-6 border border-white/80">
        <p className="text-xs font-semibold uppercase tracking-wider text-calm-blue-600 mb-4">
          {l(
            lang,
            "Stewarded by Clarvia's Unpaid Founding Board",
            "Porté par le conseil fondateur bénévole de Clarvia",
            "Getragen vom ehrenamtlichen Gründungsvorstand von Clarvia",
            "Gedroe vum benevole Grënnungsverwaltungsrot vu Clarvia",
          )}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {FOUNDING_STORIES.map((founder) => (
            <div key={founder.name} className="flex items-center gap-4">
              <Image
                src={founder.photo}
                alt={founder.name}
                width={96}
                height={96}
                className="w-24 h-24 rounded-full object-cover border-[3px] border-white shadow-md shrink-0"
                style={
                  founder.photo.includes("gunther")
                    ? { objectPosition: "center 20%" }
                    : undefined
                }
              />
              <div className="min-w-0">
                <p className="text-base font-semibold text-calm-blue-800">
                  {founder.name}
                </p>
                <p className="text-sm text-calm-blue-600">
                  {l(
                    lang,
                    founder.title.en,
                    founder.title.fr,
                    founder.title.de,
                    founder.title.lu,
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Early Mission Supporters Strip (honest non-paid labels) */}
      <div className="glass-panel p-6 border border-white/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-calm-blue-600">
            {l(
              lang,
              "Early Mission Supporters",
              "Premiers soutiens de la mission",
              "Frühe Unterstützer der Mission",
              "Éischt Ënnerstëtzer vun der Missioun",
            )}
          </p>
          <span className="text-xs text-calm-blue-600">
            {l(
              lang,
              "Support letters & pro bono infrastructure (distinct from paid Founding Patrons)",
              "Lettres de soutien et infrastructure pro bono (distincts des mécènes cotisants)",
              "Unterstützungsschreiben & Pro-bono-Infrastruktur (getrennt von bezahlten Förderern)",
              "Ënnerstëtzungsbréiwer & Pro-bono-Infrastruktur (getrennt vu bezuelte Mäzenen)",
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SUPPORTERS.map((supporter) => {
            const roleBadge = supporter.quote
              ? l(
                  lang,
                  "Letter of Support",
                  "Lettre de soutien",
                  "Unterstützungsschreiben",
                  "Ënnerstëtzungsbréif",
                )
              : l(
                  lang,
                  "Pro Bono AI Engineering",
                  "Ingénierie IA pro bono",
                  "Pro-bono KI-Engineering",
                  "Pro-bono KI-Engineering",
                );

            return (
              <div
                key={supporter.name}
                className="rounded-2xl bg-white/80 border border-calm-blue-200/80 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <a
                      href={supporter.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-12 w-32 bg-white rounded-lg px-2.5 py-1.5 border border-calm-blue-100 flex items-center justify-center shrink-0"
                    >
                      <Image
                        src={supporter.logo}
                        alt={supporter.name}
                        width={supporter.logoWidth ?? 140}
                        height={supporter.logoHeight ?? 48}
                        className={`max-h-full w-auto object-contain ${supporter.logoClassName ?? ""}`}
                      />
                    </a>
                    <span className="text-[11px] font-semibold text-calm-blue-700 bg-calm-blue-50 border border-calm-blue-200 px-2.5 py-1 rounded-full text-right">
                      {roleBadge}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-calm-blue-800 mb-1">
                    <a
                      href={supporter.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-calm-lilac-600 transition-colors"
                    >
                      {supporter.name}
                    </a>
                  </h3>
                  <p className="text-xs text-calm-blue-600 leading-relaxed text-pretty">
                    {l(
                      lang,
                      supporter.description.en,
                      supporter.description.fr,
                      supporter.description.de,
                      supporter.description.lu,
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Founding Patrons Directory / Live Recognition Card */}
      <div className="glass-panel p-6 border-2 border-calm-lilac-300/80 bg-white/85">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-calm-lilac-600 bg-calm-lilac-100 px-2.5 py-1 rounded-full">
            {l(
              lang,
              `Live Preview · ${patronTitle} (${FOUNDING_COHORT_YEARS})`,
              `Aperçu · ${patronTitle} (${FOUNDING_COHORT_YEARS})`,
              `Vorschau · ${patronTitle} (${FOUNDING_COHORT_YEARS})`,
              `Virschau · ${patronTitle} (${FOUNDING_COHORT_YEARS})`,
            )}
          </span>
          <span className="text-xs text-calm-blue-600">
            {previewPublish
              ? l(
                  lang,
                  "Public listing & President's LinkedIn welcome enabled",
                  "Publication et accueil sur LinkedIn activés",
                  "Öffentliche Nennung & LinkedIn-Begrüßung aktiv",
                  "Ëffentlech Ernimmung & LinkedIn-Begréissung aktiv",
                )
              : l(
                  lang,
                  "Optional: tick public recognition in the form above",
                  "Facultatif : cochez la case dédiée dans le formulaire",
                  "Optional: im Formular oben aktivieren",
                  "Optional: am Formulaire uewen aktivéieren",
                )}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0 border-[3px] border-white shadow-md text-white font-semibold"
              style={{
                background: "linear-gradient(135deg, #2b3a67, #7162ae)",
              }}
              aria-hidden="true"
            >
              <span className="text-xl leading-none">{previewInitials}</span>
              <span className="text-[9px] uppercase tracking-wider opacity-85 mt-1">
                {isOrg
                  ? l(lang, "Logo", "Logo", "Logo", "Logo")
                  : l(lang, "Portrait", "Photo", "Porträt", "Foto")}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold text-calm-blue-800 truncate">
                {displayPreviewName}
              </p>
              <p className="text-sm text-calm-blue-600">
                {`${patronTitle} · Clarvia (${FOUNDING_COHORT_YEARS})`}
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-semibold text-calm-blue-700 bg-calm-blue-50 border border-calm-blue-200 px-3 py-1.5 rounded-full shrink-0">
            <LinkedInBadgeIcon />
            <span>LinkedIn</span>
          </span>
        </div>

        {PUBLISHED_ASSOCIATE_MEMBERS.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6 pt-6 border-t border-calm-blue-200/60">
            {PUBLISHED_ASSOCIATE_MEMBERS.map((member) => (
              <div
                key={member.slug}
                className="glass-panel p-6 flex flex-col items-center text-center justify-between border border-white/80"
              >
                <div className="flex flex-col items-center">
                  {member.photo ? (
                    <Image
                      src={member.photo}
                      alt={member.name}
                      width={96}
                      height={96}
                      className="w-24 h-24 rounded-full object-cover border-[3px] border-white shadow-md mb-3.5"
                    />
                  ) : (
                    <div
                      className="w-24 h-24 rounded-full flex items-center justify-center border-[3px] border-white shadow-md bg-calm-blue-800 text-white text-xl font-semibold mb-3.5"
                      aria-hidden="true"
                    >
                      {computeMemberInitials(member.name)}
                    </div>
                  )}
                  <p className="text-base font-semibold text-calm-blue-800 leading-snug">
                    {member.name}
                  </p>
                  {member.headline && (
                    <p className="text-xs text-calm-blue-600 mt-1 leading-snug">
                      {localizeMemberCopy(lang, member.headline)}
                    </p>
                  )}
                  <p className="text-[11px] font-medium text-calm-lilac-600 mt-1.5">
                    {`${patronTitle} · ${member.admittedYear}`}
                  </p>
                </div>
                <div className="w-full mt-4 pt-3 border-t border-calm-blue-100/70 flex items-center justify-center">
                  <a
                    href={member.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-calm-blue-700 hover:text-calm-blue-900 underline underline-offset-2"
                  >
                    <LinkedInBadgeIcon />
                    <span>LinkedIn</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-5 pt-4 border-t border-calm-blue-100 text-xs text-calm-blue-600 leading-relaxed">
            {l(
              lang,
              `Founding Patrons (${FOUNDING_COHORT_YEARS}) are open for individuals and organisations. Opt in above to appear here and receive a personal LinkedIn thank-you from Clarvia's President, or support privately.`,
              `La cohorte des mécènes fondateurs (${FOUNDING_COHORT_YEARS}) est ouverte aux particuliers et organisations. Choisissez la mention publique ci-dessus pour apparaître ici et recevoir un accueil sur LinkedIn, ou soutenez discrètement.`,
              `Die Gründungsförderer (${FOUNDING_COHORT_YEARS}) stehen Einzelpersonen und Unternehmen offen. Aktivieren Sie oben die öffentliche Nennung für Ihre Karte und eine persönliche LinkedIn-Begrüßung, oder fördern Sie vertraulich.`,
              `D'Grënnungsmäzene (${FOUNDING_COHORT_YEARS}) sinn op fir Privatpersounen an Entreprisen. Wielt uewen d'ëffentlech Ernimmung fir Är Kaart an eng perséinlech LinkedIn-Begréissung, oder ënnerstëtzt diskret.`,
            )}
          </p>
        )}
      </div>
    </section>
  );
}
