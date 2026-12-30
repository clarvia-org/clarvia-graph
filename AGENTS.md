# AGENTS.md

Clarvia is a Luxembourg nonprofit providing free, source-backed practical guidance for terminal illness, end-of-life planning, and bereavement administration across domestic and cross-border situations worldwide.

## Active surfaces vs. R&D tracks

- `apps/web/`: Live Next.js website (`clarvia.org`), including the global guidance library (`apps/web/src/content/guides/`), the Ask Clarvia intake (`/ask` and `apps/web/src/app/api/ask/route.ts`), and Clarvia Care (`/en/care`). Deployed via Coolify from `main`.
- `services/lex/`: Live Ask Clarvia automated email service (`POST /v1/ask` and `lex@clarvia.org`), traced from `apps/web/src/app/api/ask/route.ts`. Deployed separately to Cloud Run (`europe-west1`).
- `graph/`, `packages/`, `lex/`, and `/checklist`: Open R&D tracks (consequence graph and legislation tooling; `lex/` is not the email service). Leave these alone unless explicitly requested or needed to fix an active service.

## Hard rules

- **No personal AI/IDE tooling files in Git:** Do not commit harness-generated instruction files or editor configs (`CLAUDE.md`, `.claude/`, `.cursor/`, `.agent/`, `.agents/`, `.windsurfrules`, `.clinerules`, or extra `AGENTS.md` files). Keep local tool setups out of the repository so different assistants and contributors do not collide.
- **No private data in Git:** Never commit secrets, credentials, live Lex prompts, or real user inquiries (`services/lex/runtime-private/` stays local). Use synthetic fixtures in tests.
- **Verify factual edits against official sources:** Every legal, procedural, deadline, fee, or contact change must be verified against official government or primary sources. Keep commercial provider mentions neutral (no endorsements or rankings).
- **Keep toolchain and compliance invariants intact:** Use `pnpm@9.15.9`, keep `apps/web` on TypeScript `~6.0.3` (do not upgrade to TS 7), keep `apps/web/pnpm-lock.yaml` in sync when `apps/web/package.json` changes, and preserve CSP headers, GDPR privacy parity, and `REUSE.toml` license coverage.

## Checks and handoff

Run the validation commands for the subtree you changed (see [`docs/MONOREPO.md`](docs/MONOREPO.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md)). Every PR to `main` is gated by `Clarvia PR validation`. In the PR summary, state what changed, which checks passed, and whether `services/lex/` needs a separate Cloud Run deploy.
