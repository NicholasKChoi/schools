# SCH-070: Document that the join button's accessible name is its visible text

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played (all `src/**`; the ticket edits only `README.md` and changes no code)
- **Unverified assumptions**: none
- **LOC estimate**: ~6 (a short README paragraph; no code)
- **Depends on**: SCH-069, SCH-068
- **On merge**: none
- **Source**: BACKLOG.md item "Document the join button's accessible name"; SCH-069 ticket

## Context

SCH-069 removes the fixed `aria-label="Join"` from the submit button in `src/components/room/join-form.tsx`, so the button's accessible name is its visible text ("Dive in", and "Diving in…" while submitting), which satisfies the label-in-name rule for speech-control users. SCH-069 changes no shipped doc (its Scope says none names the name), so nothing in the README tells a later contributor not to put a differing `aria-label` back; the existing "Tone" section governs button copy and is the nearest home. SCH-068 also edits `README.md` (a new section under Development), so this ticket waits for it to avoid two edits to one file. Not covered by SCH-069, so this ticket stands.

## Scope

1. `README.md`: add a short paragraph (or one numbered rule) in the `## Tone` section, next to its button-copy guidance, stating these claims, each checked against the code at SCH-069's end state:
   - The join button in `src/components/room/join-form.tsx` is named by its visible text, in both its idle and its submitting state; it carries no `aria-label` of its own.
   - Why: a speech-control user says the words they see, so a button's accessible name must contain its visible text; a button whose copy changes keeps its name in step by not overriding it.
   - Say where it is tested: the unit test in `src/components/room/join-form.test.tsx` that queries the button by role and name in both states (the test SCH-069 rewrites).
2. Docs searched (`README.md`, `docs/`, comments in `join-form.tsx`): no existing statement becomes untrue. The Tone section's rules and table stay as they are; SCH-068's section and "Phone screen fit" are not edited. Do not claim that every button in the app follows the rule: the confirm-pair buttons keep `aria-label`s whose text differs from their visible text by design (SCH-069 Out of scope), so the paragraph is about the join button.

**Out of scope:** any code or test change; the other buttons' names; a Tone-rule rewrite.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `README.md` states that the join button (`src/components/room/join-form.tsx`) is named by its visible text in both its idle and submitting states and has no overriding `aria-label`. Review reads it against the SCH-069 code.
- [ ] The README gives the reason (speech control: the accessible name contains the visible text) and names the unit test, in `src/components/room/join-form.test.tsx`, that pins it.
- [ ] The paragraph makes no claim about other buttons, and no existing README section's text is edited, including the Tone rules and table and SCH-068's section. Review reads it.
- [ ] Every file and symbol the paragraph names exists at SCH-069's end state.

## Open questions

none
