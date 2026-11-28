# SCH-047: Move the acceptance specs' shared helpers into e2e/helpers.ts

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: One server-side matching function; Room password gates the room; Prompts stay hidden until played (their `Paths:` match `src/lib/game/schemas.ts` and `types.ts`, which the helpers only import as types; nothing under `src/` changes)
- **Unverified assumptions**: Playwright's default test matcher (`*.spec.ts`, `*.test.ts`) does not collect `e2e/helpers.ts` as a test file, so the file only runs when a spec imports it
- **LOC estimate**: 50 (new `e2e/helpers.ts`: the constants, a typed `createRoom`, a started-round builder, `expectNoHorizontalOverflow`; the spec edits delete local copies and add imports)
- **Depends on**: SCH-045, SCH-046
- **On merge**: REPO.md exemplars: add entry path "e2e/helpers.ts", shows "shared acceptance helpers (room by API, started round, no-overflow check); a new spec imports these, never a local copy"
- **Source**: BACKLOG.md item, retro 2026-11-28 standard (pattern 6); evidence: PASSWORD copied in 5 of 7 e2e specs, `expectNoHorizontalOverflow` copied in three specs, simplify skipped it twice (batch-SCH-041-SCH-044-simplify-1.md)

## Context

Every acceptance spec under `e2e/` carries its own copy of the room password, the 375 px viewport width, a create-room-by-API call, and the no-horizontal-overflow check, and each new spec copies them again. Moving them to one module removes the copies; this changes no behavior and no assertion.

## Scope

This is a Chore: it changes no behavior the owner sees and edits no assertion. Pre-existing tests keep their assertions; only where a helper is defined changes.

- New `e2e/helpers.ts` (not collected as a test; `playwright.config.ts` `testDir` is `./e2e` with the default `*.spec.ts` matcher) exporting:
  - `PASSWORD` (the value the specs use today) and `VIEWPORT_WIDTH` (375, the width `playwright.config.ts` sets).
  - `createRoom`: creates a room through `POST /api/rooms`, takes the request context and a body typed as `CreateRoomRequest` (`src/lib/game/schemas.ts`), asserts the 201 status, and returns the body typed as `CreateRoomResponse` (`src/lib/game/types.ts`). The body defaults password and timer so a caller passes only prompts; a caller needing another password or timer can still override. No `as` cast on the request body.
  - `bearer` (`Bearer <id>.<token>` header), which four specs define identically today.
  - A started-round builder: creates the room, joins players by API, and advances from the lobby, returning the room id, the host header, and the players with ready auth headers. It is the common part of `startedRound` (`answer-correction-api.spec.ts`), `playRound` (`merge-suggestions.spec.ts`), `startedRoom` (`answer-correction.spec.ts`), and `playRound` (`answer-aliases.spec.ts`); each of those keeps only what is specific to it (its own sends, state reads, and browser steps) on top of the shared builder. The implementer designs the builder's parameters from those four callers; a spec whose setup differs in a way the builder cannot express without a branch per caller keeps that part local and the report says why.
  - `expectNoHorizontalOverflow(page)`: the check that exists today in `room-page.spec.ts` and `draft-answers.spec.ts` (`clientWidth` equals `VIEWPORT_WIDTH`, `scrollWidth <= clientWidth`).
- Every `e2e/*.spec.ts` that defines a local copy of any of these (examples at the base: `PASSWORD` in `room-page.spec.ts`, `answer-aliases.spec.ts`, `answer-correction.spec.ts`, `answer-correction-api.spec.ts`, `merge-suggestions.spec.ts`; `VIEWPORT_WIDTH` and `expectNoHorizontalOverflow` in `room-page.spec.ts` and `draft-answers.spec.ts`; `bearer` in four; the inline overflow check in `answer-aliases.spec.ts` "wraps a long unbroken entry name ...") deletes the copy and imports from `./helpers`. This includes specs the dependencies add or change (the new long-text spec from SCH-046, `draft-answers-form.spec.ts` from SCH-045): search `e2e/` at the base this ticket is built on for every copy, not only the examples. The inline check in `answer-aliases.spec.ts` asserts `scrollWidth <= clientWidth` without the `clientWidth` equality; replacing it with the helper only strengthens that assertion, and that test also keeps its `wordBreak` assertion unchanged.
- Hard-coded `"e2e-password"` literals in specs (for example `draft-answers-form.spec.ts` fills the password field with the literal) use `PASSWORD`.
- Docs and comments made untrue: none found (searched `README.md`, `AGENTS.md` for `helper`, `PASSWORD`, `e2e/`; README only says the specs live in `e2e/`). Comments in a spec that describe a local helper move with it or go.
- Tests affected: none by an assertion edit. Every spec keeps its assertions and test names; only imports, the deleted local definitions, and call sites change.
- Acceptance specs run through `bash /home/choin/git/code-factory/scripts/run.sh <dir> "<command>"` with `commands.acceptanceSetup` first, so the sandboxed npm and Playwright caches are redirected. Because this edits acceptance specs, the implementer runs the full `commands.acceptance` once and records the result.

**Out of scope:** `src/**`, `playwright.config.ts`, test names and assertions, the page-level helpers specific to one spec (`holdDrafts`, `fillPrompts`, `openFilled`, card and button locators), moving helpers other than those listed, and unit tests.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] No spec under `e2e/` other than `helpers.ts` defines its own room password, viewport width, create-room-by-API function, bearer-header function, or no-horizontal-overflow check; each imports them from `./helpers`. Proven by `npm run lint` and `npm run typecheck` passing with the local definitions deleted (an unused local or a missing import is an error) and by the report listing each spec edited.
- [ ] `createRoom` takes a `CreateRoomRequest`-typed body and returns a `CreateRoomResponse`-typed result, so a misspelled request field or a wrong response field is a type error, checked by `npm run typecheck`.
- [ ] `expectNoHorizontalOverflow` fails on a page wider than the viewport and on a page whose `clientWidth` is not `VIEWPORT_WIDTH`: the implementer mutation-checks it by making a page element wider than 375 px in a scratch run and confirming the spec using the helper fails, and the report records it.
- [ ] The full acceptance suite (`commands.acceptance`) passes after the change, with every spec's test names and assertions unchanged except the strengthening in `answer-aliases.spec.ts` named in Scope; the implementer's report records the run and lists every test edited, or states none.
- [ ] `e2e/helpers.ts` is not collected as a test (the run reports no "no tests found in helpers.ts" or duplicate-title error).
- [ ] `npm run lint`, `npm run typecheck`, and `npm test` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
