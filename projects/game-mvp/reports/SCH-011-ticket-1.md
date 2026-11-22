# SCH-011 ticket report (n=1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-011-create-room-home-page.md

## Summary

"Replace placeholder metadata and the starter home page with the create-room form" (Feature, M1, web-app, risk standard, ~70 business-logic LOC plus UI markup and tests). Depends on SCH-008 (SCH-004 is reached through it). Adds `parseAnswerLines` (`src/lib/game/parse-answer-lines.ts`), `CreateRoomForm` (`src/components/create-room-form.tsx`, with the optional `initialPrompts` prop), replaces `src/app/page.tsx`, rewrites the `src/app/layout.tsx` metadata, and deletes the five starter `public/*.svg` files.

Criteria cover:
- the `parseAnswerLines` table
- the submitted payload (plain `{ text }` answers, no `hostName`)
- add/remove prompt and the `MAX_PROMPTS` cap
- inline schema validation with focus on the first invalid field
- the success order (`saveSession` before `router.push`)
- the failure and busy state
- `initialPrompts`
- the metadata and starter-content removal
- the no-server-only import rule
- lint, typecheck, build, and test

Diagram: none. Single component, outside the core control loop.

Overlap: none. The starter page, the metadata and the SVGs are changed only here. Nothing else in the sibling tickets (SCH-004 to SCH-008) touches them. SCH-004 explicitly leaves `parse-answer-lines.ts` to this ticket.

Findings from reading the code:
- The BACKLOG.md has no item about the placeholder metadata or starter page. Only plans/M1.md outline I names one, so nothing is to be deleted from the backlog.
- `@testing-library/user-event` is not installed, so the ticket says to use `fireEvent` and not to add it.
- The ticket ends with a Review focus line (submit ordering and payload construction).

Lint: `ticket-lint.py` ran against origin/main, exit 0, no output. Its first run flagged the `node_modules` doc paths as missing files. I reworded that sentence to drop the backticked paths, which fixed it.

Mutation and command criteria: none name a runnable search or mutation command. The `npm run build`, `npm run lint`, `npx tsc --noEmit` and `npm test` command criteria were not run here, because the code does not exist yet.

## Open questions

none
