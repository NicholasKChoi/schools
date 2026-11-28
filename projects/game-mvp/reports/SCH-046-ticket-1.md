# SCH-046 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-046-user-text-wraps-by-default.md

Summary: "Wrap user-entered text by default and cover the lobby, round, and reveal at 375 px". Chore, web-app, standard risk, about 5 business-logic lines plus a new e2e spec. No dependencies; it does not touch the sections SCH-045 changes. Scope has three parts. `globals.css` body gets `overflow-wrap: anywhere`. `round-view.tsx` drops the redundant `wrap-anywhere` on the suggestion paragraph. A new e2e spec joins with an unbroken player name and answer and asserts no horizontal scroll on the lobby, round, and reveal. The lobby URL keeps `break-all`. On merge deletes the LESSONS.md wrap entry.

Deviations from the backlog item:
- The item says to drop `wrap-anywhere` in `create-room-form.tsx`. I left that file alone. Its `errorText` class is asserted by an existing unit test, "shows a different message for an alias or name that is too long" in `create-room-form.test.tsx`, which checks for `wrap-anywhere`. jsdom cannot evaluate `globals.css`. Dropping the class would edit a pre-existing assertion, which a Chore may not do. `e2e/answer-aliases.spec.ts` already proves that paragraph wraps in a browser. The ticket lists this under Out of scope as a possible follow-up.
- The item says an "80-character player name". `NAME_MAX_LEN` is 20, so a name is capped at 20 characters and an answer at `ANSWER_MAX_LEN` (80). The spec uses each limit, imported.

Type: launch Chore, written Chore. No forcing Scope change, because of the first deviation.

Diagrams: none (single-component). Open questions: none. Overlap: SCH-045 also edits `create-room-form.tsx`. This ticket does not, so no Depends on. SCH-045's wrap rule wording ("`wrap-anywhere`, never `break-all`") stays harmless after this merges.

Not run: no scratch checkout and no mutation check. The ticket asks the implementer to mutation-check the e2e spec with the `globals.css` declaration removed. Lint: `ticket-lint.py` exits 0 with `--spec` against `origin/main`. Standard risk, so there is no self-check list.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-046-user-text-wraps-by-default.md
risk: standard
questions: 0
