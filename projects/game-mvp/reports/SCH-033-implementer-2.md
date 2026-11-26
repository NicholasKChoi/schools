# SCH-033 implementer report 2

Status: needs_review
Ticket: SCH-033. Branch: sch-033-how-to-play-explainer (new, base origin/main). Tip: 16dbfebcd27feb32644f6972950e5d09bdf46a15.
Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-033-how-to-play-explainer

## Files
- src/components/how-to-play.tsx: new static component, `<details>`/`<summary>` "How to play", four rules, no link/image/state/imports.
- src/components/how-to-play.test.tsx: new; collapsed-then-open, six rule rows, no link/image.
- src/app/page.tsx: renders `<HowToPlay />` above the form.
- src/components/room/room-screen.tsx: RoomGate join and active cases each wrap their content in a div with `<HowToPlay />` (one place, no phase view touched).
- src/app/page.test.tsx: added a home test (collapsed, shows rules text).
- src/components/room/room-screen.test.tsx: added a table (join, and lobby/answering/revealed/ended as host and player).

## Tests
`npm test`: 32 files, 753 passed, 58 skipped (pre-existing skips), 0 failed. Invariants encoded: explainer present at the join gate and every phase for both roles, collapsed by default, all four rules stated, no link or image.
jsdom applies no UI stylesheet, so a closed `<details>` body computes as displayed; "collapsed" is asserted through the `open` attribute, and the component test clicks the summary and checks `open` becomes true. A real-browser visibility check is acceptance-test's (no harness exists).

No pre-existing test edited. No acceptance spec added.

## Doc claims
One code comment, in how-to-play.test.tsx: "jsdom applies no UI stylesheet, so a closed <details> still computes as displayed; `open` is what the browser hides the body by." Verified: a first attempt asserting computed display none failed in jsdom.

## Pinned outputs
None.

## Mutation checks
Run in the `mutate-sch-033` scratch (provisioned with `npm ci`; codegen and acceptanceSetup are unset). tree-record.sh on the task checkout before and after: identical, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f, empty status listing (changes were committed before the scratch was created). Each break reset with `git checkout --` and `git diff --exit-code` clean; scratch removed.
- how-to-play.tsx `<details open`: failed "hides the rules until the summary is opened", the home test, and all 9 room rows (join, 4 phases x host/player).
- how-to-play.tsx rule text dropped or reworded, one per row: failed "same prompt", "matching answers schooled and drink", "no answer is schooled", "host creates the room", "shares the link", "advances the prompts" rows respectively.
- how-to-play.tsx added `<a href>`: failed "adds no link or image".
- room-screen.tsx join case without HowToPlay: failed the join-form row only.
- room-screen.tsx active case without HowToPlay: failed all 8 lobby/answering/revealed/ended rows.
- page.tsx without HowToPlay: failed the home test.
Rejected alternative for the stated choices (collapsed by default): the `open` variant above. Explainer present in every phase: the active-case removal.

## Build, lint
`npm run lint && npm run typecheck`, `npm run build`: clean. No codegen set. `git diff --stat origin/main`: 6 files, only the above.

## Invariant check
No answers, prompts, or comparison shown or computed; no `@/lib` import in the component; no game-logic, API, store, or hook file touched.

## Unverified assumptions added
None.

## Out-of-scope findings
None.
