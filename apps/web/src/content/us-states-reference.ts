import fs from "node:fs";
import path from "node:path";

export type UsStateReference = {
  code: string;
  subdivisionCode: string;
  name: string;
  guideSlug: string | null;
  vitalRecordsAgency: string;
  vitalRecordsUrl: string;
  vitalRecordsNote: string;
  probateCourtName: string;
  smallEstateSummary: string;
  stateDeathTax: string;
  propertyRegime: string;
  advanceDirectiveName: string;
  medicalOrderName: string;
  paidFamilyLeave: string;
};

let statesCache: UsStateReference[] | null = null;
let statesByCodeCache: Map<string, UsStateReference> | null = null;

function readReferenceJsonText(): string {
  const localPath = path.join(
    process.cwd(),
    "src",
    "content",
    "us-states-reference.json",
  );
  if (fs.existsSync(localPath)) {
    return fs.readFileSync(/*turbopackIgnore: true*/ localPath, "utf8");
  }
  const monoPath = path.join(
    process.cwd(),
    "apps",
    "web",
    "src",
    "content",
    "us-states-reference.json",
  );
  if (fs.existsSync(monoPath)) {
    return fs.readFileSync(/*turbopackIgnore: true*/ monoPath, "utf8");
  }
  throw new Error(
    `Missing us-states-reference.json (checked: ${localPath}, ${monoPath})`,
  );
}

export function getUsStateReferences(): UsStateReference[] {
  if (!statesCache) {
    const parsed = JSON.parse(readReferenceJsonText()) as UsStateReference[];
    statesCache = parsed;
    statesByCodeCache = new Map(parsed.map((item) => [item.code, item]));
  }
  return statesCache;
}

export function getUsStateReferenceByCode(
  code: string,
): UsStateReference | undefined {
  getUsStateReferences();
  return statesByCodeCache?.get(code.toUpperCase());
}
