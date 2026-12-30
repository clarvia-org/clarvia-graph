// SPDX-FileCopyrightText: 2025-2026 CLARVIA ASBL, Luxembourg
// SPDX-License-Identifier: EUPL-1.2

import console from "node:console";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const SHARED_JS_ROOT_FILES = new Set([
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  ".node-version",
]);

const ORCHESTRATOR_FILES = new Set([
  ".github/workflows/pr-validation.yml",
]);

const DOCS_AND_METADATA_FILES = new Set([
  "LICENSE",
  "LICENSE-DATA",
  "REUSE.toml",
  "CITATION.cff",
  ".zenodo.json",
  "publiccode.yml",
  ".gitignore",
  ".gitattributes",
  ".cursorrules",
  ".cursorignore",
]);

const VALIDATION_WORKFLOWS = new Map([
  [".github/workflows/ci.yml", "graph"],
  [".github/workflows/validate-web.yml", "web"],
  [".github/workflows/validate-lex-email.yml", "lex_email"],
  [".github/workflows/validate-lex.yml", "lex"],
  [".github/workflows/validate-n8n.yml", "n8n"],
]);

const COMPONENTS = ["graph", "web", "lex_email", "lex", "n8n"];

/**
 * Normalize a repository-relative path to POSIX forward slashes.
 * @param {string} rawPath
 * @returns {string}
 */
export function normalizeRepoPath(rawPath) {
  return rawPath.trim().replace(/\\/g, "/").replace(/^(\.\/)+/, "");
}

/**
 * Determine which validation workflows must run for a list of changed paths.
 * Unknown root/shared files fail-safe to running graph validation.
 * @param {string[]} rawPaths
 * @returns {{ graph: boolean, web: boolean, lex_email: boolean, lex: boolean, n8n: boolean }}
 */
export function classifyChangedPaths(rawPaths) {
  const result = {
    graph: false,
    web: false,
    lex_email: false,
    lex: false,
    n8n: false,
  };

  for (const raw of rawPaths) {
    const file = normalizeRepoPath(raw);
    if (!file) {
      continue;
    }

    if (ORCHESTRATOR_FILES.has(file) || file.startsWith(".github/scripts/")) {
      for (const key of COMPONENTS) {
        result[key] = true;
      }
      continue;
    }

    if (SHARED_JS_ROOT_FILES.has(file)) {
      result.graph = true;
      result.web = true;
      result.n8n = true;
      continue;
    }

    const workflowComponent = VALIDATION_WORKFLOWS.get(file);
    if (workflowComponent) {
      result[workflowComponent] = true;
      continue;
    }

    if (file === "scripts/sync-web-export.ts") {
      result.graph = true;
      result.web = true;
      continue;
    }

    if (file.startsWith("apps/web/")) {
      result.web = true;
      if (
        file.startsWith("apps/web/automation/workflows/") ||
        file === "apps/web/automation/scripts/validate-workflows.ts"
      ) {
        result.n8n = true;
      }
      continue;
    }

    if (file.startsWith("services/lex/")) {
      result.lex_email = true;
      continue;
    }

    if (file.startsWith("lex/")) {
      result.lex = true;
      continue;
    }

    if (
      /^[^/]+\.md$/i.test(file) ||
      file.startsWith("docs/") ||
      file.startsWith("LICENSES/") ||
      file.startsWith(".well-known/") ||
      file.startsWith(".github/") ||
      DOCS_AND_METADATA_FILES.has(file)
    ) {
      continue;
    }

    // Fail-safe: any graph, package, test, config, or unrecognized root path
    // runs the graph validation suite.
    result.graph = true;
  }

  return result;
}

/**
 * Evaluate the final PR merge gate from job requirements and outcomes.
 * Fails closed if path classification failed, if any requirement flag is
 * missing/malformed, or if any applicable job failed, was cancelled, was
 * skipped, or never reported success.
 * @param {string} changesResult
 * @param {Record<string, boolean | string | undefined>} needed
 * @param {Record<string, string | undefined>} results
 * @returns {{ ok: boolean, errors: string[], summary: string[] }}
 */
export function evaluateGateResults(changesResult, needed, results) {
  const errors = [];
  const summary = [];

  if (changesResult !== "success") {
    errors.push(
      `Path classification job did not succeed (result: ${changesResult || "missing"}).`
    );
  }

  for (const key of COMPONENTS) {
    const rawNeed = needed[key];
    let isRequired;
    if (typeof rawNeed === "boolean") {
      isRequired = rawNeed;
    } else if (rawNeed === "true") {
      isRequired = true;
    } else if (rawNeed === "false") {
      isRequired = false;
    } else {
      if (changesResult === "success") {
        summary.push(`${key}: invalid requirement '${rawNeed ?? ""}' (FAIL)`);
        errors.push(
          `Path classification output for '${key}' is missing or invalid ('${rawNeed ?? ""}').`
        );
      } else {
        summary.push(`${key}: unknown requirement -> ${results[key] || "missing"}`);
      }
      continue;
    }

    const outcome = results[key] || "missing";
    if (isRequired) {
      if (outcome === "success") {
        summary.push(`${key}: required -> success`);
      } else {
        summary.push(`${key}: required -> ${outcome} (FAIL)`);
        errors.push(
          `Applicable validation '${key}' did not succeed (result: ${outcome}).`
        );
      }
    } else if (outcome === "skipped" || outcome === "success") {
      summary.push(`${key}: not required -> ${outcome}`);
    } else {
      summary.push(`${key}: not required -> ${outcome} (FAIL)`);
      errors.push(
        `Validation '${key}' ended unexpectedly with '${outcome}'.`
      );
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    summary,
  };
}

function runClassifyCli(argv) {
  const useNul = argv.includes("--nul");
  const rawInput = fs.readFileSync(0, "utf8");
  const paths = useNul
    ? rawInput.split("\0").filter(Boolean)
    : rawInput.split(/\r?\n/).filter(Boolean);

  const classified = classifyChangedPaths(paths);
  const lines = COMPONENTS.map((key) => `${key}=${classified[key] ? "true" : "false"}`);

  console.log(`Classified ${paths.length} changed path(s):`);
  for (const line of lines) {
    console.log(`  ${line}`);
  }

  const outputFile = process.env.GITHUB_OUTPUT;
  if (outputFile) {
    fs.appendFileSync(outputFile, `${lines.join("\n")}\n`, "utf8");
  }
}

function runGateCli() {
  const changesResult = (process.env.CHANGES_RESULT || "").trim();
  const needed = {
    graph: (process.env.NEED_GRAPH || "").trim(),
    web: (process.env.NEED_WEB || "").trim(),
    lex_email: (process.env.NEED_LEX_EMAIL || "").trim(),
    lex: (process.env.NEED_LEX || "").trim(),
    n8n: (process.env.NEED_N8N || "").trim(),
  };
  const results = {
    graph: (process.env.RES_GRAPH || "").trim(),
    web: (process.env.RES_WEB || "").trim(),
    lex_email: (process.env.RES_LEX_EMAIL || "").trim(),
    lex: (process.env.RES_LEX || "").trim(),
    n8n: (process.env.RES_N8N || "").trim(),
  };

  const gate = evaluateGateResults(changesResult, needed, results);
  console.log("Clarvia PR validation summary:");
  for (const line of gate.summary) {
    console.log(`  - ${line}`);
  }

  if (!gate.ok) {
    for (const err of gate.errors) {
      console.error(`ERROR: ${err}`);
    }
    process.exitCode = 1;
  }
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes("--classify")) {
    runClassifyCli(process.argv.slice(2));
  } else if (process.argv.includes("--gate")) {
    runGateCli();
  } else {
    console.error("Usage: classify-pr-paths.mjs --classify [--nul] | --gate");
    process.exitCode = 2;
  }
}
