# SCH-040: Add aliases to accepted answers, the fuzzy closeness functions, and the new prompt and entry limits

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M3
- **Priority**: high
- **Risk**: standard
- **Invariants**: One server-side matching function; Room password gates the room; Prompts stay hidden until played; No answer shown before the reveal
- **Unverified assumptions**: none
- **LOC estimate**: 150 (types 3, limits 3, schemas 10, `parseAnswerLines` 20, `formatAnswerLines` 5, `buildAnswerIndex` 10, `fuzzy.ts` 40, create form `toDrafts`/label/`describeIssue` 25; tests excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: M3 criterion M3.2 (`design/M3.md` Types, Schemas, Limits, Fuzzy, "Matching and the list format"); `plans/M3-20261127.md` outline A and Manager notes

## Context

An accepted entry today is a bare `{ text }`, so a host cannot say that "NYC" counts as "New York". This ticket makes an entry a name plus aliases, maps every form to the entry's group in the one server-side matcher, and adds the closeness functions that M3's submit correction and reveal suggestions (later tickets) build on, plus the owner's new limits (7 prompts per room, 250 entries per prompt).

## Scope

Grounded in `origin/main` (read at its tip). Use the design's names exactly.

- `src/lib/game/types.ts`: `AcceptedAnswer` becomes `{ text: string; aliases?: string[] }`. Absent or empty `aliases` means none (prompts stored before M3 have none).
- `src/lib/game/limits.ts`: `MAX_PROMPTS` 50 -> 7, `MAX_ACCEPTED_PER_PROMPT` 100 -> 250, add `MAX_ALIASES_PER_ENTRY` = 5. No other M3 limit is added here.
- `src/lib/game/schemas.ts`: export `AcceptedAnswerSchema` as in the design (name and each alias: trimmed, non-empty, at most `ANSWER_MAX_LEN`, and no `|`; `aliases` optional, at most `MAX_ALIASES_PER_ENTRY`). `PromptSchema.answers` uses it (replacing the inline `{ text }` object). A `|` or an over-cap alias list fails `invalid_request` with the issue on that entry's path.
- `src/lib/game/parse-answer-lines.ts` (shared, no `server-only`): `parseAnswerLines` splits on newlines, then each line on `|`, per the design's List text format and its Behavior-rules rows (empty parts dropped, first remaining part is the name, `aliases` omitted when none, aliases kept as typed even when equal to the name or each other, more than `MAX_ALIASES_PER_ENTRY` kept for the schema to reject). The doc comment on `parseAnswerLines` ("no other character separates entries") becomes untrue with `|` and is rewritten with the parser change. Add `formatAnswerLines(answers)`, its inverse (`[text, ...aliases].join(" | ")` per entry, joined by `\n`).
- `src/lib/game/match.ts`: `buildAnswerIndex` maps each entry's normalized `text`, then each normalized alias, to the entry index, in entry order; empty normalized forms are skipped; the lowest entry index wins for a form that appears under two entries (as a name or an alias). `answerKey` and `computeReveal` need no logic change: a listed form gives `a:<entry index>`. The `AnswerIndex` doc comment describes names only and becomes untrue.
- `src/lib/game/fuzzy.ts` (new, `import "server-only"` first): `editDistance`, `maxEdits`, `isClose` exactly as in the design's Fuzzy section (inputs are `normalizeAnswer` keys; optimal-string-alignment distance with adjacent swap).
- `src/lib/game/server-only-boundary.test.ts`: add `src/lib/game/fuzzy` to `SERVER_ONLY_MODULES`.
- `src/components/create-room-form.tsx`:
  - `toDrafts` fills each card's answers text with `formatAnswerLines`, so an initial prompt with aliases round-trips through `parseAnswerLines`.
  - The answers label drops the stale "not used yet in this version" and says one entry per line with aliases separated by `|` (wording yours; design leaves it to the ticket).
  - `describeIssue` today maps every `answers[j]` issue to the entry-length message. It must tell apart an entry or alias that is too long, a `|` in a form (the form cannot produce one, since the parser splits on it, but the mapping must not show the wrong text), and too many aliases on one entry. The alias messages name the entry (its name), since one field covers the whole textarea.
  - The shared field error `<p>` (`errorText`) uses `wrap-anywhere` (`overflow-wrap: anywhere`), not `break-all`: `break-all` (`word-break: break-all`) splits ordinary words in every form error, while `wrap-anywhere` breaks only a token too long for the line (review 8, measured in Chromium at 375 and 1280 px).
  - The Add prompt cap and the entry-count message read `MAX_PROMPTS` and `MAX_ACCEPTED_PER_PROMPT`, so they follow the new values with no further code; keep them reading the constants.
- Tests (examples marked; the implementer lists every test it edits):
  - Tests that pin the old limits or the old payload shape follow the rule: a test of the changed behavior gets the new expected value; any other test keeps its value. Examples: `src/lib/game/schemas.test.ts` rows "prompts at/one past the limit" and "accepted answers at/one past the limit" (they use the constants, so they follow); `src/components/create-room-form.test.tsx` (`answersLabel` helper, the "is labeled optional and not used yet" test, the payload test whose key-list assertion `["text"]` still holds because `aliases` is omitted when empty, "disables Add prompt at `MAX_PROMPTS`"); `src/lib/game/parse-answer-lines.test.ts` (the row "other separators kept as text" contains `|` and now splits).
  - Searched `src/app/api/rooms/api.test.ts`, `src/lib/game/service.test.ts`, `src/lib/store/*`, `e2e/`: no test reads the limits or the `{ text }`-only shape in a way the change alters.
  - New: parser table rows, `match.test.ts` alias rows, `schemas.test.ts` rows, new `fuzzy.test.ts`, a create-form payload test with aliases.
- Docs: no README or doc names the list format, the limits, or the "not used yet" label (searched `README.md` and `src/`; only the form and its test do). `design/M3.md` already states the new values.

**Out of scope:** submit correction and `suggestEntry`, reveal merge suggestions, drafting, the Draft answers button and collapsed cards in the form, `MAX_ROOM_ANSWER_CHARS` and `MAX_DRAFTS_PER_ROOM` (dropped from the design), any other M3 limit, `server-only-boundary.test.ts` entries other than `fuzzy`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `parseAnswerLines` turns `"New York | NYC | NY\nOhio"` into `[{text:"New York",aliases:["NYC","NY"]},{text:"Ohio"}]`; an entry with no alias has no `aliases` key; `" | NYC"` gives `{text:"NYC"}`; `"A | | B"` gives `{text:"A",aliases:["B"]}`; a line with no non-empty part is dropped; CRLF behaves like LF; a name or alias equal to another form is kept.
- [ ] `formatAnswerLines(parseAnswerLines(x))` re-parses to the same entries for every case in the parser table, and a test fails if `formatAnswerLines` joins with anything other than ` | ` per entry and `\n` between entries.
- [ ] With a prompt whose entry 0 is `New York` with alias `NYC`, `computeReveal` puts one answer `New York` and one answer `nyc` in the same group (same `a:0` key), and both are schooled; an alias and an unrelated unlisted answer do not group.
- [ ] When one normalized form appears under two entries (entry 0 alias `NY`, entry 5 name `NY`), `buildAnswerIndex` and `answerKey` give it entry 0, in both orders of name and alias; a test fails if the later entry wins.
- [ ] An alias that normalizes to empty (for example `?!`) is skipped; a prompt with no `aliases` anywhere and a prompt stored without the key group exactly as before.
- [ ] `CreateRoomRequestSchema` accepts an entry with aliases and carries the aliases through the parse (not stripped), rejects a `|` in a name and in an alias, rejects an alias longer than `ANSWER_MAX_LEN`, rejects an empty alias, accepts exactly `MAX_ALIASES_PER_ENTRY` aliases and rejects one more.
- [ ] (respec 1) A room at `MAX_PROMPTS` prompts is accepted and one more is rejected; a prompt at `MAX_ACCEPTED_PER_PROMPT` entries is accepted and one more is rejected; the boundary rows are built from the constants. One named test asserts `MAX_PROMPTS`, `MAX_ACCEPTED_PER_PROMPT` and `MAX_ALIASES_PER_ENTRY` equal the design values (7, 250, 5); it fails if any is changed.
- [ ] `fuzzy.ts` test table: `krillion`/`krillin` is close; `newyrok`/`newyork` is close (swap); `cat`/`bat` is not close (shorter key under 4 characters); `ohio`/`iowa` is not close; equal keys are not close; two keys whose shorter length is 8 or more are close at distance 2 and not at 3; a key of shorter length 4 to 7 is close at distance 1 and not at 2. A mutation that makes the swap cost 2, drops the `a !== b` check, or shifts a length threshold by one fails a row.
- [ ] `server-only-boundary.test.ts` lists `src/lib/game/fuzzy`, and removing `import "server-only"` from `fuzzy.ts` fails the test.
- [ ] The create form: an initial prompt with aliases shows them as `Name | alias` lines in the textarea; typing `New York | NYC` sends `{text:"New York",aliases:["NYC"]}`; a line without `|` sends an entry with no `aliases` key; the answers label no longer says "not used yet" and mentions the `|` separator.
- [ ] The create form shows, on that prompt's answers field, a message that names the entry for a line with more aliases than allowed, and a different message for an alias or name over `ANSWER_MAX_LEN`; the entry-count message still shows for too many entries; "Add prompt" is disabled once the form holds the maximum number of prompts (read from `MAX_PROMPTS`).
- [ ] (respec 1) Every test that builds the maximum number of prompts, entries or aliases takes it from the limit constants, so a later tuning of a limit changes no test except the one named test that pins the design values.
- [ ] Pre-existing tests keep their assertions except where the rule in Scope changes them, and the implementer's report lists each edited test.
- [ ] `npm run lint`, `npm run typecheck` (as `commands.lint`), `npm test`, and `npm run build` pass.
- [ ] (respec 2) A field error that quotes a long unbroken entry name (over `ANSWER_MAX_LEN` characters, no spaces) wraps inside the form with no horizontal scroll at 375 px, and ordinary words in any field error are never split mid-word at 375 or 1280 px: the field error `<p>` carries `wrap-anywhere` and not `break-all`. The create-form test of the too-long message asserts the error paragraph's class contains `wrap-anywhere` and does not contain `break-all`; the implementer records the break "class removed from the error `<p>`", which fails that assertion after the exact-string checks pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-27

- Underspecified: the limit-boundary criterion pinned literals while another said no test changes on tuning; the stale `parseAnswerLines` doc comment was not in Scope.
- Changed: boundary rows come from the constants, with one named test pinning the design values (7, 250, 5); the doc comment is in Scope.
- Stands: all other scope and criteria are unchanged; no branch work existed yet.

## Rework 1 - 2026-11-27 (review)

Review report: `reports/SCH-040-review-6.md` (REQUEST CHANGES at 3cdebd4a008a3ec16f722f7351a4596619f68009). No earlier gate passed this task.

Findings:
- `src/components/create-room-form.tsx:205` (message at `:49`): the too-long message quotes the entry name in full; an 81+-character name with no spaces makes the page 632 px wide at 375 px.
- `src/lib/game/parse-answer-lines.test.ts:28-31`: the "more aliases than the limit" row builds its list from the literal 1..7, not from `MAX_ALIASES_PER_ENTRY`.
- `src/lib/game/parse-answer-lines.test.ts:52-55`: no recorded break fails the round-trip rows without aliases; the empty-string row can never fail.
- `src/lib/game/schemas.test.ts:57`: the valid "entry with aliases" row passes at the base (zod strips unknown keys) and no break fails it.
- `src/components/create-room-form.test.tsx:112`: no recorded break reaches the keys assertion past the preceding `toEqual`.
- `src/components/create-room-form.test.tsx:239`: the only recorded break for `not.toContain("Ohio")` fails first on `:238`.
- `src/components/create-room-form.test.tsx:244-257`: `:255`/`:256` cannot fail on their own and `:254` has no break of its own.

Required fixes:
- [ ] Add `break-all` (or `wrap-anywhere`) to the field error `<p>` in `create-room-form.tsx` so a long unbroken name wraps; cover it with a test or the review's 375 px check (criterion tagged rework 1).
- [ ] Build the over-limit alias row in `parse-answer-lines.test.ts` from `MAX_ALIASES_PER_ENTRY + 1`.
- [ ] Drop the empty-string round-trip row; record two breaks that fail the no-alias round-trip rows: entries joined with `" | "`, and `answers.slice(1)`.
- [ ] Delete the valid "entry with aliases" row at `schemas.test.ts:57` (the carry-through test covers it).
- [ ] Record the break `aliases: undefined` for the keys assertion at `create-room-form.test.tsx:112`.
- [ ] Record a break for `not.toContain("Ohio")` at `create-room-form.test.tsx:239` that names every entry.
- [ ] Replace `:254`-`:256` with exact-string checks and drop `tooMany` and its `cleanup()`: `expect(longAlias).toBe(`Each accepted answer and alias must be at most ${ANSWER_MAX_LEN} characters ("New York").`)` and `expect(longName).toBe(`Each accepted answer and alias must be at most ${ANSWER_MAX_LEN} characters ("${"x".repeat(ANSWER_MAX_LEN + 1)}").`)`; record the breaks the review report lists for each.

## Re-spec 2 - 2026-11-27

- Underspecified: the (rework 1) criterion allowed `break-all` or `wrap-anywhere`; review 8 found in Chromium that `break-all` on the shared field error `<p>` splits ordinary words in every form error at 375 and 1280 px.
- Changed: Scope and the (respec 2) criterion require `wrap-anywhere` and forbid `break-all` on that `<p>`. The one fix on the existing branch: in `src/components/create-room-form.tsx` `errorText`, replace `break-all` with `wrap-anywhere`; in `src/components/create-room-form.test.tsx` "shows a different message for an alias or name that is too long", assert the class contains `wrap-anywhere` and does not contain `break-all`; record the break "class removed from the error `<p>`".
- Stands: everything else on `sch-040-aliases-and-fuzzy-closeness` at 03e0a2f passed review 8 and stays as is.
