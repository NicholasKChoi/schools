# SCH-046 ticket report 3 (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-046-user-text-wraps-by-default.md

Summary: "Wrap user-entered text by default and cover the lobby, round, and reveal at 375 px". Now a Bug, still standalone, web-app, standard risk, about 5 business-logic lines plus a new e2e spec. No dependencies. The fix is unchanged. `globals.css` `body` gets `overflow-wrap: anywhere`, and `round-view.tsx` `AnswerForm`'s suggestion paragraph drops its redundant `wrap-anywhere` class. The lobby URL keeps `break-all`, and `create-room-form.tsx` is not touched. Context now has a Cause subsection: the body rule sets no `overflow-wrap`, so any element without a per-element class overflows. One example is `RoundPanel`'s "Your answer" paragraph. It also says why no test caught this: `room-page.spec.ts` checks only the lobby, with a short name. The criteria cover:
- no horizontal scroll in four states, each asserted separately, after the spec first checks the long text is visible;
- a regression test that fails at the base, with the declaration removal as the mutation;
- computed `overflow-wrap: anywhere` and `word-break: normal` on both round paragraphs (fails with the declaration removed);
- the room URL still wraps;
- no existing assertion changes;
- lint, typecheck and unit tests pass;
- no invariant regressions.

How each finding was folded in:
1. Type: launch Chore, written Bug. The change that forces it is that the body rule changes rendered output: long tokens now wrap on every page, where today they scroll the page sideways at 375 px. The ticket is standalone and fixes wrong behavior. I added the Bug sections (Cause, `Docs:` line). Criterion 2 is now the regression-at-base criterion.
2. Round-view state: Scope now names the setup and each state checked, using `e2e/answer-correction.spec.ts` `startedRoom` as the shape. The browser player joins, a second player joins by API, and the host starts the round.
   - The accepted answer is an unbroken `ANSWER_MAX_LEN` token. `schemas.ts` `answerForm` allows up to `ANSWER_MAX_LEN`.
   - Suggestion line: the player types that token with one character substituted. Under `fuzzy.ts` `maxEdits` a long key allows 2 edits, so this is a close match. The check runs once `<typed> -> <token>` shows.
   - Own answer line: a second Submit stores the token. The check runs on "Your answer: <token>" while the second player has not answered, so the round is still open and nothing is revealed.
   - Reveal: the second player answers by API, and the room reaches `revealed` once every player has answered, as in `merge-suggestions.spec.ts`.
   This also fixes a gap the finding pointed at: the old criterion 2 claimed the suggestion paragraph worked without its class, but no test rendered that paragraph. Spec-gate also noted that the old `word-break: normal` check already passed at the base. The new check asserts `overflow-wrap: anywhere`, which fails at the base on the own-answer paragraph because that paragraph has no wrap class.

Docs: no repo doc describes how the room screens lay out at phone width. README.md mentions the phone-sized viewport only for the e2e specs. So the ticket says `Docs: none`.

Diagrams: none (single component, outside the core loop). Open questions: none. Overlap: none new. The earlier note on SCH-045 still applies: it edits `create-room-form.tsx`, which this ticket does not touch.

Lint: this is a standard ticket, so I did not run the spec-gate item self-check; spec-gate runs it. I searched `src/**/*.test.tsx`, `e2e/`, `README.md`, `AGENTS.md`, `src/**` and the milestone designs for `wrap-anywhere`, `break-all`, `overflow-wrap`, `word-break`, `375` and `horizontal`. The only hits are the classes Scope names, the `create-room-form.test.tsx` assertion on the untouched file, and the M2/M3 design rows for other views. No rule exception applies. `ticket-lint.py --spec /home/choin/git/schools origin/main` printed no errors or warnings. I made no scratch checkout and ran no mutation check, because the spec the mutation would exercise does not exist yet.

## Proposed docs item

- Title: Document that the room screens fit a 375 px phone screen without horizontal scroll
- Code: `src/app/globals.css` `body` rule (`overflow-wrap: anywhere`, after this ticket); `src/components/room/lobby-view.tsx` room URL `<code>` (`break-all`)
- Claim to add: on the room page's lobby, round and reveal screens, user-entered text of any allowed length (names up to `NAME_MAX_LEN`, answers up to `ANSWER_MAX_LEN`) wraps within a 375 px screen. Ordinary words break only at spaces, and an unbroken token breaks mid-token only when it cannot fit on its own line. The room URL may break anywhere.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-046-user-text-wraps-by-default.md
risk: standard
questions: 0
