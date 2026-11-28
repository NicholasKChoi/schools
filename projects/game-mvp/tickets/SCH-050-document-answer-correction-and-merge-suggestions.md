# SCH-050: Document answer correction and merge suggestions in the README

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; Room password gates the room; One server-side matching function; Prompts stay hidden until played (their `Paths:` match the code files the README only cites; nothing under `src/` changes)
- **Unverified assumptions**: none
- **LOC estimate**: 0 (docs only: one new README.md section of a few paragraphs; no code changes)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md item (docs) "Document answer correction and merge suggestions in the README"; SCH-049 ticket proposed docs item

## Context

M3 added two programmatic close-answer aids: a player's typed answer that is an alias of, or close to, a listed entry is answered with that entry's name instead of being stored, and after the reveal the host is offered merges of close unlisted answer groups. The README says nothing about either, so the rules (what is stored, who sees a suggestion, that nothing merges without the host) exist only in code and tests.

## Scope

Docs only; no code changes. The only repo docs at the base are `README.md` and `AGENTS.md` (`AGENTS.md` holds only the Next.js agent block). `README.md` has no mention of correction, suggestion, alias, or merge (searched those words at `origin/main`).

- `README.md`: add one section (a Development subsection after "Answer drafting" is an example placement) with each claim checked against the code:
  - Answer correction at submit: `submitAnswer` in `src/lib/game/service.ts` asks `suggestEntry` in `src/lib/game/suggest.ts` about the typed text before storing it. A typed answer that normalizes to a listed entry name is stored as typed. An exact alias of an entry, or a text close (`isClose` in `src/lib/game/fuzzy.ts`; the tolerance grows with the answer's length and very short answers are never close) to an entry name or alias, is not stored: the call returns `{ suggestion }` carrying the entry's name. An alias goes to the lowest-index entry listing it; otherwise the closest form wins, ties going to the lower entry index. A suggestion changes no round state.
  - What the phone does: `src/components/room/round-view.tsx` shows the `<typed> -> <entry>` line, and the next submit of that same text sends the entry name, which is stored; editing the text drops the suggestion. Say that the player never needs to retype the entry.
  - That the suggestion carries only the one entry name, never the list, matching the "Prompts stay hidden until played" rule.
  - Merge suggestions at the reveal: `computeReveal` in `src/lib/game/match.ts` records each pair of unlisted answer groups (groups matching no listed entry or alias) whose normalized answers are close; a listed group is never in a pair. `buildRoomView` in `src/lib/game/rules.ts` strips them from every viewer but the host and, for the host, only in the revealed phase, minus pairs already merged and pairs with a group whose members are all rejected. The host acts on one through the existing review merge control (`src/components/room/merge-suggestions.tsx`); nothing merges unless the host chooses, so sameness stays the server's matching function plus the host's explicit ops.
- Docs made untrue by this ticket: none (it adds a section; `src/components/how-to-play.tsx` is not a doc this ticket edits).

**Out of scope:** any code, CSS, or test change; `AGENTS.md`; the numeric closeness thresholds (they are tuned in `src/lib/game/fuzzy.ts`); answer drafting (already in "Answer drafting").

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `README.md` states that a submitted answer that is an alias of, or close to, a listed entry is not stored but answered with `{ suggestion }` (the entry name), that a listed name is stored as typed, and the tie rules (lowest-index entry for an alias, closest form, then lower index); review reads this against `submitAnswer` and `suggestEntry`.
- [ ] `README.md` says the phone shows `<typed> -> <entry>` and that submitting again sends the entry name, which is then stored; review reads this against `round-view.tsx`.
- [ ] `README.md` says only the one entry name is returned, never the prompt's list.
- [ ] `README.md` states that close unlisted answer groups reach only the host as merge suggestions, only after the reveal, that listed groups never appear, that handled pairs are dropped, and that nothing merges without the host; review reads this against `computeReveal` and `buildRoomView`.
- [ ] `README.md` quotes no closeness threshold, count, or line number.
- [ ] No file other than `README.md` changes, and no code or test changes.
- [ ] No INVARIANTS.md regressions

## Open questions

none
