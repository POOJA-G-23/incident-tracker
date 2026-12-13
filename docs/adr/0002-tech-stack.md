# 2. Tech stack

Status: accepted

## Decision

TypeScript (strict) across an npm-workspaces monorepo: Express and Mongoose with Zod on the server, React and Vite on the client, Vitest for tests, GitHub Actions for CI, Node 22 LTS.

## Rejected alternatives

- Plain JavaScript: faster to start, weaker safety.
- Jest: Vitest shares one runner and config style across both packages.
- Create React App: deprecated.
- Joi: Zod gives validation and static types from one schema.
