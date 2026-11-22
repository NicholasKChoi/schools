# Backlog

- Hosts can start a game from a ready-made, editable prompt pack (hand-curated prompts with accepted-answer lists, no AI), instead of authoring every prompt (M1.1). Evidence: Jackbox and Kahoot ship content. Recommended: milestone. Source: discovery milestone 2026-11-21, standard. Report: discovery/milestone-2026-11-21-1.md
- [follow-up SCH-001] `npx tsc --noEmit` fails with `LayoutProps` not found on a fresh checkout until `.next/types` exists (src/app/layout.tsx); matters for SCH-003 typecheck script and CI step order. Evidence: SCH-001 implementer report.
- [follow-up SCH-002] `src/app/layout.tsx` uses `next/font/google`, so CI's `npm run build` needs fonts.googleapis.com; a font outage would fail CI. Evidence: SCH-002 implementer report.
- [follow-up SCH-001] `commands.lint` (`npm run lint && npx tsc --noEmit`) fails on any fresh checkout until `.next/types` exists; use `npx next typegen` first. Evidence: SCH-002 review (reports/SCH-002-review-4.md); every earlier "lint passed" may rest on a leftover build. Relates to SCH-003's `typecheck` script, whose ticket should include typegen.
- [follow-up SCH-001] `npm test` run in the main checkout also picks up `.claude/code-factory/worktrees/*/` tests; exclude `.claude/**` in vitest.config.mts, tsconfig exclude, and ESLint ignores. Evidence: SCH-001 review.
- Host can pick when a round starts (owner request on M1 design approval, Q10). Recommended: milestone (M2). Source: owner answer 2026-11-22.
