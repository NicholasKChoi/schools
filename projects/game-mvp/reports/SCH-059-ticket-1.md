# SCH-059 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-059-fish-components.md

Summary: "Add the shared Fish and FishSchool components and put a fish and the tagline on the home header". Feature, M5, web-app, risk low, ~80 LOC (`fish.tsx` ~70, `page.tsx` ~10). Depends on SCH-057 (token classes, `motion-safe:animate-bob`/`bobflip`, e2e helpers, `look-home.spec.ts`) and SCH-058 (`FishColor`, `fishColorVar`). The criteria cover:
- `Fish`: aria-hidden inline SVG with no `<use>`, color and "muted", solid vs outline eye, sizes and default, flip and bob (motion-safe only, no double mirror), and className/style merge.
- `FishSchool`: 8 gives no `×`, 12 gives `×12`, 9 gives `×9`, color order, empty list, and the `max` prop.
- Home: tagline text, h1 accessible name, one-line h1 at 375 px in both themes, header fish animating without a reduced-motion preference and still under `reduce`.

Diagrams: none (one-line "no diagram required").

Open questions: none.

Overlap: none. SCH-060 does not touch `page.tsx`, `page.test.tsx`, or `look-home.spec.ts`; the ticket says it owns them. It leaves `how-to-play.tsx` and the subhead to the voice-pass ticket.

Notes:
- Paths from the dependencies (`fish-color.ts`, `look-home.spec.ts`) are marked as new files those tickets add, so lint passes.
- Lint run: `ticket-lint.py --spec` exits clean after fixing the Invariants field (added "Room password gates the room") and the two not-at-base paths.
- Tailwind v4 `scale-x` utilities use the `scale` property, so a mirror class beside `bobflip` would flip twice. A criterion covers this.
- Low-ticket self-check (spec-gate items 1-15, 17): 1 ok (page.tsx, page.test.tsx exist; dependency files marked new), 2 ok (the docs and tests search is listed in Scope and the criteria are properties), 3 ok, 4 ok (three invariants, plus the password one lint required), 5 ok (names match the design and SCH-057/058), 6 ok, 7 n/a, 8 ok, 9 ok (`none`), 10 ok (low: under 100 lines, one component, new exports are design-specified), 11 ok (no doc describes the header), 12 n/a, 13 ok, 14, 15 and 17 ok.
- No scratch checkout was made; no processes were started.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-059-fish-components.md
risk: low
questions: 0
