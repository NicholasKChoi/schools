# SCH-051 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-051-pack-format-and-unlock-endpoint.md

Summary: "Add the prompt pack format, the password-gated POST /api/packs, and the pack validation test". Feature, web-app, M4, Risk high (it builds the gate behind the "Prompts stay hidden until played" pack exception). About 90 business-logic lines. Depends on none. Branch sch-051-pack-format-and-unlock-endpoint, base origin/main (49bb4b4).

Covered:
- Pack contracts, using the design's exact names: `types.ts` (client-safe), `index.ts` and `unlock.ts` (server-only), the route, the unlock schemas, the `packs_unavailable` 503 code, and the client `unlockPacks`.
- `unlockPacks` check order: unset or blank env gives 503 first, then a UTF-8 byte-length mismatch gives `wrong_password`, then `timingSafeEqual`. Both sides are trimmed.
- `packs.test.ts`: a `checkPack` checker with one failing fixture per content rule, plus a plain loop over `PROMPT_PACKS`. There is no count guard, and `PROMPT_PACKS` ships empty.
- `unlock.test.ts`, `route.test.ts`, and one new `calls` row in `api.test.ts`.
- Two new entries in `SERVER_ONLY_MODULES`.
- A README section for `PACKS_PASSWORD` and `POST /api/packs`.

Diagram: one flowchart of the request path.

Open questions: none.

Overlap: none. C (Classics) adds the first count guard and the `index.ts` and `SERVER_ONLY_MODULES` lines after this ticket. Those edits are not in this ticket's Scope.

Checks:
- ticket-lint with `--spec` passes with no output. It first flagged the new paths, so I marked them `(new)`.
- Risk is high, so the spec-gate self-check is skipped.
- Searches: no test pins the `ErrorCode` or `ERROR_STATUS` key set. The client `ErrorBodySchema` derives its codes from `ERROR_STATUS`. No README mention of packs exists.
- `getPack` is tested against a fixture list because `PROMPT_PACKS` is empty.
- On merge: add the packs contracts to CONTEXT.md Key surfaces.
- No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: SCH-051
risk: high
questions: 0
