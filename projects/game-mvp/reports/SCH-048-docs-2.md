# SCH-048 docs report

- Ticket: SCH-048
- Branch: sch-048-document-phone-screen-fit
- Tip: 2105b973a7b92c246b121f10ed61cde531a6c570
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-048-document-phone-screen-fit

## Docs touched

- `README.md`: new "Phone screen fit" subsection under Development, before "Room store" (18 lines added).

## Doc claims

- "does not scroll sideways for user-entered text of any allowed length: player names up to `NAME_MAX_LEN` and answers up to `ANSWER_MAX_LEN`": `src/lib/game/limits.ts` (NAME_MAX_LEN = 20, ANSWER_MAX_LEN = 80); `e2e/long-text-wrap.spec.ts` asserts `scrollWidth <= clientWidth` with names and answers at those lengths in the lobby, round, and reveal.
- "The `body` rule in `src/app/globals.css` sets `overflow-wrap: anywhere`": `globals.css` line 24, in the body rule. The spec asserts a computed `overflowWrap` of `anywhere` on answer text.
- "every element inherits it": `overflow-wrap` is an inherited CSS property. The spec's computed-style checks show it on child elements.
- "an unbroken token breaks only when it cannot fit on its own line": `overflow-wrap: anywhere` semantics. Computed `wordBreak` is `normal` in the spec.
- "The one exception by design is the room URL in `src/components/room/lobby-view.tsx`, which uses `break-all`": `lobby-view.tsx` line 57, `<code className="break-all ...">`.
- "A new view ... should inherit the `body` wrap. An element that sets `white-space: nowrap`, or gives a flex or grid child a `min-width`, can defeat it and needs checking at 375 px": a rule for contributors, not a code claim.
- "`e2e/long-text-wrap.spec.ts` checks the lobby, round, and reveal with maximum-length unbroken text at the browser specs' 375 px viewport": the spec file; `playwright.config.ts` line 14 sets the viewport to 375x667.

## Removed claims

None.

## CONTEXT.md Design docs rows

None.

## Checks

- Lint: `commands.lint` covers ESLint and typecheck only, not Markdown; not run, since only README.md changed.
- Codegen: not set.
- Links: the section adds no links. The file paths it cites exist at the branch.
- Only `README.md` changed (`git show --stat`).

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 2105b973a7b92c246b121f10ed61cde531a6c570
