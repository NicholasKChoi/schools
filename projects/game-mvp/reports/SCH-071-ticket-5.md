# SCH-071 ticket report 5 (re-spec 2)

File: tickets/SCH-071-fish-mirror-reduced-motion.md. The ticket is a standalone Bug (Risk standard, 15 LOC, no dependencies).

The mechanical gap is fixed:
- Context now names `reveal-view.tsx` as a second live caller (`<Fish flip bob />`), beside the lobby tank.
- The `git grep bobflip` list in Scope now includes `src/components/room/reveal-view.test.tsx`.
- Scope updates the lone-answer card's fish-class assertion in `reveal-view.test.tsx` to expect the mirror class plus the plain bob class.
- A new criterion `(respec 2)` requires that assertion. It fails at the base, which renders only the bobflip class.
- Scope says `e2e/look-reveal.spec.ts` is unaffected.
- A `## Re-spec 2` section is appended.

I ran `ticket-lint.py` with `--graph` and `--spec`. It printed nothing, so there were no errors or warnings.

No diagrams, no open questions, no sibling overlap.

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-071-fish-mirror-reduced-motion.md
risk: standard
questions: 0
