# SCH-061 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-061-reveal-schools.md

Summary: "Reveal: matching answers form a school under a SCHOOLED stamp, a lone answer swims alone". Component web-app, Feature, M5, risk standard, about 150 business lines, all in `src/components/room/reveal-view.tsx`. Depends on SCH-057, SCH-058, SCH-059 (token classes, motion utilities and e2e helpers; `playerColor`/`fallbackFishColor`; `Fish`/`FishSchool`). Each server run becomes a card: school (FishSchool in member colors, 8-fish cap then `×n`, stamp "SCHOOLED −1" on the first school and "SEE ME −1" on later ones, aria-hidden), lone answer (flipped bobbing fish, "Swam alone. Safe."), no-answer (muted outline belly-up fish, "Floating."), rejected (red bar on the fish, "Disqualified by the host."). Hidden "Schooled!" counts are unchanged. The M2 fun phrase is no longer rendered. The server keeps sending `phrase`. Review controls stay usable on first render. Cards are keyed by first playerId, so the poll replays no animation. All animation is `motion-safe:`. Criteria cover the cases above in unit tests, plus a new `e2e/look-reveal.spec.ts` (375 px, both themes, reduced motion, stamp inside its card, long names, no replay on poll, host click without waiting).

Diagrams: none (single component, no control loop).

Open questions: none.

Readings I took where the design is silent (the spec-gate may want to check them):
- The no-answer run draws one muted fish for the run, not one per entry.
- A rejected run draws one fish per entry in that player's color, each with the red bar.
- The first school is the first school in render order. Lone, no-answer and rejected cards never carry a stamp and never count as first.
- Names in a school are separate elements with " · " between them. This keeps the per-name Reject buttons and lets long names wrap.
- A lone card's heading is the implementer's choice, but the answer text appears once.

Overlap: none with open tickets. SCH-062 (F) owns `e2e/long-text-wrap.spec.ts` and SCH-063 (G) owns `room-screen.tsx` and `room-screen.test.tsx`. This ticket edits none of them, and they stay green because the school heading stays an `h3` in a `<section>`, and the "Schooled!" counts and "Tacos" single-text are unchanged. SCH-060 keeps `merge-suggestions.tsx` copy, and this ticket does not touch it. `reveal-view.test.tsx` has rows pinning the old DOM shape and the phrase, and they change here; SCH-058 edits only its `PlayerView` literals, which is why SCH-058 is a dependency.

Lint: `ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main` printed nothing (clean). No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-061-reveal-schools.md
risk: standard
questions: 0
