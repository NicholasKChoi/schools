# SCH-071 spec-gate report 4

Lint (`ticket-lint.py`): no errors, no warnings. Code read at `origin/main`.

Gate-2 gaps are closed: criteria 2 to 4 now read the computed `scale` and set the inline `transform` on the fish's own element, and Scope names the four-player setup.

## Notes
- The reveal screen's lone-answer cards (`src/components/room/reveal-view.tsx:198`, `<Fish ... flip bob />`) are a second live caller of the flipped, bobbing fish, besides the lobby tank. Context could name it.
- `e2e/look-reveal.spec.ts:181` reads the computed `transform` of the "Floating." fish. That fish sets an inline rotate and has no bob, so it is unaffected. Its schooled fish are neither flipped nor bobbing.

## Spec gaps
- Scope (grep claim and test rule) - `git grep bobflip` also finds `src/components/room/reveal-view.test.tsx:128`, which asserts the lone-answer fish class contains `motion-safe:animate-bobflip`. The ticket's four-file list is wrong, and "Any other test keeps its assertions" would leave that test failing after `Fish` stops emitting the class. An implementer must guess. Fix: add `reveal-view.test.tsx` (the lone-answer card's fish assertion) to Scope's tests to update, so it expects the mirror class and the plain bob class. Correct the "finds only" list to include it. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
