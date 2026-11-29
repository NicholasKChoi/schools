# SCH-055 ticket report 3 (re-spec 1)

Ticket: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-055-pack-picker.md`

## Summary

"Add the password-gated pack picker to the create form" (web-app, M4, Feature, risk high, ~170 business-logic lines, depends on SCH-051, SCH-052, SCH-053; none has a branch yet, so their names are read from their tickets as end states). Re-specced against spec-gate report 2's three gaps and its notes, read at `origin/main` after `git fetch`:

- Gap 1 (late draft / `removedIds` / new ids): confirmed at base. `draftAll` sets `pending: "queue"` on every queued card, `drafting` is `prompts.some(p => p.pending !== null)`, and `ConfirmAction` (`src/components/room/confirm-action.tsx`) puts its `disabled` prop on both the trigger and Confirm. So no UI order runs a load while a draft is pending or queued. Scope now puts the replacement decision in a pure function exported from `create-room-form.tsx`, used only by its test, with the name left to the implementer. It takes the current cards, the pack prompts, and the next id, and returns the removed ids, the new drafted cards, and the next id. `loadPack` calls it in the click handler. Scope states that the `removedIds` and `draftQueue` steps are defensive. The old form-test criterion is replaced by a direct test of the function: every current id is removed, new ids are fresh from the counter, and a test fails for index-based ids as `toDrafts` makes them. The cards are drafted with `formatAnswerLines` answers. The "id is new" check in the after-load criterion is now observable: the loaded card's `prompt-<id>-text` input DOM id differs from every earlier one.
- Gap 2 (Enter / `preventDefault`): the unit criterion now checks that the keydown dispatch reports its default as prevented (`fireEvent` returns false), plus one `unlock` call and zero `createRoom` calls. The e2e spec presses Enter in the locked state. It then asserts no `/api/rooms` request, an unchanged URL, and no validation error, so a submit of a valid or an invalid form fails it. This also folds in note 2.
- Gap 3 (review-only invariant check): the `CreateRoomRequest` criterion now requires the `createRoom` argument to have exactly the keys `password`, `prompts`, `timerSeconds`, the same check as the existing "no extra keys" test in `create-room-form.test.tsx`. The invariants criterion now points to that test and to the server-only-boundary test and build.
- Note 1: the e2e Scope bullet now says where the host token comes from. It is either the localStorage session that `src/lib/client/session.ts` writes or the `POST /api/rooms` response, and the host header is built with `bearer("host", token)` for `advanceFromLobby`.
- Note 3: the shared `PACKS_PASSWORD` constant now lives in a module with no runtime `@playwright/test` import, for example a small `e2e/` constants file, not `e2e/helpers.ts`.

The criteria still cover M4.1 and M4.2 as before. The LOC estimate went from 160 to 170 for the pure function. Diagrams: the existing read/act/record flowchart is kept unchanged. Open questions: none. Overlap with other tickets: none.

ticket-lint: one warning, on the README criterion ("review reads them"). It stands because README text is a doc no test can run; spec-gate report 2 accepted it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-055-pack-picker.md
risk: high
questions: 0
