# SCH-063 review 8

- Branch `sch-063-report-card`, tip `1be48244d5bb6e4675b3e7b7ac96d3f375684ead` (unchanged since review 6), base `origin/main` (`0200609`, which is also the merge base). This is a full gate after rework 1. Rework 1 changed only the mutation records (implementer report 7), and no code changed.
- Scratch: `worktrees/review-sch-063-report-card`, provisioned with `npm ci`. The UI inspection served the task checkout.

## Blocking findings

None.

### Mutation record

- `mutation-items.sh` over `origin/main` printed `at 1be48244d5bb6e4675b3e7b7ac96d3f375684ead 38da5932c630afca`. That equals the hash quoted in implementer reports 5 and 7. This ticket has no acceptance-test report, so the hash comparison applies, and it matches.
- I checked every printed item against the union of reports 5 and 7. Each one has a row whose failing line is its own.
- The six items that review 6 flagged all have rows in report 7:
  - `fish-tally.test.tsx:36`: `count` for `Math.min`. Fails 13 against 6.
  - `fish-tally.test.tsx:63`: `color + 1`. Fails `var(--f2)` against `var(--f1)`.
  - `fish-tally.test.tsx:80`: `minHeight` only when empty. Fails "" against "12px", and `:78` passes.
  - `summary-view.test.tsx:172`: pill on the first ranked row. `:171` passes and `:172` fails on Bob's row.
  - `superlatives.test.ts:19`: below the minimum, every player goes in `teachersPet`. Fails 2 against 0.
  - `superlatives.test.ts:47`: `MIN_PLAYERS` 6. Fails 0 against > 0.
- The corrected `superlatives.test.ts:12-18` rows name the right lines: `MIN_PLAYERS 2` fails row 13 at `:18`, and "drop equal check" fails rows 14 and 15 at `:18`.
- On reading, each break above produces the failure it records.
- The table rows the script prints are also covered:
  - `fish-tally.test.tsx:23-27`: the "`Math.min(count,cap)` to `cap-1`" break draws 9 fish and fails every row at `:30`.
  - `:45-49`: the never-slash, always-slash, `size >= 4`, and GROUP_SIZE 4 breaks together fail each row.
  - `summary-view.test.tsx:176-177`: thresholds 15 and 17 fail one row each at `:180`.
- No code changed after either record was taken.

## Acceptance criteria

1. Tally counts, `+N`, and cap: pass. `fish-tally.test.tsx:22-41` covers counts 0, 5, 10, 11, and 13, cap 6 at count 13 giving `+7`, and no text at exactly the cap.
2. Slash on full groups only: pass. The `:44-53` table covers 5, 10, 4, 7, and 9 at cap 6.
3. Color, `aria-hidden`, and empty line height: pass (`:61-80`). The inspection measured equal 12 px tally lines.
4. superlatives: pass (`superlatives.test.ts`). The code compares drinks only, the `MIN_PLAYERS` guard runs before `Math.max` on an empty list, and the sets are disjoint because `most !== least`.
5. Rank order and no mutation: pass. `rowTexts` uses unsorted input with ties, and the no-mutation test still stands. The code still runs a stable `sort` on a copy.
6. Row content, pill, and labels: pass (`summary-view.test.tsx:148-172`).
7. Cap and columns switch at 16, and per-player color: pass (`:175-188`). `playerColor` keeps its fallback.
8. Ended screen order, old texts gone, null reveal, no button: pass (`room-screen.test.tsx:358-391`).
9. Named region holds the card and not the reveal: pass (`:378-379`).
10. e2e fit at 30 players: pass on reading (`look-report-card.spec.ts:69-94`).
    - The spec asserts 30 rows, 2 columns, a slash, `+N`, both labels, and the pill. It then checks card bottom ≤ 667 and no internal scroll, in both light and dark.
    - The data meets the ticket's conditions: players at 7, 6, and 5, players at 0, and ties.
    - The implementer's run passed 2 tests. My inspection measured the card bottom at 652 px at 375x667.
11. MAX_PLAYERS long names: pass on reading (`:96-125`).
12. Reduced motion: pass (`:93`, `:109`).
13. Existing e2e specs still pass: unverified, because review runs no e2e. No existing spec is edited.
14. lint, typecheck, test, and e2e: partly verified.
    - I ran `npm run lint` and `npm run typecheck`, and both are clean.
    - I ran `npm test`: 59 files, 1830 passed, 63 skipped.
    - I did not run `test:e2e`, which acceptance-test owns.
15. No INVARIANTS.md regressions: pass (see below).

## Invariants touched

- No answer shown before the reveal: holds. The card renders only in phase `ended` and reads only names, drinks, and color.
- One server-side matching function: holds. `superlatives` compares drink counts only and never answers.
- Prompts stay hidden until played: holds. No payload changes.
- Room password gates the room: not touched (no `src/lib/**` or route change).

## Contract, scope, and checklist

- Names match design M5:
  - `FishTally` props are `{count, color, cap?}`, with cap default 10.
  - The `superlatives` signature matches.
  - `SummaryView` props are unchanged.
  - Caps 10 and 6, the 16-player threshold, and `MIN_PLAYERS` 3 all come from the design's Defaults and Behavior rules. No constant is invented.
- Scope:
  - The levers stay inside the card: a `text-xl` heading, `gap-1`, `py-px text-sm leading-4` compact rows, and the label on the tally line in compact mode. `main` padding is untouched.
  - Out of scope stays out: no doodle fish, no play-again, and no `PlayerView` or API change.
- Mockup match (`discovery/flair-2026-11-28-1.mockup.html:153-166`):
  - Rows use `grid minmax(0,1fr) auto`, a `--rule` border, a soft count, and a 12 px tally `min-height`.
  - The slash is `left/right -2px`, 2 px, `--red`, at `-12deg`.
  - The superlative uses the pencil font in `--red`, and the water note uses the pencil font in `--teal`.
- Pre-existing test edits (the `room-screen.test.tsx` lobby, revealed, and ended tests, and `summary-view.test.tsx` `rowTexts`) are all covered by ticket item 5.
- spec-checklist: the Contracts, Scope, Naming, and Game rules items all hold.
- Next.js checklist (Every diff): no new Next API. `summary-view.tsx` (`"use client"`) imports only client-safe modules. App UI does not apply (no `src/app/**` change).
- Doc claims: there are no production comments. The `endedRoom` JSDoc and the `:66` comment in the e2e spec are true of the code (see the notes for one imprecise identifier).
- Shipped-artifact hygiene: there are no ticket ids or factory pointers in the code or commit messages.

## UI inspection

- I served the task checkout with `npm run dev` on port 3241 (in-memory store). I loaded three ended rooms built through the API, with the viewer joining through the page:
  - 30 players with the spec's data;
  - 5 players (one column);
  - 50 players with 20-character names.
- Each room was loaded at 375x667 and 1280x800, in light and dark: 12 loads in total.
- Clipped overflow: none.
- Sibling overlap among card children, list items, and row parts: none.
- Mid-word wraps: only the unbroken `N…NN` 20-character names, which the ticket requires to wrap rather than clip. No other text broke mid-word.
- Document scroll width equalled the viewport width in every load.
- Card bottom: 652 px at 375 and 656 px at 1280 for 30 players, in both schemes.
- Computed colors: the label is `rgb(255, 157, 146)` (`--red`) and the pill is the teal token, in both schemes.
- Screenshots read: `30p-375-light.png`, `5p-375-dark.png`, and `50long-375-light.png`. The 30-player card fits above the fold, with slashes, `+1`, both labels, and the pill visible. The one-column card matches the mockup's row look. I saw no visible defect.
- The server was stopped, and `serve.sh status 3241` reports stopped.

## Linter

`npm run lint` and `npm run typecheck` report no issues.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so there is nothing to reconcile.

## Non-blocking notes

- `e2e/look-report-card.spec.ts:21`: the JSDoc says "then `playerCount - 1` more by API", but the function has no `playerCount` parameter. It joins `names.length - 1` more players. The meaning is right, but the identifier is stale.
- `e2e/look-report-card.spec.ts:75` counts `[data-slash]` in the DOM rather than asserting one is visible. The card-bottom check at `:85` puts the whole card on screen, so this holds in practice.
- `fish-tally.tsx:24` sets the slash color inline (`var(--red)`) rather than through a token class. It still reads the token variable, so the palette guard is unaffected.

## Coverage

- Files reviewed: all nine in the diff.
- Siblings and references compared:
  - the mockup report-card CSS;
  - the exemplars `room-view-fixture.ts` (reused by the new unit tests) and `e2e/helpers.ts` (reused by the spec);
  - other specs that join through the page: `look-copy.spec.ts:14` and `voice-pass.spec.ts:7` also keep their own local join helper, since `helpers.ts` has none.
- LESSONS.md has no entries.
- REPO.md Review checklist: I applied Every diff and Shared code. App UI does not apply.
- Not run: any e2e spec (acceptance-test owns them).

## Verdict

verdict: APPROVE
tip: 1be48244d5bb6e4675b3e7b7ac96d3f375684ead
