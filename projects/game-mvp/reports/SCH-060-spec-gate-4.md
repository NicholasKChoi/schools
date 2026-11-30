# SCH-060 spec gate 4

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-060-voice-pass.md (standard risk, Feature, M5). I read code at `origin/main` after `git fetch`. SCH-057 and SCH-058 are the dependencies, and I did not re-read them: gate 2 already confirmed the contracts this ticket uses.

`ticket-lint.py` printed no errors. It printed 15 sibling-overlap warnings and 1 review-only warning, the same set gate 2 judged fine. SCH-060 does not edit the home page. The `README.md`, `docs/`, `origin/main` and `e2e/helpers.ts` hits come from prose or are imports. The `room-screen.test.tsx` and `long-text-wrap.spec.ts` overlaps are mechanical. The review-only warning is on the README Tone criterion, which is a doc no test can run, so a reviewer may confirm it.

## Gate 2 gap (How to play): closed

- Scope 9 now states a content rule. The bullet about matching another player's answer contains "schooled" and no "drink". The "No answer counts as schooled too." bullet stays. The proposed bullet "Match someone and you joined a school. You got schooled." meets the rule.
- Criterion 13 and Scope 11 replace the old `/matches someone else.*schooled.*drink/i` row, which still exists at the base (`how-to-play.test.tsx:21`), with a content test.
- The page description keeps "got schooled" and drops "drinks", which `layout.test.ts` checks.
- At the base, "drink" appears in the product code outside `src/lib` only in `how-to-play.tsx` (line 9) and `layout.tsx` (line 7). Everything else is the per-player "N drinks" count, which the ticket leaves alone and the Tone rule allows. The "no drink in any letter case" criterion therefore holds in the end state.

## Other checks

- **Loading step:** Scope 12 now seeds the `schools:session:<roomId lowercase>` key with `page.addInitScript`, the approach `e2e/confirm-action-focus.spec.ts` uses. The step can reach the loading state.
- **Tone section:** it now says it governs in-game copy, so the README product line no longer contradicts it.
- **Items 1 to 17:** nothing new since gate 2.
  - Open questions: none.
  - Risk `standard` fits.
  - Size is about 65 lines.
  - `On merge: none` is valid.
  - Unverified assumptions: none needed.
  - Throwaway work and rule exceptions: no issue.

## Notes (non-blocking)

- The join button's accessible name "Join" differs from its visible text "Dive in". This is owner decision B1 and breaks the label-in-name guideline. Say so in the PR.
- The new `src/app/layout.test.ts` needs SCH-064's Vitest stub of `next/font`. SCH-064 already lists it.
- SCH-060 and SCH-061 both edit `room-screen.test.tsx`. The conflicts are mechanical.

## Verdict
verdict: READY
