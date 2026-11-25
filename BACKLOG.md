# Backlog

- (milestone) Hosts can start a game from a ready-made, editable prompt pack (hand-curated prompts with accepted-answer lists, no AI), instead of authoring every prompt (M1.1). Evidence: Jackbox and Kahoot ship content. Recommended: milestone. Source: discovery milestone 2026-11-21, standard. Report: discovery/milestone-2026-11-21-1.md
- (milestone) Host can pick when a round starts (owner request on M1 design approval, Q10). Recommended: milestone (M2). Source: owner answer 2026-11-22.
- (standalone chore) Priority: low. `npm run build` fails offline/sandboxed because `next/font/google` in `src/app/layout.tsx` fetches fonts.googleapis.com at build time; consider a local font. [follow-up SCH-005]
- (standalone chore) Priority: low. `vitest.config.mts`: Vitest warns `vite-tsconfig-paths` is redundant with `resolve.tsconfigPaths`. [follow-up SCH-005]
