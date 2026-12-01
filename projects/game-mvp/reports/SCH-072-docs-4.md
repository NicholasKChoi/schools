# SCH-072 docs report 4 (Rework 1)

- Ticket: SCH-072, branch `sch-072-document-fish-flip-bob`, tip `ef488bbc2da90deb532efe28baa2398fe2342f35`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-072-document-fish-flip-bob`
- Checkout call: reused, tip before 2ad18812; the branch had no `origin/<branch>` ref, so the own-commit check was skipped.

## Docs touched

- `README.md`: restored the heading `### Screen stays awake while a round is answered` between the Fish motion props section and "A phone's auto-lock ...", with a blank line before and after. Nothing else changed.

## Doc claims

None added. The heading is the text already at `main:README.md:56`.

## Removed claims

None. `git diff main -- README.md` has no deleted lines.

## CONTEXT.md Design docs rows

None.

## Checks

- Lint, codegen, link check: not run. The change is one heading line and adds no links or generated docs.
- The diff against main shows only additions.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: ef488bbc2da90deb532efe28baa2398fe2342f35
