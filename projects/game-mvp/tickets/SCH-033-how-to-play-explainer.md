# SCH-033: Add a "How to play" explainer to the home and room pages

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 50 (one new static component of about 40 lines; a one-line render in `src/app/page.tsx` and one in `src/components/room/room-screen.tsx`)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md standalone chore, owner request 2026-11-25

## Context

New players have no in-app explanation of the rules. A short static "How to play" section, reachable from the home page and the room page, states them. It adds no game logic and changes no state, API, or existing copy.

## Scope

- Add a static, server-renderable presentational component (for example `src/components/how-to-play.tsx`, no `"use client"`, no state, no imports from `@/lib`). It is collapsed by default behind a visible "How to play" label (a native `<details>`/`<summary>` is the natural fit) so it does not push the create form or the join form down. It states these rules in plain words:
  - everyone answers the same prompt;
  - anyone whose answer matches someone else's got schooled and drinks;
  - no answer counts as schooled;
  - the host creates the room, shares the link, and advances the prompts (the host runs the game and is not a player, as the home page copy already says).
- Render it on the home page (`src/app/page.tsx`) and on the room page for the join form and for the active room in every phase (lobby, answering, revealed, ended). The room-side render goes in `RoomScreen` / `RoomGate` in `src/components/room/room-screen.tsx` (one render covering both the join and active gates), not in each phase view, so the views other open tickets edit (`reveal-view.tsx`, `host-controls.tsx`, and the M2 UI tickets' components) are untouched.
- The text must not show a prompt, an answer, or how answers are compared, and must not state drink counts or review rules that do not exist yet; it describes only the four rules above.
- Existing tests that the new element can affect, found by search: `src/app/page.test.tsx` asserts the home page has no links and no images, and `src/components/room/room-screen.test.tsx` queries headings, links, and text by role and name (examples: the `homeLink` helper). Rule: the component must not add a link or image, and an existing test keeps its assertions unless the new text collides with a query; then the test narrows its query, not the explainer.
- No README or doc becomes untrue (searched `README.md`, `docs/`, and the design doc for explainer or help text: none).

**Out of scope:** any game-logic, API, store, or state change; a separate rules page or route; per-phase or contextual help; the M2 drink rules and review flow; styling beyond matching the existing Tailwind classes; edits to the phase views other tickets (SCH-022, SCH-028, SCH-030, SCH-032) change.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The home page shows a "How to play" control that, once opened, displays text covering all four rules in Scope (same prompt, matching answers are schooled and drink, no answer is schooled, host creates, shares the link, and advances); a test on the rendered text fails if any of the four is missing.
- [ ] The room page shows the same explainer for a visitor at the join form and for an active room in each phase (lobby, answering, revealed, ended), host and player alike; a test fails if the join gate or any one phase renders without it.
- [ ] The explainer is collapsed by default (its body is not visible until the user opens it) and adds no link, image, or network call; a test opens it and checks the body becomes visible.
- [ ] Chore: pre-existing tests keep their assertions; no game-logic, API, store, or state-hook file is modified.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-11-26 (review)

Findings (review-3, tip 16dbfebc):
- `src/components/how-to-play.test.tsx:32-35`: "adds no link or image" asserts both, but the Mutation checks record a break only for the link; the image case has no failing break.

Required fixes:
- [ ] Break the component with an `<img alt="x">`, confirm the test fails on the img assertion, and record it in the report. If it cannot fail, rewrite the assertion so it can.
- [ ] Reset the break; lint, typecheck, tests clean.
