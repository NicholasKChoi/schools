# SCH-069: Make the join button's accessible name match its visible text

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (their `Paths:` match `join-form.tsx`; the change touches only the button's accessible name and reads no answer, prompt, or password)
- **Unverified assumptions**: none
- **LOC estimate**: ~1 (`join-form.tsx`: drop the `aria-label` attribute; the test and e2e query edits are not counted)
- **Depends on**: SCH-060, SCH-061, SCH-062
- **On merge**: none
- **Source**: BACKLOG.md item "The join button's `aria-label="Join"` differs from its visible "Dive in" text" ([follow-up SCH-060] implementer report)

## Context

The join form's submit button shows "Dive in" (idle) and "Diving in…" (submitting) but carries a fixed accessible name "Join", so a speech-control user who says "click Dive in" does not hit it, which breaks the WCAG 2.5.3 label-in-name rule. Cause: `src/components/room/join-form.tsx`, the submit `<button>` has an explicit `aria-label="Join"` (added by SCH-060, which is `needs_review` and not yet integrated; this ticket reads that branch's end state), and the tests and specs that click it query the name "Join", so nothing could catch the mismatch. Other `aria-label` buttons (the confirm pair, review controls, the pack loader) were not part of the report and stay. This is a deliberate reversal of SCH-060's and the M5 design's rule that the accessible name stays "Join" (discovery B1); the backlog item is the owner's follow-up, so the visible text becomes the name.

Docs: none, `Document the join button's accessible name`

## Scope

All paths read at SCH-060's branch tip (`sch-060-voice-pass`), whose end state this ticket assumes: the join button reads "Dive in" / "Diving in…" with `aria-label="Join"`.

1. `src/components/room/join-form.tsx`: remove the `aria-label` from the submit button so its accessible name is its visible text in both states. The visible text and everything else on the form stay.
2. Tests and specs that find the join button by the name "Join" now find it by its visible text (a rule, not a closed list: every unit and e2e test that queries the button by role and name "Join" or asserts the name follows "Join" through the submitting state). Found by search, as examples: `src/components/room/join-form.test.tsx` (the `button` helper and the test named "reads Dive in, then Diving in… while pending, and is named Join throughout", which becomes a test that the name equals the visible text idle and while submitting), `src/components/room/room-screen.test.tsx` (the join clicks), `e2e/room-page.spec.ts`, `e2e/answer-correction.spec.ts`, `e2e/answer-correction-api.spec.ts`, `e2e/long-text-wrap.spec.ts`, and `e2e/look-copy.spec.ts` (added by SCH-060). A query for the button while submitting must use "Diving in…", not "Dive in". Other tests keep their expectations. The implementer lists every test it edits.
3. SCH-060's ticket text and the M5 design (the lines saying the accessible name stays "Join") are factory files; this ticket does not edit them. No shipped doc names the join button's accessible name (searched the README), so no shipped doc changes. It depends on SCH-061 and SCH-062 because they also edit the specs named above (`e2e/long-text-wrap.spec.ts` and the answer-correction specs).

**Out of scope:** the visible join copy; every other button's labels; the confirm-pair accessible names (`Confirm remove <name>` stays, its visible text differs by design and is out of this ticket); the create button.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The join button's accessible name equals its visible text while idle ("Dive in") and while submitting ("Diving in…"); a unit test queries it by role and name in both states and fails if an `aria-label` restores a different name (at the base it fails: the name is "Join" in both states).
- [ ] No `<button>` in the join form has an accessible name that differs from its visible text; the test covers the idle form and the form showing a field error.
- [ ] Every unit and e2e test that clicks the join button reaches it by its visible text and still passes, including `e2e/room-page.spec.ts`, the answer-correction specs, `e2e/long-text-wrap.spec.ts`, and `e2e/look-copy.spec.ts`; the join form still focuses the password field on `wrong_password` and the name field on `name_taken` (existing tests unchanged).
- [ ] `npm run lint`, `npm run build`, `npm test`, and `npm run test:e2e` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
