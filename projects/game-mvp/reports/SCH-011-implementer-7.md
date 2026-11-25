# SCH-011 implementer report (7): Rework 1

- Ticket: SCH-011 (create-room home page), rework pass for Rework 1 (review-6)
- Branch: `sch-011-create-room-home-page` (local only)
- Tip SHA: `912e94382d6c0bc203acad85d9c5c6380c6c05af`. It has not changed: the fix asked for no production change and no test change, so there is no new commit.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-011-create-room-home-page`
- `checkout.sh task ... sch-011-create-room-home-page origin/main` printed `reused ... 912e943...`.
- Own-commit check: skipped. The checkout has no `origin/sch-011-create-room-home-page` ref (`git rev-parse --verify` failed before the call), and the tip after the call equals the tip before it.

## Required fixes

- [x] Kept the assertion `expect(createRoomMock).toHaveBeenCalledTimes(1)` at `src/components/create-room-form.test.tsx:78`. Ran the requested break (recorded below). It failed at line 78. No production change.

## Files touched

- None in the code repo.
- Ticket: ticked the Rework 1 Required-fixes box.

## Mutation check

- Scratch: `mutate-SCH-011`, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-011 sch-011-create-room-home-page sch-011-create-room-home-page` at 912e943. The task checkout's status listing was empty, so there was nothing to copy or commit in the scratch.
- Provisioning: `npm ci` through `run.sh`. There is no codegen and no acceptance setup.
- Break r1:
  - What changed: at `src/components/create-room-form.tsx:173` (`handleSubmit`), I inserted `void createRoom(parsed.data);` before `const result = await createRoom(parsed.data);`.
  - Command: `npx vitest run src/components/create-room-form.test.tsx -t 'sends the typed fields with answers parsed per line and no extra keys'`
  - Result: 1 failed, 12 skipped. `AssertionError: expected "vi.fn()" to be called 1 times, but got 2 times` at `src/components/create-room-form.test.tsx:78:28` (`expect(createRoomMock).toHaveBeenCalledTimes(1)`).
  - Reset: `git checkout -- src/components/create-room-form.tsx && git diff --exit-code` printed RESET OK.
- Scratch removed with `checkout.sh remove "$PROJECT_DIR" mutate-SCH-011` (`removed ...`).
- Tree record of the task checkout:
  - before: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`
  - after: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`
  - They match.

## Stages (task checkout, unchanged tip)

- codegen: not set.
- `npm run lint && npm run typecheck`: clean.
- `npm test`: 16 files, 374/374 pass.
- `npm run build`: not rerun, because the tree is identical to the tip that report 5 built (it passed there with the Google Fonts hosts allowed).

## Pre-existing tests edited

None.

## Doc claims, pinned outputs, unverified assumptions

None added.

## Invariant check

Unchanged from report 5, because the code is unchanged. All four invariants are upheld.

## Out-of-scope findings

None new.

## Status

`needs_review`
