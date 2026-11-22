# Context

<!-- What is true of the code, whichever project touches it. Each project's purpose, decisions, and
     open questions live in its PROJECT.md. -->

## Component model

- **Web app** (`src/app/**`): a single Next.js 16 App Router app (React 19, TypeScript, Tailwind CSS 4
  via the Turbopack loader). Today it is the Create Next App scaffold: one root layout
  (`src/app/layout.tsx`) and one page (`src/app/page.tsx`). `next.config.ts` enables
  `cacheComponents` and `partialPrefetching`. No API routes, server actions, data store, or
  multiplayer/session layer exist yet.
- **Static assets** (`public/**`).
- **Hosting**: Vercel (`.vercel/project.json`, project `schools`). `main` deploys to production;
  every pushed branch gets a preview deployment.

Product (README.md): a party drinking game — everyone answers the same prompt; anyone who names the
same thing as someone else got "schooled" and drinks.

## Key surfaces

<!-- Schemas, APIs, metrics, config keys, and other contracts. Exact names. None yet. -->

## Design docs

| Topic | Doc | Authoritative for |
|-------|-----|-------------------|
| Next.js version-specific APIs | `node_modules/next/dist/docs/` (per AGENTS.md) | Next.js 16 conventions and breaking changes |

## Out of scope

<!-- Non-goals for the whole repo, so reviewers can flag scope creep. A project's own non-goals go in
     its PROJECT.md. -->

- Accounts or sign-in; players are anonymous.
- AI or LLM answer matching.
