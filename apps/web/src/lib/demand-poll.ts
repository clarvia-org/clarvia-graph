export const DEMAND_POLL_OFFER_VERSION = "admin-help-500-v1" as const;

export const DEMAND_POLL_PILOT_PAGES = [
  { lang: "en", slug: "us-bereavement-checklist" },
] as const;

export function isDemandPollPilotPage(lang: string, slug: string): boolean {
  return DEMAND_POLL_PILOT_PAGES.some(
    (entry) => entry.lang === lang && entry.slug === slug,
  );
}

export const DEMAND_POLL_TASK_IDS = [
  "map_steps",
  "contact_agencies",
  "prefill_forms",
  "filing_destinations",
  "licensed_quotes",
] as const;

export type DemandPollTaskId = (typeof DEMAND_POLL_TASK_IDS)[number];

export const DEMAND_POLL_TASK_OPTIONS: ReadonlyArray<{
  id: DemandPollTaskId;
  label: string;
}> = [
  {
    id: "map_steps",
    label: "Mapping out every required step for my situation",
  },
  {
    id: "contact_agencies",
    label: "Contacting government agencies to clarify requirements",
  },
  {
    id: "prefill_forms",
    label: "Pre-filling required forms for me to review & send",
  },
  {
    id: "filing_destinations",
    label: "Confirming exact offices, addresses & filing instructions",
  },
  {
    id: "licensed_quotes",
    label: "Gathering & comparing quotes from attorneys or psychologists",
  },
];

const TASK_LABEL_MAP: Record<DemandPollTaskId, string> = Object.fromEntries(
  DEMAND_POLL_TASK_OPTIONS.map((opt) => [opt.id, opt.label]),
) as Record<DemandPollTaskId, string>;

export function formatDemandPollContactMessage(
  slug: string,
  selectedTaskIds: readonly DemandPollTaskId[],
): string {
  const uniqueIds = Array.from(new Set(selectedTaskIds));
  const selectedLabels =
    uniqueIds.length > 0
      ? uniqueIds.map((id) => `- ${TASK_LABEL_MAP[id] ?? id}`).join("\n")
      : "- None selected";

  return [
    `Offer version: ${DEMAND_POLL_OFFER_VERSION}`,
    `Guide slug: ${slug}`,
    "Selected support areas:",
    selectedLabels,
  ].join("\n");
}
