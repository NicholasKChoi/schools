# SCH-070 docs report

- Ticket: SCH-070. Branch: sch-070-document-join-button-name. Tip: 4e1809f5dbb8c3ec45a21191526b67f36c6d447b
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-070-document-join-button-name (created fresh from origin/main; no own-commit check needed)

## Docs touched

- `README.md`: one paragraph appended after the Tone table (6 lines added, nothing else edited).

## Doc claims

- "The join button in `src/components/room/join-form.tsx` is named by its visible text, "Dive in" and "Diving in…" while submitting, and carries no `aria-label` of its own." True: `join-form.tsx:121-127` has no `aria-label`; its text is `{submitting ? "Diving in…" : "Dive in"}`. `grep aria-label` over the file returns nothing.
- "A speech-control user says the words they see, so a button's accessible name must contain its visible text; a button whose copy changes keeps its name in step by not overriding it." Rationale, true of the code: the name comes from the content.
- "The unit test in `src/components/room/join-form.test.tsx` queries the button by role and name in both states." True: lines 105-116 use `getByRole("button", { name: "Dive in" })` and `{ name: "Diving in…" }`.

No claim about other buttons.

## Removed claims

None.

## CONTEXT.md Design docs rows

None.

## Checks

- Lint (`npm run lint && npm run typecheck`) does not check Markdown; not run. A markdownlint attempt via npx failed on a read-only npm cache, so no Markdown lint ran.
- No codegen. No links added.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 4e1809f5dbb8c3ec45a21191526b67f36c6d447b
