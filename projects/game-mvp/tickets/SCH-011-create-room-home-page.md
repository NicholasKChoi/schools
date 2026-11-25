# SCH-011: Replace placeholder metadata and the starter home page with the create-room form

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M1
- **Priority**: high
- **Risk**: high
- **Invariants**: No answer shown before the reveal (`src/app/**`, `src/components/**`; the form is the host's authoring screen and renders no player answers); One server-side matching function (`src/**`; `parseAnswerLines` only splits lines and neither normalizes nor de-duplicates, and the form never compares answers); Room password gates the room (`src/lib/**`; the form sends the password only in the create request and stores only the host session, never the password); Prompts stay hidden until played (`src/**`; the prompt list the host types stays in the form and the create request and is never stored client-side)
- **Unverified assumptions**: `useRouter` from `next/navigation` can be replaced in a jsdom test with a mock, and the client `router.push` navigates to the room page in a real browser (the tests mock it; the room page ships in a later ticket); `FormData`/focus behavior in jsdom matches browsers for `element.focus()` and `document.activeElement` (the focus-on-first-invalid-field test runs in jsdom only); with `cacheComponents` on, Next hides the home page with React `<Activity>` after `router.push` instead of unmounting it, so layout-effect cleanups run and Back shows the preserved page (installed docs `01-app/02-guides/preserving-ui-state.md`; the form test stands in with a hand-rendered `<Activity mode="hidden">`)
- **LOC estimate**: 70 (business logic only: `parse-answer-lines.ts` ~15, form state, validation mapping, submit flow ~55; markup, styling, and tests excluded)
- **Depends on**: SCH-004, SCH-008
- **On merge**: none
- **Source**: design/M1.md UI (Home `CreateRoomForm`), Answer-line format, Caller tables, Extension points (`initialPrompts`); plans/M1.md outline I; M1.1

## Context

The home page is still the Create Next App starter (`src/app/page.tsx`, with `next/image` references to `public/*.svg`) and `src/app/layout.tsx` still says "Create Next App" in its metadata, so the host has no way to make a room. This ticket makes the home page the create-room form for M1.1: the host sets a password, a timer, and prompts with accepted-answer lists, and on success keeps the host session and goes to the room page. It is a client form on top of SCH-004 (`CreateRoomRequestSchema`, limits) and SCH-008 (`createRoom`, `saveSession`), so it can be built and tested before the route handlers and the room page exist.

## Scope

Use design/M1.md names exactly. Imports from `src/` go through the `@/*` alias. Before writing any Next.js code read the installed Next docs for the metadata export (generate-metadata) and `useRouter` (use-router) under the 04-functions API reference folder of the installed `next` package's docs directory, as the repo's AGENTS.md requires. `next.config.ts` has `cacheComponents` on: the home page and layout read no request data and do no I/O, so they stay static.

- New `src/lib/game/parse-answer-lines.ts` (shared, no `server-only`, no `node:` imports): `parseAnswerLines(text: string): { text: string }[]` per design "Answer-line format": split on line breaks (both `\n` and `\r\n`), trim each line, collapse inner whitespace to one space, skip blank lines, keep every other character as text (`=` has no meaning), keep order and duplicates. Length and count limits are not its job (the schema enforces them on submit).
- New `src/components/create-room-form.tsx` (`"use client"`), exporting `CreateRoomForm` with an optional `initialPrompts?: CreateRoomRequest["prompts"]` prop (the extension point the design reserves for ready-made prompt packs; omitted -> one empty prompt):
  - Fields and initial state per design UI table: password, a timer `<select>` over `TIMER_OPTIONS` (default 60), and one empty prompt (a text input plus an accepted-answers textarea whose placeholder shows plain one-per-line answers, for example `New York` on one line and `California` on the next). No host-name field.
  - "Add prompt" appends an empty prompt and focuses its text input; it is disabled at `MAX_PROMPTS`. Each prompt has a "Remove" button, disabled while only one prompt remains.
  - On submit, build the `CreateRoomRequest` (`prompts[i].answers = parseAnswerLines(textarea text)`, so answers are plain `{ text }` objects and the request has no `hostName` or other extra key), validate it with `CreateRoomRequestSchema.safeParse` (from SCH-004, not a hand-rolled check), and on failure send nothing: show the failing field's error inline under that field (an over-long accepted answer or too many lines under that prompt's answers textarea; password, timer, prompt text under their own fields) and move focus to the first invalid field in tab order. Map the zod issue paths to fields; the error wording is the implementer's.
  - While the request is in flight the submit button is disabled and shows a busy label (a second submit cannot start a second request). On `ok`, call `saveSession(roomId, { role: "host", token: hostToken })` and then `router.push("/r/<roomId>")` (`useRouter` from `next/navigation`), in that order so the room page finds the session. On `ok: false`, show the error's message at the top of the form, keep every input as typed, and re-enable the button. The form handles an unknown or `network_error` code the same way (shows the message).
  - Keyboard per the design: Tab order password, timer, then per prompt text, answers, Remove; then Add prompt, then Create. Enter in a single-line input submits (use a real `<form>` with a submit button); Enter in a textarea inserts a newline; Escape does nothing. Controls are native elements with labels, so tests and screen readers find them by label.
  - No unmanaged state: the password and prompts live in the form's state only, and nothing is written to `localStorage` except through `saveSession`.
- Replace `src/app/page.tsx`: the starter content is removed (no `next/image`, no Vercel or Next.js template links) and the page renders a heading naming the game, a one-line explanation of the host's role (the host runs the game from their phone and is not a player), and `CreateRoomForm`. Styling is Tailwind and mobile-first (phone width first); the layout, colors, and wording are the implementer's.
- Edit `src/app/layout.tsx`: replace the placeholder `metadata` `title` and `description` with wording for "schools" (the party drinking game; README.md describes it). The wording must not mention Create Next App or "Generated by". Keep the fonts and the `LayoutProps<"/">` signature as they are.
- Delete `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`. Only the starter `page.tsx` references them (a search of `src/` and `README.md` at the base finds no other reference); `src/app/favicon.ico` stays.
- Colocated new tests in the default jsdom environment, using Testing Library (`@testing-library/react`, already installed; `@testing-library/user-event` is not installed and this ticket does not add it, so use `fireEvent`): `src/lib/game/parse-answer-lines.test.ts` (starts with `// @vitest-environment node`, per the design's rule for `src/lib/game/**`) and `src/components/create-room-form.test.tsx`. The form test replaces `next/navigation`'s `useRouter` and `@/lib/client/api`'s `createRoom` and `@/lib/client/session`'s `saveSession` with mocks; no real network or storage use is needed.
- Docs: `README.md` covers setup, `npm test`, and deploys and does not describe the home page, so no doc becomes untrue. Existing tests: the search found no test that depends on this change (the one existing test, `src/components/harness-fixture.test.tsx`, is unrelated).
- A test that imports `src/app/layout.tsx` (to read its `metadata` export) must `vi.mock("next/font/google")`, since the layout calls `Geist` and `Geist_Mono` at module load and those cannot run under vitest; alternatively the page-level test plus the build carry the metadata criterion.
- Risk is high because the result depends on the order of operations (PROJECT.md strongModelTriggers): validation before any request, `saveSession` before `router.push`, and at most one create request in flight (each request makes a room, which a revert cannot undo). Each of these has its own criterion below, and the payload must be built through `parseAnswerLines` and the schema rather than from raw textarea text.

**Out of scope:** the room page `src/app/r/[roomId]/page.tsx` and every `src/components/room/*` component (the `router.push` target is built later), route handlers, the service, any server module, `createRoom` and `saveSession` themselves (SCH-008), the schemas and limits (SCH-004), ready-made prompt packs (only the `initialPrompts` prop is added), a host name or any player-facing field, and a Playwright or other browser test harness (none exists).

## Diagrams

Single-component change outside the core control loop and no new cross-component edge beyond the design's existing create flow; no diagram required.

## Acceptance criteria

- [ ] `parseAnswerLines` table test (rows are inputs and expected outputs): blank lines and whitespace-only lines are skipped; leading, trailing, and inner runs of whitespace are trimmed or collapsed to one space; `\r\n` line endings behave like `\n`; a line holding `=` (for example `New York City = NYC`) is kept whole as one entry; duplicate lines are all kept in order; an empty string gives `[]`. It fails if `=` or another separator splits a line, if duplicates are dropped, or if order changes.
- [ ] A form test submits a valid form (password, a non-default timer, two prompts, one prompt's textarea holding several lines with a blank line and padding) and asserts the argument handed to the mocked `createRoom`: it equals the typed password, timer, and prompts, each answer is an object with only `text`, the whitespace-and-blank-line handling matches `parseAnswerLines`, and the request has no `hostName` key or any key beyond `password`, `timerSeconds`, and `prompts`. It fails if the textarea text is sent raw or if an extra field is sent.
- [ ] A form test asserts the initial state: one prompt, the timer select showing the design's default, no name field, and the Remove button disabled; after "Add prompt" there are two prompts and focus is on the new prompt's text input and Remove is enabled on both; after "Remove" on one prompt there is one again and its Remove is disabled. A test driven to `MAX_PROMPTS` prompts (the count taken from the limits constant, not a literal) shows "Add prompt" disabled. It fails if Remove is allowed on the last prompt, if focus does not move, or if the cap uses a hard-coded number.
- [ ] Inline validation: submitting with an empty password, with an empty prompt text, and with an accepted answer longer than `ANSWER_MAX_LEN` (input built from the constant) each sends nothing (mocked `createRoom` not called), shows an error text associated with the failing field (the answer-length error appears in that prompt's answers area, not elsewhere), and moves focus to the first invalid field in tab order; with two invalid fields, focus goes to the earlier one. It fails if a request is sent, if the error is shown at the wrong prompt or the form top only, or if focus stays put.
- [ ] Submit flow, success: with the mock resolving `ok: true` with a `roomId` and `hostToken`, `saveSession` is called with that `roomId` and `{ role: "host", token: <hostToken> }` and then the router mock is pushed `/r/<roomId>`; a test asserts the call order (session saved first). It fails if the push happens first, if the session carries the password or a `player` role, or if a different path is pushed.
- [ ] Submit flow, failure and busy state: while the mocked `createRoom` promise is pending the submit button is disabled and a second submit event sends no second request; after a resolved `ok: false` (a server code, for example `store_unavailable`, and a `network_error`) the error message is visible at the top of the form, every input still holds what was typed, the button is enabled again, and neither `saveSession` nor the router push was called. It fails if inputs are cleared, if the button stays disabled, or if a second request is sent while pending.
- [ ] `CreateRoomForm` given an `initialPrompts` prop renders those prompts (text and answers one per line) in place of the single empty prompt, and a submit then sends them; omitted, it renders one empty prompt.
- [ ] Neither the home page nor the layout metadata mentions "Create Next App" or "Generated by create next app", and the home page renders `CreateRoomForm` and no starter content: a test (or the metadata export read in a test) asserts the title and description strings do not contain "Create Next App", and `npm run build` passes with the home page prerendered (no request-data or `<Suspense>` error under `cacheComponents`). The five starter SVGs under `public/` no longer exist and nothing imports or references them (the typecheck and build pass; deleting them left no broken reference).
- [ ] (respec 1) `parse-answer-lines.ts` and `create-room-form.tsx` stay client-safe: `npm run build` passes with the home page importing the form (Next fails a client bundle that imports `server-only` or a `node:` module), and `src/lib/game/parse-answer-lines.test.ts` runs under `// @vitest-environment node` with no `server-only` stub or alias applied to it. The form imports `CreateRoomRequestSchema` and the limits from `src/lib/game/` and the client wrappers from `src/lib/client/` rather than redefining a limit, a schema rule, a URL, or the session key.
- [ ] `npm run lint && npx tsc --noEmit`, `npm run build`, and `npm test` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-22

- Underspecified: Risk was `standard` although the result depends on order of operations (validate before request, `saveSession` before push, one request in flight), a strongModelTriggers item; the client-safe import criterion rested on a reviewer reading the diff.
- Changed: Risk raised to high with the ordering rationale in Scope; the import criterion now rests on `npm run build` and the node-environment test with no `server-only` stub; Scope notes the `next/font/google` mock for a test that imports the layout; Depends on names SCH-004 alongside SCH-008.
- No branch work exists yet; nothing to keep or discard.

## Rework 1 - 2026-11-24 (review)

Findings (reports/SCH-011-review-6.md; tip 912e943; code correct):
- `src/components/create-room-form.test.tsx:78`: `expect(createRoomMock).toHaveBeenCalledTimes(1)` has no failing break in the implementer's mutation record.

### Required fixes
- [x] Keep the assertion. Run one break: add `void createRoom(parsed.data);` before the awaited call at `create-room-form.tsx:173`; the test must fail at line 78. Record it in the implementer report. No production change.
