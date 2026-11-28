# SCH-040 review (6)

- Branch `sch-040-aliases-and-fuzzy-closeness`, tip `3cdebd4a008a3ec16f722f7351a4596619f68009`, base `origin/main` (8f6681c). Full review, first pass.
- Verdict: **REQUEST CHANGES**

The production code is correct against the design and the ticket. It matches `design/M3.md` Schemas, Limits, List text format, Fuzzy and the `buildAnswerIndex` rules exactly, and lint, typecheck and the unit tests pass. The blocking findings are one UI overflow in the new message that names the entry, a literal-built limit row, and gaps in the mutation record.

## Blocking findings

1. `src/components/create-room-form.tsx:205` (the error `<p>`), with the message from `:49`. Category: correctness.
   - What: the new too-long message quotes the entry name in full. When a name over `ANSWER_MAX_LEN` has no spaces (e.g. 81 `x`), the error paragraph cannot wrap. At 375 px it widens the prompt card and gives the page a horizontal scroll: `document.scrollWidth` is 632 against a viewport of 375.
   - Evidence: UI inspection, input `xxx…x (81) | NYC`, screenshot `long-error-375.png`. At 1280 px there is no overflow.
   - Why it matters: the whole form scrolls sideways on a phone, and the message clips past the card edge.
   - Direction: let the error paragraph wrap long tokens. Add `break-all` (the repo already uses it for an unbreakable token at `src/components/room/lobby-view.tsx:57`) or `wrap-anywhere` to the `errorText` `<p>` class. The textarea already wraps the same token mid-token, so the message then matches it. Re-run at 375 px and confirm `document.documentElement.scrollWidth <= 375`.

2. `src/lib/game/parse-answer-lines.test.ts:28-31` (row "more aliases than the limit kept for the schema to reject"). Category: contract (criterion "(respec 1) Every test that builds the maximum number of … aliases takes it from the limit constants").
   - What: the row builds its over-limit list from the literal `1 … 7`.
   - Why it matters: if `MAX_ALIASES_PER_ENTRY` is tuned to 7 or more, the row still passes but no longer holds more aliases than the limit, so its name claims a check it does not make.
   - Direction: import `MAX_ALIASES_PER_ENTRY` and build the input as `["A", ...aliases].join(" | ")`, with `aliases = Array.from({ length: MAX_ALIASES_PER_ENTRY + 1 }, (_, i) => String(i + 1))`. Expect `{ text: "A", aliases }`. The recorded "alias dedupe and cap 5" break should still fail it; re-record it against the changed row.

3. `src/lib/game/parse-answer-lines.test.ts:52-55` ("is undone by parseAnswerLines" round-trip rows). Category: test.
   - What: no recorded break fails the round-trip rows that have no aliases. These are: empty string, design sample, whitespace-only, edges trimmed, inner whitespace, CRLF, `=`, other separators, duplicates, empty first part, trailing separator, and line of only separators.
     - The recorded format breaks are separator `|`, ` |`, `\r\n` and "aliases dropped". The first three still round-trip, because the parser trims parts and accepts CRLF; only the explicit join test at `:44-49` catches them. "Aliases dropped" fails only the alias rows.
     - The "empty string" row cannot fail: any `formatAnswerLines([])` output that parses to `[]` passes it.
   - Why it matters: most of the criterion's "for every case" coverage is unproven.
   - Direction:
     - Run the round trip over `cases.filter(([, , expected]) => expected.length > 0)`. The empty input has no entry to format.
     - Record breaks that fail each remaining row:
       - Entries joined with `" | "` instead of `"\n"`. Multi-entry rows fail: design sample `"New York\nCalifornia"` re-parses to one entry `{text:"New York",aliases:["California"]}`.
       - `answers.slice(1)` (first entry skipped). Single-entry rows fail: "edges trimmed" goes from `[{text:"New York"}]` to `[]`.

4. `src/lib/game/schemas.test.ts:57` (row "entry with aliases", expected valid). Category: test.
   - What: the row passes at the base, where zod strips the unknown `aliases` key, and no recorded break fails it.
   - Why it matters: the realistic wrong implementation (aliases left out of `PromptSchema`) passes it.
   - Direction: delete the row. Acceptance with aliases is already proven by "carries aliases through the parse, trimmed" (`:92`): `parse` throws on rejection, and `toEqual` fails on a strip.

5. `src/components/create-room-form.test.tsx:112` (`Object.keys(...answers[1])` is `["text"]` in "sends aliases after | and no aliases key for a line without |"). Category: test.
   - What: no recorded break reaches this assertion past the `toEqual` at `:108`.
   - Why it matters: it is the only proof of the criterion "a line without `|` sends an entry with no `aliases` key" in the form.
   - Direction: record the break `parseAnswerLines` returning `{ text: name, aliases: aliases.length > 0 ? aliases : undefined }`.
     - `toEqual` at `:108` ignores the undefined key and passes.
     - zod keeps a present optional key (checked: `Object.keys(z.object({text, aliases: optional}).parse({text:"a", aliases: undefined}))` is `["text","aliases"]`), so `:112` fails: before `["text"]`, after `["text","aliases"]`.
     - If it does not fail, the assertion goes.

6. `src/components/create-room-form.test.tsx:239` (`expect(message).not.toContain("Ohio")`). Category: test.
   - What: the only recorded break for this test ("message names first entry") fails first on `:238` (`toContain("New York")`).
   - Direction: record a break that names every entry, e.g. `name = parseAnswerLines(answersText).map((e) => e.text).join(", ")` in `describeAnswerIssue`. Then `:238` passes and `:239` fails, because the message contains both "New York" and "Ohio".

7. `src/components/create-room-form.test.tsx:244-257` ("shows a different message for an alias or name that is too long"). Category: test.
   - What:
     - `:255` `not.toBe(tooMany)` and `:256` `not.toMatch(/aliases\./)` cannot fail on their own. Any message that passes `:253` contains "80 characters", and `tooMany` names `A` while `longAlias` names `New York`, so the two differ whenever the entry is named.
     - `:254` (`longName`) has no recorded break of its own: the recorded "too-long message replaced by the alias-count message" fails first on `:253`.
   - Direction: assert the exact messages and drop `tooMany`, its `cleanup()`, `:255` and `:256`:
     ```ts
     expect(longAlias).toBe(`Each accepted answer and alias must be at most ${ANSWER_MAX_LEN} characters ("New York").`);
     expect(longName).toBe(`Each accepted answer and alias must be at most ${ANSWER_MAX_LEN} characters ("${"x".repeat(ANSWER_MAX_LEN + 1)}").`);
     ```
     Breaks to record:
     - For `longAlias`: the too-long branch replaced by the alias-count message at `create-room-form.tsx:49`. Before: `Each … characters ("New York").`; after: `"New York" can have at most 5 aliases.`
     - For `longName`: a break that touches only name-path issues, e.g. `if (entryKey === "text") return \`At most ${MAX_ACCEPTED_PER_PROMPT} accepted answers per prompt.\`` before `:46`. Run it with the `longAlias` line first so `longAlias` still passes.

## Spec gaps

None. Finding 3 drops the empty-input row from the round trip; the ticket's "every case in the parser table" cannot be met for that row by any test that can fail.

## Acceptance criteria

| Criterion | Verdict | Evidence |
|---|---|---|
| `parseAnswerLines` cases (sample, no `aliases` key, `" \| NYC"`, `"A \| \| B"`, empty line dropped, CRLF, duplicates kept) | pass | `parse-answer-lines.ts:9-15`; rows at `parse-answer-lines.test.ts:6-32`, `:39-41` |
| `formatAnswerLines` round trip, plus a test failing on a wrong separator | pass (code); test coverage blocked by finding 3 | `:17-21`; explicit join test `:44-49` |
| Alias groups with its name, both schooled; alias vs unrelated unlisted answer do not group | pass | `match.ts:19-28`; `match.test.ts` "aliases" describe |
| One form under two entries gives entry 0, in both orders | pass | first-wins `!index.has`; `buildAnswerIndex aliases` rows and the `answerKey` table |
| Alias normalizing to empty skipped; alias-less and keyless prompts group as before | pass | `normalized !== ""`; the `?!` row; "groups prompts without aliases as before" |
| Schema: aliases accepted and carried, `\|` in name or alias rejected, alias too long, empty alias, exactly max vs one more | pass | `schemas.ts:17-22`; rows `:57-66`, carry test, path table |
| (respec 1) prompt and entry boundaries from constants; named test pins 7, 250, 5 | pass | `schemas.test.ts` rows; `describe("limits")` |
| `fuzzy.ts` table and mutations | pass | `fuzzy.ts` matches the design formula; the table rows each have a recorded break |
| boundary test lists `fuzzy`; removing the import fails | pass | `server-only-boundary.test.ts:14`; recorded break |
| Form: initial aliases shown as `Name \| alias`; `New York \| NYC` payload; no `aliases` key without `\|`; label | pass (code); keys assertion blocked by finding 5 | `toDrafts` uses `formatAnswerLines`; inspection shows the label text |
| Form messages: alias-count message names the entry; distinct too-long message; entry-count message; Add prompt cap | pass (code); see findings 1, 6, 7 | inspection: `"New York" can have at most 5 aliases.` and `Each accepted answer and alias must be at most 80 characters ("New York").` |
| (respec 1) tests build maxima from constants | **fail** | finding 2 |
| Pre-existing tests keep assertions except by the rule; edited tests listed | pass | label test and parser table changed under "test of changed behavior"; listed in implementer report 5 |
| lint, typecheck, test, build pass | pass (lint, typecheck, changed test files run here; build per implementer record) | `npm run lint && npm run typecheck` clean; `vitest run src/lib/game src/components/create-room-form.test.tsx`: 15 files, 731 tests passed |
| No INVARIANTS.md regressions | pass | see below |

## Invariants touched

- **One server-side matching function: holds.** Aliases reach sameness only through `buildAnswerIndex`/`answerKey` in server-only `match.ts`. The form's `describeAnswerIssue` re-parses the text only to find an entry name for a message; it compares no answers. `fuzzy.ts` is server-only, listed in the boundary test, and imported by no client.
- **Prompts stay hidden until played: holds.** The accepted lists, now with aliases, flow only through the host's create request into the store. No view or payload changed; `rules.ts`/`buildRoomView` are untouched.
- **Room password gates the room: holds.** No route or service change.
- **No answer shown before the reveal: holds.** No room view changed.
- spec-checklist: names match CONTEXT/design (`AcceptedAnswerSchema`, `MAX_ALIASES_PER_ENTRY`, `formatAnswerLines`, `editDistance`/`maxEdits`/`isClose`). No out-of-scope work (no `suggestEntry`, drafting or suggestions). No invented constants: 7, 250 and 5 come from the design.

## Bot reconciliation

`REPO.md` has no `reviewBot` block; skipped.

## UI inspection

Served the task checkout with `npm run dev` on port 3417 (loaded via `localhost`; `127.0.0.1` is blocked by Next's dev-origin check, so the page never hydrated). Used the cached chromium headless shell 1248, because the installed Playwright expects 1255, which is not downloaded. Loaded `/` at 375 and 1280 px in three states:

1. Initial: label reads "Prompt 1 accepted answers, one per line (optional); separate aliases with |". No overflow, no mid-word wraps, no overlaps.
2. `Ohio\nNew York | a1 … a6` submitted: the error reads `"New York" can have at most 5 aliases.` Clean at both widths.
3. Too long:
   - Alias too long (`New York | x*81`): `Each accepted answer and alias must be at most 80 characters ("New York").` Clean at both widths.
   - Name too long (`x*81 | NYC`): document horizontal scroll 632 px at 375 (finding 1); clean at 1280.

Screenshots were read for each view and each flagged state. The server was stopped and the port freed.

## Non-blocking notes

- `describeAnswerIssue`'s `|` branch (`create-room-form.tsx:52`) is unreachable from the form, as the implementer notes, and untested. It also catches any future `custom` issue on an answer path.
- `match.test.ts`: the `Array.from({ length: 4 }, …filler)` builder repeats three times across the alias rows. A small `withFillers(first, last)` helper would read better.
- Item checks I did not flag, because a recorded break plausibly reaches them first: `create-room-form.test.tsx:236` (`createRoomMock` not called; the recorded schema breaks were listed under `schemas.ts`). The implementer should confirm it was run against the form test.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD` (13 files), against design M3 sections Modules, Schemas, Limits, List text format, Fuzzy and the `buildAnswerIndex`/`parseAnswerLines` rule rows, plus the exemplar `src/lib/game/service.test.ts` style and `room-view-fixture.ts` (not used; not needed).
- Ran `npm run lint`, `npm run typecheck`, and vitest on `src/lib/game` and the create-form test in a scratch checkout. Ran no acceptance tests.
- REPO.md checklist "Every diff": no Next.js API use. The only `"use client"` file changed, `create-room-form.tsx`, imports only shared modules (`parse-answer-lines`, `limits`, `schemas`). "App UI" does not apply (no `src/app/**` change). "Shared code" has no `next.config.ts` change.
- LESSONS.md has no entries. No LSP tool was available.
