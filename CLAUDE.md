# Agent rules for incident-tracker

## Workflow

1. Spec first: every change goes through OpenSpec (`/openspec-propose`, then apply, then archive). No production code without a spec and a failing test.
2. TDD: red (show the failure), green (minimum code), refactor (tests green).
3. Smallest correct change. Read files before editing. Check installed library docs, never guess APIs.
4. Stop for my approval after each proposal, and run an explain-back before archiving.

## Commands

- `make check` runs format check, lint, typecheck, coverage and build. Run it before saying "done".
- `make test`, `make coverage`, `make lint`, `make typecheck`, `make run`.
- `openspec validate --strict` must be clean.

## Standards

- TypeScript strict, no untyped escape hatches without a comment.
- Functions under about 30 lines, files under about 300, complexity under 10, no magic numbers.
- Validate input with Zod at the boundary. Typed errors, no swallowed exceptions.
- Config from env vars validated at startup.
- Conventional Commits, subject under 72 chars, body mentions `openspec:<change-id>`.
- Docs style: sentence case headings, no spaces around em dashes, en dashes or slashes.
