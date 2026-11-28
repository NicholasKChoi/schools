# SCH-048: Document that the room screens fit a 375 px phone screen without horizontal scroll

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played (their `Paths:` match the code files the README only cites; nothing under `src/` changes)
- **Unverified assumptions**: none
- **LOC estimate**: 0 (docs only: one new README.md section of a few sentences; no code changes)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md item (docs) "Document that the room screens fit a 375 px phone screen without horizontal scroll"; SCH-046 re-spec 1 proposed docs item

## Context

The room screens (lobby, round, reveal) are played on phones, and SCH-046 made user-entered text wrap by default so a long name or answer no longer pushes the page wider than a 375 px screen. No doc states that guarantee or how it is kept, so the next view that renders user text has no written rule to follow.

## Scope

Docs only; no code changes. The only repo docs at the base are `README.md` and `AGENTS.md` (searched: `git ls-tree` of `origin/main` for `*.md`; `AGENTS.md` holds only the Next.js agent block). `README.md` has no mention of wrapping, overflow, or 375 px (searched `wrap`, `overflow`, `375`, `horizontal`).

- `README.md`: add a short section (a Development subsection beside "Browser tests" is an example placement) stating the claim, each part checked against the code:
  - On the lobby, round, and reveal screens at a 375 px wide phone screen the page does not scroll sideways, for user-entered text of any allowed length: player names up to `NAME_MAX_LEN` and answers up to `ANSWER_MAX_LEN` (`src/lib/game/limits.ts`).
  - Why it holds: the `body` rule in `src/app/globals.css` sets `overflow-wrap: anywhere`, which every element inherits, so no element needs its own wrap class. Ordinary text still breaks at spaces; an unbroken token breaks only when it cannot fit on its own line.
  - The one exception by design: the room URL `<code>` in `src/components/room/lobby-view.tsx` uses `break-all`, so the URL may break at any character.
  - The rule for new views: an element that renders user-entered text inherits the `body` wrap; one that sets `white-space: nowrap`, or gives a flex or grid child a `min-width`, can defeat it and needs checking at 375 px.
  - Where it is checked: `e2e/long-text-wrap.spec.ts` (lobby, round, and reveal with maximum-length unbroken text at the harness's 375 px viewport).
- Docs made untrue by this ticket: none (it adds a section; the README statements on the browser specs and the 375 px viewport stay true).

**Out of scope:** any code, CSS, or test change; `AGENTS.md`; documenting the create form's wrap behavior.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `README.md` states that on the lobby, round, and reveal screens, names up to `NAME_MAX_LEN` and answers up to `ANSWER_MAX_LEN` wrap within a 375 px screen with no horizontal scroll; review reads this against `src/lib/game/limits.ts` and `e2e/long-text-wrap.spec.ts`.
- [ ] `README.md` says the guarantee comes from the `body` rule's `overflow-wrap: anywhere` in `src/app/globals.css`, and that an unbroken token breaks only when it cannot fit on its own line; review reads this against `globals.css`.
- [ ] `README.md` says the room URL in `src/components/room/lobby-view.tsx` may break at any character (`break-all`); review reads this against that file.
- [ ] `README.md` gives the rule for new views (inherit the body wrap; `nowrap` or a flex/grid child's `min-width` can defeat it) without a measured result, count, or line number.
- [ ] No file other than `README.md` changes, and no code, CSS, or test changes.
- [ ] No INVARIANTS.md regressions

## Open questions

none
