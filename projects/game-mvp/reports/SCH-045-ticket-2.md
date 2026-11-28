# SCH-045 ticket report 2 (re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-045-draft-button-per-card.md

## Summary

The ticket is "Add a per-card draft button to the create form and drop the once-only Regenerate". It is in web-app, Risk high, about 110 business-logic lines, all in `src/components/create-room-form.tsx`, with no dependencies. It now has an On merge entry (stale M3 design and milestone lines). Base read: origin/main 6eb2456.

The criteria cover:
- the request flag per card state, including a not-drafted card with typed answers (Q42);
- the card-button overwrite rule, which also overwrites text edited while the request is in flight;
- the top-button ignore-late-result rule, kept;
- failure handling for first drafts and redrafts;
- when each button is disabled;
- unlimited retries;
- card-button requests not taking a queue slot;
- results for removed cards and the rate-limit message;
- the submit guard;
- e2e coverage of the overwrite, repeated redrafts and failed-card retry, plus a 375 px no-horizontal-scroll check with `MAX_PROMPTS` cards and an `ANSWER_MAX_LEN` token;
- the rule that unchanged tests keep their assertions.

The state diagram is updated. It now has separate `queued` (top button) and `cardDraft` (card button) states, because a result's outcome depends on which button started the request.

## Folded in

1. **Q42 (owner: B, overwrite).**
   - A not-drafted card's button stays enabled when its answers box holds typed text. It sends `regenerate: false`, and on success it replaces the box with the draft and the card becomes drafted.
   - **Rule I chose for an edit during the request:** a successful card-button result replaces whatever the box holds when it arrives, including text the host typed or edited after pressing. This is the same rule for an explicit press, and it matches how Regenerate's result already replaces the answers at the base (`regenerate` in `create-room-form.tsx` overwrites `answers` without checking for edits).
   - A failed card-button result never touches the box.
   - The top button keeps its rule that only cards with blank answers are targets. It also keeps the rule that a late result is ignored when the host has typed answers. So the outcome rule depends on which button started the request, and the per-card state must carry that.
2. **Type retyped from Chore (the launch Type) to Feature, Milestone `none` changed to M3.** The Scope change behind this is the new per-card button, unlimited retries and the overwrite of typed text. All of these change what the owner sees and edit existing test assertions.
   - A Feature must name a milestone (template, and ticket-lint rule `milestone`).
   - This work changes M3.4's create-form drafting, which SCH-044 built under M3 / M3.4, so the ticket is a Feature in M3.
   - **Not a standalone:** a standalone ticket that adds behavior has no Type that fits. ticket.md says to report such a ticket rather than write it, so I placed it in the milestone it modifies.
   - What else the type change touched: the Context now names M3.4. The Chore-only criterion that "pre-existing tests keep their assertions" now applies only to unchanged behavior. A browser criterion was added for the new owner-visible behaviour (overwrite, repeated redrafts, 375 px layout).
3. **LESSONS.md wrap lesson** (Paths `src/components/**`): Scope states that the new button and status lines render no user text, and that any added element that does use `wrap-anywhere`. The e2e criterion includes the 375 px check with an `ANSWER_MAX_LEN` token.
4. **REPO.md `commands.shellSetup`:** Scope says the acceptance specs run through run.sh, so the cache redirects apply, with `commands.acceptanceSetup` run first.

Two additional fixes came from re-exploring the code:
- **Name collision rule:** `e2e/draft-answers.spec.ts` and `e2e/draft-answers-form.spec.ts` find the top button with `getByRole("button", { name: "Draft answers" })`. Playwright matches that name as a substring by default. The unit tests also query `/^Edit/`. So the card button's accessible name must not contain "Draft answers" and must not start with "Edit".
- I checked "never retargets a cleared card" again: a cleared drafted card is still drafted, so it is not a top-button target. That test keeps its assertion and is now listed as one that stays the same.

## Manager must act on

- **Graph row (lint error I cannot fix):** `ticket-lint.py --graph` prints `milestone: Milestone 'M3' disagrees with the graph row ('none')`. The SCH-045 row needs milestone `M3` and criteria `M3.4`, like SCH-044's row. Without `--graph` the lint passes with no errors or warnings.
- **Stale M3 design:** design/M3.md, Create form (host) table, has these rows: "Draft answers tap targets" (`requested` mark, "plus one Regenerate each"), "per card / host clears...", "per card / failed", "per card / draft state", "per card / open", "result / arrives after the host typed answers" and "Regenerate". Its Decisions bullet "Regenerate: ... Once per card is a client rule only" is also stale, as is the MILESTONES.md M3 Safety and contracts line "(a host may regenerate a prompt once)". All of these contradict the owner's decision. They are recorded under On merge. Spec-gate, the implementer and review all load design/M3.md, so updating them before spec-gate would avoid a contract-conflict finding. The ticket's Context says the owner decision supersedes them.
- M3.4 is marked done (SCH-044 is integrated). This Feature changes how M3.4's create form works but does not undo the criterion. You decide whether its status or covered-by list changes.

## Open questions

none (Q42 answered and folded in; its question deleted).

## Overlap

None. No open ticket in TASK-GRAPH.md touches `create-room-form.tsx`. BACKLOG has a chore to move e2e helpers into `e2e/helpers.ts`, which touches `e2e/draft-answers-form.spec.ts` helpers, not the form. If that chore lands first, the new e2e tests import from the helper file.

## Searches behind items 2, 11, 17

- Tests: `git grep` at origin/main for `regenerat`, `requested`, `retarget`, `again`, `Draft answers`, `getByRole("button"`, `toHaveCount` and `getAllByRole` over `src/components/create-room-form.test.tsx` and `e2e/`. Every hit is listed in Scope, either as a test that changes or as one that stays the same.
- Docs: `README.md` "Answer drafting" covers only the server and stays true. `AGENTS.md` has no hits and there is no `docs/` directory. The comments in `create-room-form.tsx` that state the once-only rules go with their symbols.
- Rule exceptions: none. The change removes a client rule but makes no exception to one. The only other statements of the once-only rule are in factory state (design/M3.md, MILESTONES.md), handled under On merge.

Self-check of items 1-15 and 17 skipped: Risk is high, so spec-gate runs them.
