import { describe, expect, it } from "vitest";
import {
  classifyChangedPaths,
  evaluateGateResults,
} from "../.github/scripts/classify-pr-paths.mjs";

describe("Clarvia PR validation path routing", () => {
  const cases: Array<{
    name: string;
    paths: string[];
    expected: {
      graph: boolean;
      web: boolean;
      lex_email: boolean;
      lex: boolean;
      n8n: boolean;
    };
  }> = [
    {
      name: "docs-only root markdown and docs/",
      paths: ["AGENTS.md", "README.md", "docs/MONOREPO.md"],
      expected: { graph: false, web: false, lex_email: false, lex: false, n8n: false },
    },
    {
      name: "web-only PR",
      paths: ["apps/web/src/app/[lang]/care/page.tsx"],
      expected: { graph: false, web: true, lex_email: false, lex: false, n8n: false },
    },
    {
      name: "service-only PR (services/lex)",
      paths: ["services/lex/app/services/model_pipeline.py"],
      expected: { graph: false, web: false, lex_email: true, lex: false, n8n: false },
    },
    {
      name: "legislation-only PR (lex/)",
      paths: ["lex/src/lex/cli.py"],
      expected: { graph: false, web: false, lex_email: false, lex: true, n8n: false },
    },
    {
      name: "n8n workflow PR triggers both web and n8n",
      paths: ["apps/web/automation/workflows/example.json"],
      expected: { graph: false, web: true, lex_email: false, lex: false, n8n: true },
    },
    {
      name: "mixed web + service PR",
      paths: [
        "apps/web/src/app/api/ask/route.ts",
        "services/lex/app/services/model_pipeline.py",
      ],
      expected: { graph: false, web: true, lex_email: true, lex: false, n8n: false },
    },
    {
      name: "shared JS dependency PR (pnpm-lock.yaml)",
      paths: ["pnpm-lock.yaml"],
      expected: { graph: true, web: true, lex_email: false, lex: false, n8n: true },
    },
    {
      name: "shared web export sync script",
      paths: ["scripts/sync-web-export.ts"],
      expected: { graph: true, web: true, lex_email: false, lex: false, n8n: false },
    },
    {
      name: "graph data and funding manifest",
      paths: ["graph/lu/tasks.yml", "funding.json"],
      expected: { graph: true, web: false, lex_email: false, lex: false, n8n: false },
    },
    {
      name: "orchestrator self-edit and helper scripts run all validation suites",
      paths: [".github/workflows/pr-validation.yml", ".github/scripts/helper.mjs"],
      expected: { graph: true, web: true, lex_email: true, lex: true, n8n: true },
    },
    {
      name: "whitespace-padded ./ prefix normalizes before classification",
      paths: [" ./services/lex/app/main.py "],
      expected: { graph: false, web: false, lex_email: true, lex: false, n8n: false },
    },
    {
      name: "unknown root file fails safe to graph CI",
      paths: ["new-root-config.toml"],
      expected: { graph: true, web: false, lex_email: false, lex: false, n8n: false },
    },
    {
      name: "non-validation github file stays light",
      paths: [".github/ISSUE_TEMPLATE/bug.yml", "REUSE.toml"],
      expected: { graph: false, web: false, lex_email: false, lex: false, n8n: false },
    },
  ];

  for (const tc of cases) {
    it(tc.name, () => {
      expect(classifyChangedPaths(tc.paths)).toEqual(tc.expected);
    });
  }
});

describe("Clarvia PR validation gate evaluation", () => {
  it("passes when all required jobs succeed and others are skipped", () => {
    const gate = evaluateGateResults(
      "success",
      { graph: false, web: true, lex_email: true, lex: false, n8n: false },
      {
        graph: "skipped",
        web: "success",
        lex_email: "success",
        lex: "skipped",
        n8n: "skipped",
      }
    );
    expect(gate.ok).toBe(true);
    expect(gate.errors).toEqual([]);
  });

  it("passes for docs-only PRs where no component jobs are required", () => {
    const gate = evaluateGateResults(
      "success",
      { graph: false, web: false, lex_email: false, lex: false, n8n: false },
      {
        graph: "skipped",
        web: "skipped",
        lex_email: "skipped",
        lex: "skipped",
        n8n: "skipped",
      }
    );
    expect(gate.ok).toBe(true);
  });

  it.each(["failure", "cancelled", "skipped", ""])(
    "fails when an applicable job ends as '%s'",
    (badOutcome) => {
      const gate = evaluateGateResults(
        "success",
        { graph: false, web: true, lex_email: false, lex: false, n8n: false },
        {
          graph: "skipped",
          web: badOutcome,
          lex_email: "skipped",
          lex: "skipped",
          n8n: "skipped",
        }
      );
      expect(gate.ok).toBe(false);
      expect(gate.errors.length).toBeGreaterThan(0);
    }
  );

  it("fails when the path-classification job itself fails or is cancelled", () => {
    const gate = evaluateGateResults(
      "failure",
      { graph: false, web: false, lex_email: false, lex: false, n8n: false },
      {
        graph: "skipped",
        web: "skipped",
        lex_email: "skipped",
        lex: "skipped",
        n8n: "skipped",
      }
    );
    expect(gate.ok).toBe(false);
    expect(gate.errors[0]).toContain("Path classification");
  });

  it("fails closed when a requirement flag is missing or invalid", () => {
    const gate = evaluateGateResults(
      "success",
      { graph: "", web: "false", lex_email: "false", lex: "false", n8n: "false" },
      {
        graph: "skipped",
        web: "skipped",
        lex_email: "skipped",
        lex: "skipped",
        n8n: "skipped",
      }
    );
    expect(gate.ok).toBe(false);
    expect(gate.errors[0]).toContain("missing or invalid");
  });

  it("fails closed when a non-required job result is missing", () => {
    const gate = evaluateGateResults(
      "success",
      { graph: false, web: false, lex_email: false, lex: false, n8n: false },
      {
        graph: "",
        web: "skipped",
        lex_email: "skipped",
        lex: "skipped",
        n8n: "skipped",
      }
    );
    expect(gate.ok).toBe(false);
    expect(gate.errors[0]).toContain("ended unexpectedly with 'missing'");
  });
});
