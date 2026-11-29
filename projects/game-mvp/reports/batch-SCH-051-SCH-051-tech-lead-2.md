# Tech-lead gate: batch-SCH-051-SCH-051

## Decision

No blockers and no untested hotspots. I pushed the branch and opened a stacked draft PR.

## Opened PRs (bottom to top)

- https://github.com/NicholasKChoi/schools/pull/48 - base `main` - new - head 80b50487a29d8e8e04fd2252597b97bb9229a45d

### Merge risk
**high** - security-relevant code: a new password gate (`src/lib/packs/unlock.ts`) that decides when hidden pack content reaches the browser.

### Review focus
- [`src/lib/packs/unlock.ts:16-27`](https://github.com/NicholasKChoi/schools/pull/48/files#diff-1971fc0a3e08ce74970c016072c4996f3826d3a1ad935ac06578498aad227be7R16-R27) - if the unset/blank check ran after the compare, or the trim or byte-length check were wrong, an unconfigured deploy could unlock with an empty or whitespace password, or a multi-byte password could crash the compare with a `RangeError` (500) - check the blank-env throw comes first and the length guard precedes `timingSafeEqual` - pinned by [`src/lib/packs/unlock.test.ts`: throws packs_unavailable when the configured password is %s / throws wrong_password for %s](https://github.com/NicholasKChoi/schools/pull/48/files#diff-f32d8efcf173812cc8b422744e5a69dbc492d27f0f6a1fce8cfe71a8a17d3c83R30-R56)
- [`src/app/api/packs/route.ts:6-13`](https://github.com/NicholasKChoi/schools/pull/48/files#diff-a31881ce4ee58e67124ff22148c36f1719b182a3961d023ac754a204a869670cR6-R13) - a response without `no-store` could let a shared cache serve the unlocked packs to a client that never sent the password - check both the success and error paths go through `jsonResponse`/`errorResponse` - pinned by [`src/app/api/packs/route.test.ts`: returns 200 with the shipped (empty) pack list, no-store, on every right call](https://github.com/NicholasKChoi/schools/pull/48/files#diff-e36caa82d2df17e87d134362d1697e38e6392234268b20fd375ac7611b1374efR35-R42)

The PR title was set by `pr.sh create`. The body was set by `pr.sh body` ("body #48 rewritten"). The body has no issue line because the ticket Source names no `GitHub issue #<n>`. It has no Preview checks because the ticket lists `Unverified assumptions: none`. The stack footer lists only #48: SCH-051 has no dependencies, and no dependent task has a PR yet.

## What I reviewed

- Commit range: `49bb4b468930dba40d777d2b8404e30eb089e31d...80b50487a29d8e8e04fd2252597b97bb9229a45d` (3 commits: 09d4b8d feat, fb0ec59 docs, 80b5048 test).
- Files: 15 files, +634/-0 in total. Hand-written logic is +80/-0: `src/lib/packs/{unlock,index,types}.ts`, `src/app/api/packs/route.ts`, `src/lib/game/{schemas,errors}.ts`, `src/lib/client/api.ts`. Tests, the e2e spec, and README make up the rest.
- Checked against INVARIANTS.md:
  - Prompts stay hidden until played: under the M4 pack exception, packs reach the browser only through `POST /api/packs` after the password, and no room payload touches them. The boundary test pins that the pack list has no importer outside the packs directories.
  - Room password gates the room: no room path changed.
  - One server-side matching function: matching is untouched.
  - No answer shown before the reveal: no UI changed.
- Checked against the M4 Safety and contracts section: it is consistent. The PROJECT.md Open questions (timer length, normalization rules) are not touched.
- Stack check: there is one member on `origin/main`, and its diff holds only its own task.
- Pack-content auto-merge decision: this PR adds no `src/lib/packs/<pack>.ts` content file, only `index.ts`, `types.ts`, and `unlock.ts` infrastructure with an empty `PROMPT_PACKS`.

## Non-blocking notes

- `unlockPacks` returns `wrong_password` early when the byte lengths differ, so response timing can leak the password's length. The ticket specifies this order. Given the Decisions (a light gate, players not malicious), the impact is negligible.
- There is no rate limit on password guesses. This is a deliberate, in-ticket out-of-scope item, not a question answered unilaterally.
- `e2e/packs-api.spec.ts` only runs its 403 and 200 cases when `PACKS_PASSWORD` is set in the Playwright process environment. `playwright.config.ts` does not set it, so in a default run those cases skip and only the 400 and 503 cases run. The unit tests cover the 403 and 200 paths.
- The README addition is accurate after the rework (validation runs before the 503).

## Verdict
verdict: OPENED
pr: SCH-051 48 80b50487a29d8e8e04fd2252597b97bb9229a45d new
