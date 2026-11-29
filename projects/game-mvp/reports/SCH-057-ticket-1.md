# SCH-057 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-057-chalkboard-tokens.md

Summary: "Add the chalkboard tokens, move every component onto them, and add the bubble loader and e2e theme helpers". Feature, web-app, M5, risk standard, no dependencies. About 145 business-logic lines (110 in `globals.css`, 35 in `bubble-loader.tsx`). The roughly 150 changed class lines are UI styling and are not counted. It covers:
- the light and dark token set from the mockup;
- the `@theme inline` color and font keys, with the `var(--font-*-face, "<family>")` fallback;
- the eight keyframes with `--animate-*` keys, and the reduced-motion backstop;
- the body and heading base rules;
- `BubbleLoader` and `LoadingStatus`, defined but not placed;
- the palette swap across every component;
- `expectFitsBothThemes` and `expectStillUnderReducedMotion`;
- `e2e/look-home.spec.ts` and a palette-guard unit test.

No existing test pins a color class, `dark:`, or a font (searched). The README's `overflow-wrap` statement stays true, and a criterion keeps it.

Diagrams: none (single-component, no control loop).

Open questions: none.

Notes for the manager:
- No overlap with SCH-058 (it touches `types.ts`, `service.ts`, `rules.ts`, the fixture, and `fish-color.ts`; this ticket touches none of them).
- Small throwaway: the class swap touches the fun-phrase line in `reveal-view.tsx`, which the reveal ticket (E) deletes. The plan already accepts this rework, and the palette-guard test needs it.
- The plan lists `countdown.tsx` and `summary-view.tsx` for the swap. They hold no palette classes at the base, so Scope says so.
- Design choices I made so later tickets get a working base:
  - The keyframes are plain `@keyframes`, so they always reach the built CSS.
  - The backstop must beat class selectors.
  - Base rules for `h1` (display font), other headings (body font, bold), `a`, and `:focus-visible` come from the mockup.
- A reviewer should note that no page runs a Tailwind animation utility until D places `BubbleLoader`, so that path is listed under Unverified assumptions.
- Lint: `ticket-lint.py --spec` passed after I fixed two path warnings (a state-dir mockup path and a new test file path). The ticket is `standard`, so spec-gate runs the checklist and I did not self-check.
- No scratch checkout was created.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-057-chalkboard-tokens.md
risk: standard
questions: 0
