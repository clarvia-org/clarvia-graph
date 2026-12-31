/**
 * Graph Loader — loads all YAML records from the graph into typed maps.
 *
 * Early alpha implementation. Loads files from disk and indexes by ID.
 */

import { readFileSync } from "node:fs";
import { globSync } from "glob";
import { parse as parseYaml } from "yaml";

// ── Record types (minimal typed interfaces for alpha) ────────────────

export interface GraphRecord {
  id: string;
  schema_version: string;
  [key: string]: unknown;
}

export interface Consequence extends GraphRecord {
  title: string;
  consequence_type: string;
  jurisdiction: string;
  life_event: string;
  domain: string;
  trigger?: { condition_refs?: string[] };
  task_template_refs?: string[];
  source_assertion_refs?: string[];
  authoring_status: string;
  distribution_status: string;
  confidence?: string;
  record_valid_from: string;
  record_valid_to?: string | null;
}

export interface TaskTemplate extends GraphRecord {
  title: string;
  action_type: string;
  jurisdiction: string;
  life_event: string;
  domain: string;
  authority_refs?: string[];
  deadline_refs?: string[];
  target?: {
    object_type?: string;
    object_ref?: string | null;
    subject_role?: string | null;
    primary_authority_ref?: string | null;
  } | null;
  evidence_requirements?: {
    satisfy_if: string;
    sets: Array<{
      id: string;
      operator: string;
      evidence_type_refs: string[];
    }>;
  };
  rendering?: {
    checklist_group?: string;
    urgency_score?: number | null;
    dependency_rank?: number | null;
    user_visible_caveat?: string | null;
  };
  authoring_status: string;
  distribution_status: string;
}

export interface Condition extends GraphRecord {
  title: string;
  condition_type: string;
  jurisdiction: string;
  life_event: string;
  domain: string;
  expression_language: string;
  expression: object;
  missing_fact_behavior: string;
}

export interface Deadline extends GraphRecord {
  title: string;
  deadline_type: string;
  calculation: {
    kind: string;
    duration?: string | null;
    starts_from_fact?: string | null;
    calendar?: string;
    if_weekend_or_holiday?: string;
  };
}

export interface Authority extends GraphRecord {
  name: string;
  name_en?: string;
  jurisdiction: string;
}

export interface EvidenceType extends GraphRecord {
  canonical_name: string;
  synonyms?: string[];
  jurisdiction: string;
}

export interface IntakeFactType extends GraphRecord {
  path: string;
  label: string;
  value_type: string;
  cardinality: string;
  allowed_values?: string[];
}

export interface SourceRecord extends GraphRecord {
  title: string;
  url?: string;
  publisher?: string;
  jurisdiction: string;
}

export interface SourceAssertion extends GraphRecord {
  claim_type: string;
  claim_text: string;
  source_id: string;
  source_snapshot_id: string;
  record_valid_from: string;
  record_valid_to?: string | null;
  legal_effective_from?: string;
  legal_effective_to?: string | null;
}

// ── The loaded graph ─────────────────────────────────────────────────

export interface LoadedGraph {
  consequences: Map<string, Consequence>;
  taskTemplates: Map<string, TaskTemplate>;
  conditions: Map<string, Condition>;
  deadlines: Map<string, Deadline>;
  authorities: Map<string, Authority>;
  evidenceTypes: Map<string, EvidenceType>;
  intakeFactTypes: Map<string, IntakeFactType>;
  sources: Map<string, SourceRecord>;
  assertions: Map<string, SourceAssertion>;
}

// ── Loader ───────────────────────────────────────────────────────────

function comparePosixPaths(a: string, b: string): number {
  const pa = a.replaceAll("\\", "/");
  const pb = b.replaceAll("\\", "/");
  if (pa < pb) return -1;
  if (pa > pb) return 1;
  return 0;
}

function globSyncSorted(pattern: string, cwd: string): string[] {
  return globSync(pattern, { cwd, absolute: true }).sort(comparePosixPaths);
}

function loadDir<T extends GraphRecord>(
  rootDir: string,
  globPattern: string,
): Map<string, T> {
  const map = new Map<string, T>();
  const files = globSyncSorted(globPattern, rootDir);

  for (const file of files) {
    const base = file.split(/[\\/]/).pop() ?? "";
    if (base === ".gitkeep") continue;

    try {
      const raw = readFileSync(file, "utf-8");
      const doc = parseYaml(raw) as T;
      if (doc && typeof doc === "object" && typeof doc.id === "string") {
        map.set(doc.id, doc);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`Failed to load graph record from "${file}": ${message}`);
      // Ignore files that fail to parse (will be caught by schema validation)
    }
  }

  return map;
}

/** Load and index assertion records from batch files. */
function loadAssertions(rootDir: string): Map<string, SourceAssertion> {
  const assertions = new Map<string, SourceAssertion>();
  const assertionFiles = globSyncSorted("sources/assertions/**/*.{yml,yaml}", rootDir);

  for (const file of assertionFiles) {
    try {
      const raw = readFileSync(file, "utf-8");
      const doc = parseYaml(raw) as { source_id: string; source_snapshot_id: string; assertions?: SourceAssertion[] };
      if (doc?.assertions && Array.isArray(doc.assertions)) {
        indexAssertionBatch(assertions, doc);
      }
    } catch (err) {
      // Ignore files that fail to load (will be caught by schema validation)
      console.warn(
        `Failed to load assertion file: ${file}`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  return assertions;
}

/** Index individual assertions from a parsed batch document. */
function indexAssertionBatch(
  assertions: Map<string, SourceAssertion>,
  doc: { source_id: string; source_snapshot_id: string; assertions?: SourceAssertion[] },
): void {
  for (const ass of doc.assertions!) {
    if (ass && typeof ass === "object" && typeof ass.id === "string") {
      assertions.set(ass.id, {
        ...ass,
        source_id: ass.source_id || doc.source_id,
        source_snapshot_id: ass.source_snapshot_id || doc.source_snapshot_id,
      });
    }
  }
}

export function loadGraph(rootDir: string): LoadedGraph {
  return {
    consequences: loadDir<Consequence>(
      rootDir,
      "graph/consequences/**/*.{yml,yaml}",
    ),
    taskTemplates: loadDir<TaskTemplate>(
      rootDir,
      "graph/task_templates/**/*.{yml,yaml}",
    ),
    conditions: loadDir<Condition>(
      rootDir,
      "graph/conditions/**/*.{yml,yaml}",
    ),
    deadlines: loadDir<Deadline>(rootDir, "graph/deadlines/**/*.{yml,yaml}"),
    authorities: loadDir<Authority>(
      rootDir,
      "graph/authorities/**/*.{yml,yaml}",
    ),
    evidenceTypes: loadDir<EvidenceType>(
      rootDir,
      "graph/evidence_types/**/*.{yml,yaml}",
    ),
    intakeFactTypes: loadDir<IntakeFactType>(
      rootDir,
      "graph/intake_fact_types/**/*.{yml,yaml}",
    ),
    sources: loadDir<SourceRecord>(
      rootDir,
      "sources/!(assertions|snapshots)/**/*.{yml,yaml}",
    ),
    assertions: loadAssertions(rootDir),
  };
}
