# SCH-033 implementer-4 (Rework 1)

- Ticket SCH-033, branch sch-033-how-to-play-explainer, tip 16dbfebc (unchanged; no code change needed), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-033-how-to-play-explainer.
- checkout.sh task: reused, tip unchanged, no origin branch ref, so no own-commit check needed.

## Rework fixes
- [x] Image break: in the `mutate-SCH-033` scratch, `src/components/how-to-play.tsx` got `<img alt="x" src="data:," />` inside `<details>` (before `<summary>`). `npx vitest run src/components/how-to-play.test.tsx`: `adds no link or image` failed at `how-to-play.test.tsx:34` (`expect(screen.queryAllByRole("img")).toEqual([])`, received the `<img alt="x">`); 7 other tests passed. The link assertion on line 33 passed under this break, so the img assertion fails on its own. The assertion can fail, so it stays unchanged. Scratch file reset (`git checkout --`, `git diff --exit-code` clean).
- [x] Lint, typecheck, full tests in the task checkout: clean (`npm run lint && npm run typecheck && npm test`: 32 files, 753 passed, 58 skipped, 0 failed).

## Mutation record
- Breaks ran only in the `mutate-SCH-033` scratch (provisioned with `npm ci`); scratch removed.
- tree-record.sh on task checkout before and after: status listing empty both times, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f both times, match.
- Prior link-assertion break stands from the earlier record (not re-run here).

## Other
- Files touched: none. No commit made (nothing to change). No doc claims, pinned outputs, or pre-existing test edits.
- Invariants: unaffected. Unverified assumptions added: none. Out-of-scope findings: none.
- Status: needs_review
