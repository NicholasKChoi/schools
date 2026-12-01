# SCH-072: Document the Fish component's flip and bob props

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 0 business logic (one short README section; no code changes)
- **Depends on**: SCH-070, SCH-071
- **On merge**: none
- **Source**: BACKLOG `(docs)` item "Document the Fish component's flip and bob props", from the SCH-071 ticket

## Context

`Fish` in `src/components/fish/fish.tsx` takes two independent motion props, `flip` and `bob`, and no doc says what they do or how they behave under reduced motion. SCH-071 (not yet integrated) changes that behavior: after it merges, `flip` mirrors the fish and `bob` bobs it, each on its own, and under `prefers-reduced-motion: reduce` the fish does not bob but stays mirrored. This doc is written against the code after SCH-071 merges, so the ticket waits for it.

## Scope

- `README.md`: add a short section on the `Fish` component's motion props (next to the other component-behavior sections, e.g. near "Phone screen fit"), describing `src/components/fish/fish.tsx:Fish` props `flip` and `bob`. The code at the base is being changed by SCH-071, so read `Fish` and the `bob` keyframes in `src/app/globals.css` at SCH-071's merged end state, not today's `animate-bobflip` branch.
- Claims the section must make, each checked against the merged code:
  - `flip` mirrors the fish horizontally, whatever `bob` is.
  - `bob` makes the fish bob, whatever `flip` is.
  - The two are independent: any of the four combinations is valid.
  - Under reduced motion the fish does not bob, and a flipped fish stays mirrored.
  - A caller's `style` `transform` is not overridden by the bob (only if the merged code still holds this; drop the claim if SCH-071 changed it).
- Docs search: `git grep -n -i "flip\|bob\|bobflip"` over `README.md`, `AGENTS.md`, and `src/components/fish/fish.tsx` comments found no existing statement about these props in the docs at the base, so no existing doc becomes untrue. The code comment in `Fish` that names the old `bobflip` design is removed by SCH-071, not here.
- No code, test, or CSS change. If the merged `Fish` behavior differs from the claims above, the implementer documents what the code does and says so in the report.

**Out of scope:** any change to `fish.tsx`, `globals.css`, or tests; documenting `FishSchool`, `size`, `variant`, or `color`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The README has a section naming the `Fish` component and its `flip` and `bob` props that states each claim in Scope, and review finds each claim true when read against `Fish` and the `bob` keyframes at the merged code.
- [ ] The section says that under reduced motion the fish does not bob but a flipped fish stays mirrored, and that `flip` and `bob` work independently of each other.
- [ ] No README section describes a `bobflip` animation or says the mirror depends on the animation running.
- [ ] The change touches only documentation files; `npm run lint` and `npm test` still pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-11-30 (review, text)

Source: reports/SCH-072-review-3.md; passed tips: none; bounced tip: 2ad18812fe765c88d62f77601d712cd73ddc2d64

### Required fixes

- [ ] README.md:70-73 - (text) Restore the deleted heading `### Screen stays awake while a round is answered` as its own line, with a blank line before and after it, between "`src/components/fish/fish.test.tsx` checks the four combinations." and "A phone's auto-lock would hide the countdown mid-round, so the room screen asks the browser to keep". Change nothing else.
