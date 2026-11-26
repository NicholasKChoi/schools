# SCH-023 review 11

Verdict: **NEEDS_SPEC**. There are also blocking `test` findings for the implementer, listed below.

Scratch: review-sch-023-fun-phrase-per-schooled-group at 6c84668 (two commits on origin/main). Full review: this is the first review of the branch. Diff: `git diff origin/main...HEAD`, 10 files, +356/-15.

## Spec gaps (NEEDS_SPEC)

1. **The ticket is typed Chore, but it changes what the owner sees, and it requires a change to a pre-existing assertion.** Both break the Chore contract.
   - Owner-visible change: `src/components/room/reveal-view.tsx:49-53` adds a phrase paragraph to every schooled section of the reveal. The whole purpose of the ticket (Context: "The owner wants each schooled group on the reveal to carry a light-hearted phrase") is a change the owner sees.
   - Assertion change: in `src/lib/game/match.test.ts:198-199`, the pre-existing `toEqual` in "returns the round index and only RevealEntry fields..." now expects `phrase`. Scope's rule for existing tests allows that edit, but the Chore type does not.
   - Why it matters: acceptance-test does not run on a Chore. The new reveal UI and the service behavior would ship with no acceptance-test pass.
   - What the spec must decide: retype the ticket as a Feature, keep the criteria as written, and let acceptance-test run. The ticket author or manager decides this through a re-spec. The owner already asked for the feature (BACKLOG source, design/M2.md M2.1).
   - The code itself is correct against the criteria (see below), so the branch should be kept.

## Blocking findings

These are for the implementer, and apply whatever the re-spec decides. Each is a missing entry in the mutation record for an item the implementer added. I ran no mutations.

- `src/lib/game/match.test.ts:294` - test - **"is identical across calls"** has no failing break in `SCH-023-implementer-10.md` Mutation checks. The match.ts breaks name only the pinned-entry, phrase, leak, and derived-text tests.
  - Direction: record a break that fails this test. For example, make `pickPhrase` in `phrases.ts:55` return `list[Math.floor(Math.random() * list.length)]` and run `match.test.ts`. If no break fails it, delete the test, since `phrases.test.ts` determinism already covers the pick.
- `src/lib/game/match.test.ts:298` - test - **"differs between rooms and between rounds for some input"** has no recorded break.
  - The "fixed room id \"\"" break in `match.ts` is recorded only against "[both]", meaning the pinned-entry and phrase tests.
  - No break drops the round index in `match.ts`. The phrases.ts round-index break was run only against `phrases.test.ts`.
  - Direction: record two breaks against `match.test.ts`: `phraseSeed("", input.roundIndex, group)` at `match.ts:95`, and `phraseSeed(input.roomId, 0, group)` at the same line.
- `src/lib/game/phrases.test.ts:79` - test - **"rejects an empty list"** has no recorded break.
  - Direction: delete the `if (list.length === 0) throw` line at `phrases.ts:54`, then record the failure (`list[NaN]` returns `undefined`, so `toThrow` fails).
- `src/lib/game/phrases.test.ts:10-22` - test - the `describe.each` over two lists makes 2 x ("has several entries" + 3 leak rows) = 8 items. The record covers only some of them:
  - It lists "blank entry, duplicate entry, "K2" entry in REJECTED, "Lhotse" entry, "a:0" entry, single-entry REJECTED list".
  - It does not say which list the blank, duplicate, Lhotse, and a:0 breaks went into.
  - It has no break for the `SCHOOLED_PHRASES` K2 row or for a single-entry `SCHOOLED_PHRASES`.
  - Direction: record one break per row and per list, naming the list. For example, append "K2 base camp" to `SCHOOLED_PHRASES` and run the "SCHOOLED_PHRASES > has no entry containing K2" row.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Deterministic, no `Math.random` or `Date.now`; `pickPhrase` returns a member of whichever list is passed | pass | `phrases.ts:44-56` (FNV-1a, no clock); `phrases.test.ts:56-71` throwing spies, three lists including `["only","two"]`; breaks recorded |
| 2 | Seed is unambiguous, including the markers | pass | `phraseSeed` = `JSON.stringify([roomId, roundIndex, group])`; `phrases.test.ts:24-45` checks pairwise distinctness; bare-concatenation and marker-equality breaks recorded |
| 3 | Pick depends on room, round, and group | pass | `phrases.test.ts:73-81`, 40-sample rows; drop-part breaks recorded per row |
| 4 | Same phrase per group, including the no-answer run; none on an unschooled entry | pass | `match.ts:82-107`; `match.test.ts:279-291` uses 2 schooled groups, 1 unschooled, 2 no-answer; per-entry-seed break recorded |
| 5 | Both lists: more than one entry, non-blank, unique, no leak strings | pass (code); record incomplete | Lists at `phrases.ts:3-27` hold 12 and 8 entries, all clean; see the finding on per-row breaks |
| 6 | Phrase module is server-only and in the boundary test | pass | `phrases.ts:1`; `server-only-boundary.test.ts:9,82-87`; both breaks recorded |
| 7 | `storeReveal` passes the real room id | pass | `service.ts:282`; `service.test.ts:842-855` first asserts the precondition that the two ids give different phrases; fixed-id break recorded |
| 8 | Every viewer gets the same phrase on every poll | pass | `service.test.ts:857-867`, host and players over 5 reads, with no further `listAnswers` call; re-read break recorded |
| 9 | `RevealView` shows the phrase once in its own section, not in an unschooled row | pass | `reveal-view.tsx:49-53`; `reveal-view.test.tsx:98-122` uses off-list phrases and gives unschooled rows a stray phrase; breaks recorded |
| 10 | A stored reveal without a phrase renders with no text and no placeholder | pass | Rendering is guarded by `!== undefined`; `reveal-view.test.tsx:124-129`; placeholder break recorded |
| 11 | Matching, groups, `schooled`, headings, and order unchanged | pass | `match.ts` adds only phrase assignment; old rows unchanged apart from `roomId`; 510 game and room tests pass in the scratch |
| 12 | Phrase is never derived from the answers | pass | `match.test.ts:306-322`; heading and answer-derived breaks recorded |
| 13 | Serialized reveal holds no key and no accepted-answer text | pass | `match.test.ts:324-341` (matched `a:0` precondition asserted); break recorded |
| 14 | No INVARIANTS regressions | pass | See below |

Pre-existing test edits:
- `match.test.ts`: every edit is adding `roomId`, plus the pinned `toEqual`. Scope's rule for existing tests allows these. The Chore conflict is covered under Spec gaps.
- `service.test.ts`: `expectedReveal` gains a parameter, and a hoisted `./auth` mock that serves queued ids. No other test queues ids. No existing assertion changed.
- `server-only-boundary.test.ts`: a rename the ticket allows. No assertion changed.

## Invariants

All four hold:
- **No answer shown before the reveal**: holds. The phrase is set only inside `computeReveal`, which runs only in `storeReveal` at close. `RevealView` renders only when `reveal` is non-null.
- **One server-side matching function**: holds. Matching is untouched. The client imports only types (`reveal-view.tsx:3-4`) and never compares answers.
- **Room password gates the room**: holds. No route or auth change.
- **Prompts stay hidden until played**: holds. Phrases are list constants. The leak test pins that no accepted-answer text or key appears.

## Checklist and contract

- **Names**: `phraseSeed(roomId, roundIndex, group | "none" | "rejected")`, `pickPhrase(seed, list)`, `SCHOOLED_PHRASES`, and `REJECTED_PHRASES` match the `design/M2.md` Modules row. The phrase module is listed in the boundary test, as the M2 Layouts section requires. `RevealEntry.phrase` is optional, as specified.
- **Scope**: nothing out of scope is implemented. `REJECTED_PHRASES` is defined but unused, as the ticket directs. No invented constant answers an open question.
- **Doc claims**:
  - `types.ts:85-90` is true against `match.ts:92-107` and `reveal-view.tsx:49-53`.
  - The `phraseSeed` doc (`phrases.ts:29-32`) is true of `JSON.stringify`: numbers serialize unquoted and the markers serialize quoted.
- **Every diff**:
  - No Next.js API use changed.
  - No new request-data read.
  - `reveal-view.tsx` ("use client") imports only types and `./host-controls`. It reaches nothing server-only.
- **App UI**: the phrase is created on the server (`computeReveal`), stored once (`putReveal`), returned by the view, and rendered by `RevealView`. The server owns it. No answer normalization was added.
- **Shared code**: no `next.config.ts` change.

## Linter

`npm run lint && npm run typecheck` in the scratch: clean, no issues.

## Review bot

Skipped: `REPO.md` has no `reviewBot` block.

## Conventions

These all match their siblings:
- `phrases.ts` starts with `import "server-only"` like `match.ts:1` and `normalize.ts`.
- The thrown-error message shape `pickPhrase: the list is empty` matches `service.ts:276` (`storeReveal: the doc has no round`).
- Imports from tests use relative paths, like the siblings in `src/lib/game/*.test.ts`.
- `phrases.test.ts` uses `describe.each` and `it.each` tables. That matches `match.test.ts` (`it.each` table at :20-133) and `server-only-boundary.test.ts`.
- The reveal-view test reuses the file's `renderReveal`, `makeView`, and `sectionNames` helpers.

No `exemplars`, no LESSONS entries, and no REVIEW.md.

## Correctness

No defects found:
- **Hash**: `hash ^= code` yields int32, then `Math.imul(...) >>> 0` makes it unsigned, so `% list.length` is never negative and the index is in range.
- **Per-group cache**: the `phrases` map only saves recomputation. Its miss path gives the same string (the implementer noted this as an equivalent mutant).
- **Concurrency**: concurrent `storeReveal` calls compute identical phrases, and the reveal stays set-once.

## UI inspection

Did not run: Playwright is not installed in the task checkout (no `node_modules/playwright` or `@playwright/test`). Judged from the code instead:
- The phrase is a `text-sm italic` `<p>` in the section's `flex flex-col`.
- No ancestor has `overflow-hidden`, fixed width, or `break-all`, so short list phrases (at most 37 chars) wrap at word boundaries.
- It sits between the h3 and "Schooled!", visibly secondary to the heading.

## Non-blocking notes

- The ticket Scope says SCH-022 is "not yet integrated". It is in the base (5f633a8). This does not affect the phrase field.
- `match.test.ts:306` ("is never text derived from the group's answers") loops 12 rounds without asserting how many distinct phrases it saw. The fixed raw strings make this harmless.

## Coverage

- **Reviewed in full**: `phrases.ts`, `phrases.test.ts`, `match.ts`, `match.test.ts` (diff plus context), `service.ts` `storeReveal`, `service.test.ts` diff, `types.ts`, `reveal-view.tsx`, `reveal-view.test.tsx`, `server-only-boundary.test.ts`, and `eslint.config.mjs`.
- **Ran**: `npx vitest run src/lib/game src/components/room` passed (20 files, 510 tests). Lint and typecheck are clean.
- **Not run**: no acceptance or browser tests (no harness), and no UI inspection (no Playwright).
- `room-screen.test.tsx` was not changed and needs no change.
