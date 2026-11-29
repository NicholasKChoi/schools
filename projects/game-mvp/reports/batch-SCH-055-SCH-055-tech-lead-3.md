# Tech-lead gate: batch SCH-055-SCH-055

## Decision

No blockers and no untested hotspots, so I pushed the branch and opened a draft PR.

- SCH-055: https://github.com/NicholasKChoi/schools/pull/51, base `main`, `new`, pushed head 267cc92a3223a8fb712e5b69693ede6bffd3abed (draft, title set by `pr.sh create`, body set by `pr.sh body`)

### Merge risk (verbatim)

## Merge risk
**low** - a revert fully undoes it, it changes no API, schema, or product config (only the Playwright test server's env), no critical path, and unit and browser tests pin the unlock, the pick, and the load. Coordination: open #50 changes the same expected pack-id lines in the pack API specs.

### Review focus (verbatim)

## Review focus
- No hotspots: tests pin each risky step. The card replacement (`packCards`, ids from the counter, every old id removed) and `loadPack`'s resets have unit tests. A form test checks that the create request has exactly `password`, `prompts`, and `timerSeconds`. The in-flight, error, and Enter paths of the unlock each have their own test. Merge order with #50: both PRs edit the expected unlocked pack-id list ([`e2e/packs-api.spec.ts`:50](https://github.com/NicholasKChoi/schools/pull/51/files#diff-58deb7723e5165195f1c51dfe76bb075ec966bb9221bd913900d535b6bace6acR50-R50), [`e2e/packs-classics.spec.ts`:30-32](https://github.com/NicholasKChoi/schools/pull/51/files#diff-2fbf5b748a3addf9ac7f68c0956f6bde28e232a2a01052d63f687549280359d5R30-R32)), so whichever merges second keeps the other's version of those lines. Its new `e2e/packs-pop-culture.spec.ts` reads `process.env.PACKS_PASSWORD` and skips when it is unset. Once this PR has merged, that spec must import the shared `e2e/packs-password.ts` constant, or it skips on every run.

## What I reviewed

- Commit range: `ce2060e2385027a388d88507888090e31253fdc3...267cc92` (merge-base with origin/main up to the tip), 4 commits: f8ebdff, b9ad559, ac3d6a1, 267cc92.
- 12 files, +967/-30 in total. The reviewable part is +407/-24, leaving out the unit tests and `src/components/prompt-pack-fixture.ts`.
- I read the full diff of `src/components/prompt-pack-picker.tsx`, `src/components/create-room-form.tsx`, `playwright.config.ts`, `e2e/packs-password.ts`, `e2e/packs-api.spec.ts`, `e2e/packs-classics.spec.ts` and `README.md`.
- I checked the pack and load tests in `create-room-form.test.tsx`: the `packCards` test, the load-over-state table, the exact-keys `createRoom` test, and the disabled-while-drafting/submitting table. I also checked the test list of `prompt-pack-picker.test.tsx` and the e2e spec headers.
- Invariants checked:
  - Prompts stay hidden until played (pack exception): pack content arrives only in the unlock response, and the create request keys are pinned to `password`/`prompts`/`timerSeconds`.
  - One server-side matching function: no client matching was added.
  - No answer shown before the reveal: not touched.
  - Room password gates the room: `api.ts` is unchanged.
- The stack check passes. This is a single member on `main`, and every commit in the range belongs to SCH-055.
- No ticket names a `GitHub issue #<n>`, so the body has no Fixes/Refs line. Dependencies SCH-051/052/053 are all integrated, so the stack footer lists only #51.

## Non-blocking notes

- PR #50 (SCH-054) adds `e2e/packs-pop-culture.spec.ts`. That spec reads `process.env.PACKS_PASSWORD` and has a describe-level `test.skip(configured === undefined)`. This PR sets the password only in `webServer.env`, so once both PRs are on main, that spec will skip on every run without any error. It could also fail with 403 if the shell sets a different value. Whichever PR rebases second should:
  - switch that spec to `e2e/packs-password.ts` and drop its skip guard;
  - take the two-pack expected id list (`["classics", "pop-culture"]`) and the renamed Classics test title at `e2e/packs-api.spec.ts:50` and `e2e/packs-classics.spec.ts:30-32`.
- The browser specs `e2e/prompt-packs.spec.ts` and `e2e/prompt-packs-loaded-cards.spec.ts` find Classics by name, so a second pack does not break them. Classics stays first, which keeps the first-button focus check valid.
- Cleanup of the scratch checkout is reported in the handback.

## Verdict
verdict: OPENED
pr: SCH-055 51 267cc92a3223a8fb712e5b69693ede6bffd3abed new
