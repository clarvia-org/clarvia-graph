# Agents Guide

Clarvia's mission is to help families get practical, source-backed guidance: answer what can be verified immediately, and ask for clarification only when missing facts prevent a reliable answer.

Start in `apps/web/` for the website, guides, and Clarvia Care. For Ask Clarvia, trace `apps/web/src/app/api/ask/route.ts` into `services/lex/`. The separate `lex/` directory contains legislation tooling. Leave the consequence graph, checklist, and legislation tooling alone unless explicitly requested or needed to fix an active service.

Keep changes focused. Verify factual edits against official sources. Keep private prompts, credentials, and real user data out of Git. Use synthetic tests.

Run the relevant checks in [`docs/MONOREPO.md`](docs/MONOREPO.md) and the component workflows before opening a PR. Report what changed, what passed, and any separate deployment needed.
