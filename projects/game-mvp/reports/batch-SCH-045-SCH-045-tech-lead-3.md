# Tech-lead gate: batch SCH-045-SCH-045

## Decision

No blockers and no untested hotspots. I pushed the branch and opened a draft PR.

- SCH-045: https://github.com/NicholasKChoi/schools/pull/42, base `main`, new, head `01b2efe534152eba5daebf2fcb93cd181720b46f`

### Merge risk (copied from the body)

**low** - client-only form state: no API, schema, or config change, nothing persisted, a revert fully undoes it, and unit and browser tests pin the overwrite and ignore rules.

### Review focus (copied from the body)

- [`src/components/create-room-form.tsx:68-75`](https://github.com/NicholasKChoi/schools/pull/42/files#diff-e878efce88b564cb0108d874ae9182017b7394c37cf315cddcaee054402145e5R68-R75) - `applyDraft` picks overwrite or ignore from which button started the request (`pending`). If that test were inverted, a queued top-button result would silently wipe answers the host typed, or a card-button press would do nothing - check that only `pending === "queue"` with non-blank answers keeps the typed text - pinned by [`src/components/create-room-form.test.tsx`: ignores a top-button result that arrives after the host typed answers, then drafts the card by %s](https://github.com/NicholasKChoi/schools/pull/42/files#diff-18efb37bd7a1976e63aba60fb8a9a1d25d61409d0438e8ff2570f2b161442c9bR726-R753) and [`src/components/create-room-form.test.tsx`: replaces %s with the draft and collapses the card](https://github.com/NicholasKChoi/schools/pull/42/files#diff-18efb37bd7a1976e63aba60fb8a9a1d25d61409d0438e8ff2570f2b161442c9bR896-R916)

The PR title came from `pr.sh create`. The body was set with `pr.sh body` ("body #42 rewritten"). There is no issue line, because the ticket's Source names no `GitHub issue #<n>`. There is no Preview checks section, because the ticket's Unverified assumptions is none. The stack footer lists only #42.

## What I reviewed

- Commit range: `6eb2456` (merge-base with origin/main) to `01b2efe`, 4 commits, all SCH-045: 83bf394, 57798eb, ab489fd, 01b2efe.
- Files: `src/components/create-room-form.tsx` (+52/-52), `src/components/create-room-form.test.tsx` (+202/-67), `e2e/draft-answers-form.spec.ts` (+112/-25), `e2e/draft-card-button.spec.ts` (+174, new).
- Stack check: one member, and its diff against `main` holds only its own task.
- Flag checks:
  - Invariants: all four are untouched. The form is host-only, and it neither compares nor normalizes answers.
  - Irreversibility: none. The change is client state only.
  - Concurrency: the card button's request runs outside the queue and does not touch the `activeDrafts` count. The queue's `finishDraft` and the card path share `settleDraft`. A card cannot be in both paths at once: `canDraftCard` and `isDraftTarget` both require `pending === null`, and the top button is disabled while anything is pending.
  - Security: unlimited redrafts send `regenerate: true`, which skips the cache. Each call is still counted by the server's per-client hourly counter (`src/lib/draft/draft.ts` `draftAnswers` -> `countCall`), and the old once-only cap was a client rule the server never relied on. No secrets or new endpoints.
  - Open questions: the timer and plural rules are untouched. The overwrite rule follows owner answer Q42.
  - Contract: no API or schema change. The new accessible names ("Draft/Redraft prompt N answers") do not contain "Draft answers" and do not start with "Edit".

## Non-blocking notes

- The card button's `canDraftCard` only checks length and that the prompt is not blank. A prompt with no letters or digits (for example `???`) is sent and rejected by the server as `invalid_request`, and the card shows the could-not-draft status. Regenerate behaved the same way before this change. No data is lost.
- On merge (from the ticket): rewrite the M3 design rows for the create form and the Regenerate Decisions bullet, and replace "(a host may regenerate a prompt once)" in MILESTONES.md M3 Safety and contracts with the per-card button rule.
- The PR body file sits untracked in the scratch, which is removed after this report.

## Verdict
verdict: OPENED
pr: SCH-045 42 01b2efe534152eba5daebf2fcb93cd181720b46f new
