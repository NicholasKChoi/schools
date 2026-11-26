# SCH-023 implementer report 10

Status: needs_review

- Branch: sch-023-fun-phrase-per-schooled-group, tip 6c84668370c23c5fc757e14d8069ba1e4d56eb1b (two commits on origin/main 5f633a8, which holds SCH-022).
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-023-fun-phrase-per-schooled-group

## Files touched
- src/lib/game/phrases.ts (new, server-only): SCHOOLED_PHRASES (12), REJECTED_PHRASES (8), phraseSeed (JSON array of [roomId, roundIndex, group]), pickPhrase (FNV-1a hash mod list length; throws on an empty list).
- src/lib/game/types.ts: optional `RevealEntry.phrase` with a comment.
- src/lib/game/match.ts: `RevealInput.roomId`; every entry of each schooled answered group gets that group's pick; every no-answer entry gets the "none" pick; unschooled entries get none.
- src/lib/game/service.ts: `storeReveal` passes `roomId`.
- src/components/room/reveal-view.tsx: renders `run[0].phrase` under the heading when defined.
- src/lib/game/phrases.test.ts (new), match.test.ts, service.test.ts, reveal-view.test.tsx, server-only-boundary.test.ts (tests).

## Tests
Full `npm test`: 33 files, 801 passed, 58 skipped (skipped were pre-existing). Lint, typecheck (`next typegen && tsc`), and build pass. No codegen command set. No acceptance spec written (none named by the ticket).
Invariants encoded: list shape and leak strings; seed unambiguity; pick determinism with no Math.random or Date.now; pick depends on room, round, group; same phrase per group and per no-answer run, none on unschooled; phrase never derived from answers or the heading; serialized reveal has no keys or accepted-answer text; storeReveal uses the real room id; views return the stored phrases with no answer re-read; view shows each phrase once in its own section, never in an unschooled row, nothing when absent; phrase module is server-only and covered by the client-importer check.

## Pre-existing tests edited
- match.test.ts: every `computeReveal` call gained `roomId` (ticket Scope: existing tests). "returns the round index and only RevealEntry fields..." now pins `phrase: pickPhrase(phraseSeed(ROOM_ID, 3, 1), SCHOOLED_PHRASES)` on the two group-1 entries (ticket allows new expected value for pinned whole-entry output). Its leak assertions are unchanged.
- service.test.ts: `expectedReveal` passes `roomId` (optional second parameter to override it for the new test). Also added a hoisted `vi.mock("./auth")` that serves queued room ids, else the original `newRoomId`; no other test queues ids.
- server-only-boundary.test.ts: `MATCHING_MODULES` renamed `SERVER_ONLY_MODULES` and gained `src/lib/game/phrases`; function `clientImportersOfMatching` renamed `clientImportersOfServerOnly`; the describe titles became "game modules are server-only" and "clientImportersOfServerOnly" (the ticket permits a server-only rewording); one new table row. No assertion changed.

## Doc claims
- types.ts `RevealEntry.phrase`: "Picked on the server once per schooled group (the no-answer entries share one), and only displayed by clients; the same on every entry of the group. Absent on unschooled entries and on reveals stored before it existed." True per match.ts (phrases map per group, noAnswerPhrase for unanswered) and reveal-view.tsx (renders only).
- phrases.ts `phraseSeed` doc: "A JSON array keeps the three parts apart: a string room id cannot run into the round index, and a group number (a JSON number) never equals the "none" or "rejected" marker (JSON strings)." True of `JSON.stringify([roomId, roundIndex, group])`; phrases.test.ts pins distinct seeds.

## Pinned outputs
None pinned as a literal engine output; the pinned-entry test derives its phrase from `pickPhrase(phraseSeed(...))`.

## Mutation checks
Run in the `mutate-SCH-023` scratch (provisioned with `npm ci`; no codegen or acceptance setup). Each break was applied, the named test file run, then `git checkout -- <file>` and `git diff --exit-code` clean. Task checkout `tree-record.sh` before: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing; after: identical. (The task checkout was clean and committed both times; the second commit adds only a test.)
phrases.ts (tested by phrases.test.ts), failing test in brackets:
- seed as bare concatenation `${roomId}${roundIndex}${group}` (rejected alternative) [pairwise distinct seeds]; seed drops room id [depends on room id, distinct seeds]; drops round index [depends on round index]; drops group [depends on group, markers]; "none" marker equal to "rejected" [markers test]; "none" marker equal to group 0 [markers test].
- pick uses Math.random [determinism test]; pick reads Date.now [determinism test]; pick ignores the passed list, uses SCHOOLED_PHRASES [member-of-list test, list `["only","two"]` row]; pick always list[0] [three depends-on tests].
- blank entry, duplicate entry, "K2" entry in REJECTED, "Lhotse" entry, "a:0" entry, single-entry REJECTED list: each failed its own list test row.
match.ts (match.test.ts): per-entry seed within a group [pinned entry test and the phrase test]; fixed room id "" [both]; no-answer entries get no phrase [phrase test]; unschooled answered entries get the no-answer phrase [phrase test, pinned test, leak test]; no-answer run seeded as group 0 [phrase test]; phrase = heading and phrase = pick + first answer [derived-text test and others].
service.ts (service.test.ts): fixed room id passed in storeReveal [new "passes the room's own id" test plus two older tests]; view re-reads answers per request [new "same stored phrases ... without recomputing" test and existing reads-no-answers tests].
reveal-view.tsx (reveal-view.test.tsx): phrase appended per name; placeholder shown when absent; first entry's phrase in every section; hard-coded client-side phrase; phrase shown in an unschooled row (first run caught nothing because the fixture gave unschooled entries no phrase, so the fixture now gives them a stray phrase, and the break then fails).
server-only-boundary.test.ts: phrases.ts drops `import "server-only"` [marker row for phrases]; phrases removed from the module list [phrase importer row].
One substitute break caught nothing: replacing the group phrase cache lookup with a miss still yields the same string (same seed), so it is an equivalent mutant. The real "members of a group differ" break (per-entry seed) is caught above.

## Invariant check
No answer before the reveal, matching function, password gating, and prompt hiding unaffected: the phrase is a list constant; the client never imports the phrase module (boundary test); matching, groups, schooled, headings, order unchanged (all old computeReveal rows pass).

## Unverified assumptions added
None.

## Notes and out-of-scope findings
- Ticket text says SCH-022 is "not yet integrated"; it is in the base (5f633a8), and the phrase field is independent of the heading as specified.
- `REJECTED_PHRASES` and the `"rejected"` seed marker are defined and tested but no code reads them yet (as the ticket says).
- Factory-state doc M1 contract update is the manager's.
