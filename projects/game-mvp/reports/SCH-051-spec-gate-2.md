# SCH-051 spec-gate report (2)

Checked at origin/main. The ticket has no Depends-on. `ticket-lint.py` exited 0 with no errors or warnings.

## Notes

- Items 1, 3 to 5, 7 to 9, 12, 14, 15, 17 pass.
  - Every existing file and helper the scope names exists at the base: `parseBody`, `jsonResponse`, `errorResponse`, `getDraftDeps`, `normalizeAnswer`, `parseAnswerLines`/`formatAnswerLines`, `Prompt`, `PASSWORD_MAX_LEN`, `MAX_PROMPTS`, `SERVER_ONLY_MODULES`, and the `calls` table in `api.test.ts`.
  - The names match design/M4.md Contracts.
  - Risk `high` is right. `criticalPaths` is empty, but the password gate and the secrecy invariant make it high.
  - The ticket has one request field and adds no rule exception. The Prompts-hidden pack exception is already in INVARIANTS.md.
- The design says `SERVER_ONLY_MODULES` gains four pack modules. The ticket adds two (`index`, `unlock`), and the pack-file tickets add the other two. This is consistent.
- Docs: README line 77 to 79 (Answer drafting) is the only place env vars are documented. Nothing else goes stale.

## Spec gaps

- Scope / Existing tests - the ticket says no test pins the `ErrorCode` list or `ERROR_STATUS` keys as a set. `src/lib/game/errors.test.ts` does. It holds `designStatus: Record<ErrorCode, number>` (so typecheck fails without the new key), `covers exactly the ${codes.length} codes of the design` (asserts the exact key set), and an `it.each(codes)` status/body table. The implementer would have to find and change this test unprompted, against the ticket's "none" claim. Fix: add `src/lib/game/errors.test.ts` to the changed files, adding `packs_unavailable: 503` to `designStatus`. Reword the "Existing tests" paragraph and the last-but-one criterion (the "error-code set, if any is found" clause) to name this test. [mechanical]
- Acceptance criteria / "no file under `src/lib/packs/` other than `packs.test.ts` fixtures holds pack prompt content" - this is a search or reviewer check over code, and `unlock.test.ts` and `route.test.ts` also hold fixture packs. Fix: drop that clause. The test of the route with the real `PROMPT_PACKS` returning `packs: []` already covers the emptiness. [mechanical]
- Acceptance criteria / "No INVARIANTS.md regressions: ... pack contents reach a response only through `POST /api/packs`" - this is the ticket's central secrecy hotspot (Prompts stay hidden until played, with its M4 pack exception). Only a reviewer reading the diff can confirm it, and `PROMPT_PACKS` is empty so no content test can leak. tech-lead returns `NEEDS_SPEC` for an untested hotspot at `high` risk. Proposed fix: add a test criterion in `server-only-boundary.test.ts` (or the packs tests) that fails when any module other than `src/app/api/packs/route.ts` and `src/lib/packs/*` imports `src/lib/packs/index` or `src/lib/packs/unlock`. That covers room routes, the `/api/rooms` response builders, and `src/lib/game/*`, not only `"use client"` files. Also add a criterion that `src/lib/packs/types.ts` has no `server-only` import, `node:*` import, or import of `index`/`unlock`, and that `schemas.ts` imports from `packs/types` only.
- Acceptance criteria / "`src/lib/packs/types.ts` and `src/lib/game/schemas.ts` import no server-only module ... (typecheck and `npm run build` pass)" - neither the build nor the typecheck fails if `schemas.ts` imports `PROMPT_PACKS`, because the vitest alias stubs `server-only` and the build only fails for a graph a client component reaches. It is therefore not a check that can fail. It is covered by the test proposed in the previous gap. Fix: replace "typecheck and build pass" with that test. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 4 owner=0 mechanical=3
