# SCH-075 implementer report 5

- Ticket: SCH-075, branch `sch-075-saved-pack-storage`, base `origin/main` (846ae2c)
- Tip: 453a7b4f0b260da4baf862be3ad719056acaa3e1 (two commits: feature, then test tightening)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-075-saved-pack-storage

## Files touched

- `src/lib/game/limits.ts`: `MAX_SAVED_PACKS` (20), `SAVED_PACK_NAME_MAX_LEN` (30).
- `src/lib/game/schemas.ts`: exports `PromptSchema`; adds `PromptListSchema` (used by `CreateRoomRequestSchema.prompts`), `SavedPackSchema`, `SavedPack`, `SavedPacksFileSchema`, `normalizePackName`; `normalizeName` and `normalizePackName` share private `foldName(raw, maxLen)`.
- `src/lib/client/saved-packs.ts` (new): `SAVED_PACKS_KEY`, `SavePackResult`, `readSavedPacks`, `savePack`, `deleteSavedPack`, `subscribeSavedPacks`.
- `src/lib/client/use-saved-packs.ts` (new, `"use client"`): `useSavedPacks`, snapshot cached by raw string, module-level frozen `[]` server snapshot.
- `src/lib/game/schemas.test.ts`: new describes for `PromptListSchema`, `normalizePackName` (incl. parity table), `SavedPackSchema`, `SavedPacksFileSchema`. No existing assertion edited.
- `src/lib/client/saved-packs.test.ts`, `use-saved-packs.test.tsx`, `saved-packs.imports.test.ts` (new).

## Tests

- Targeted: `npx vitest run src/lib/client src/lib/game/schemas.test.ts`: 9 files, 325 passed.
- Full `npm test`: 64 files, 1956 passed, 63 skipped (Redis store suites, environmental per REPO.md Tooling gaps), 0 failed. This ran before the test-tightening commit; the targeted run after it passes.
- Invariants encoded: `CreateRoomRequestSchema` tests unchanged and green (schema change neutral); storage never throws; stored value untouched on read and on failed or refused writes; save re-reads before writing; one write per save; notify only after a successful write; id never from `crypto.randomUUID`; snapshot identity stable while the raw string is unchanged.
- No acceptance spec added or edited (ticket names none).
- Pre-existing tests edited: none.

## Doc claims

- `schemas.ts:SavedPacksFileSchema` comment: "Entries stay unknown here so one bad pack does not discard the others." True: `packs: z.array(z.unknown())`, entries validated one by one in `saved-packs.ts:parseStored`.
- `saved-packs.imports.test.ts` comment: "Vitest aliases "server-only" to an empty stub, so without this throwing mock a server-only import passes silently." Copied from `use-room-state.imports.test.ts`; both mutation runs adding `import "server-only"` made it fail.

## Pinned outputs

- `normalizePackName("  Friday   CREW ")` gives `{ name: "Friday CREW", nameKey: "friday crew" }`; `"ＢＯＢ"` / `"ﬁsh"` parity with `normalizeName` (nameKey `bob` / `fish`).
- Replace stores the normalized name (`" friday "` gives `"friday"`, `Friday` pack's id kept).

## Mutation checks

`mutation-items.sh` ran at the earlier tip: `at b9a3aec83cffbc64a7b9b3dde590874329aa42f0 f66d750b85e4b742`. Test files then changed (removed one redundant assertion in each of two tests, removed one parity row, split one test into two, changed one SavedPackSchema row). Re-run at the final tip: `at 453a7b4f0b260da4baf862be3ad719056acaa3e1 c5cf8ef092538c59`. The table below was built from the final tip. Line numbers are those of the final test files, taken from the failing stack frame (`saved-packs.test.ts` unless noted; `uses` = `use-saved-packs.test.tsx`, `sch` = `schemas.test.ts`). Where a break makes `setItem` or `getItem` throw through the unit (the "no try/catch" breaks), the stack's first frame is the mock's throw line; the item's own call line is named in that row.

Checks ran in a `mutate-SCH-075` scratch (`checkout.sh scratch`, `npm ci` run via run.sh there, no codegen set), driven by a script in the scratchpad that applied each break, ran the three test files, and ran `git checkout -- .`. `tree-record.sh` on the task checkout before (at b9a3aec, clean) and after (at 453a7b4, clean): empty status listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. The task checkout was clean and committed throughout, so the match is not affected by the test-tightening commit.

| item | break (file, change) | failing line |
|------|----------------------|--------------|
| read absent key (test 46) | saved-packs.ts parseStored: absent key returns a fake valid-shaped pack | 47 |
| read invalid JSON row | parseStored JSON catch returns a fake pack | 58 |
| read non-object row (`5`) | `!file.success` returns fake when value is a number | 58 |
| read `null` row | same, when value is null | 58 |
| read `v: 2` row | schemas.ts `v: z.literal(1)` to `z.number()` | 58 |
| read packs non-array row | `packs` gets `.catch([valid pack])` | 58 |
| stored string left alone, all 5 rows (line 59) | readSavedPacks removes the key when the result is empty | 59 (each row) |
| getItem throws (64) | readSavedPacks without try/catch | 64 |
| drops invalid entries (71) | skip `SavedPackSchema` parse | 71 |
| newer of duplicates (77) | keep the first duplicate seen | 77 |
| newer, either storage order (82) | last duplicate seen wins | 82 |
| order savedAt desc (87) | savedAt ascending | 87 |
| ties by name (87) | name comparison reversed | 87 |
| new pack appends (92) / replaced false (100) | returns `replaced: true` | 100 |
| 32-hex id (102) | id from `crypto.randomUUID()` (stubbed away); also 8 bytes | 102 |
| savedAt is `now` (103) | `savedAt: 0` | 103 |
| two saves differ (104) | constant 32-zero id | 104 |
| randomUUID never called (105) | extra `crypto.randomUUID()` call, result ignored | 105 |
| stored list after append (106) | write `[pack]` only | 106 |
| default now (112) | default `0` | 112 |
| replace flag (119) | returns `replaced: false`; exact-name match (rejected alternative, `p.name === normalized.name`) | 119 |
| replace fields (120) | new id; raw name; old savedAt; old prompts (four breaks) | 120 each |
| one pack after replace (126) | replace appends instead | 126 |
| too_many at cap (131) | `>` instead of `>=` | 131 |
| cap leaves store (132) | too_many path rewrites the store | 132 |
| replace at cap result (138) | cap check without `!replaced` | 138 |
| replace at cap length (139) | replace appends instead | 139 |
| storage_failed on throwing setItem (145) | catch returns true | 145 |
| stored unchanged on failed write (146) | removeItem before setItem inside try | 146 |
| invalid input rows (155): blank | `name.length < 0` | 155 |
| over-limit name | pack limit 100 | 155 |
| empty prompt list | `PromptListSchema.min(0)` | 155 |
| invalid prompt | PromptSchema text `z.string()` | 155 |
| (and normalized-null / parse-failure checks dropped) | removed checks | 155 |
| fresh file over corrupt store (166) | JSON catch returns an old pack | 166 |
| fresh file over other version (166) | `v` accepts any number | 166 |
| keeps other tab's packs (177) | save uses the list from the last read instead of re-reading | 177 |
| writes de-duplicated (183) | no dedupe (key includes id) | 183 |
| keeps newer duplicate (184) | first duplicate wins | 184 |
| writes once (190) | second `setItem` | 190 |
| delete removes present (198) | filter inverted | 198 |
| delete absent writes nothing (205) | guard removed | 205 |
| delete with throwing setItem: not throw (212) | write without try/catch | call at 212 (mock throw reported at 211) |
| delete stored unchanged (213) | removeItem before setItem | 212/213 (throws path), own check 213 under the 146 break |
| delete persists de-dup (218) | no dedupe / first wins | 218 |
| notified after save and delete, readable (236) | notify before write | 236 |
| not notified on failed write (245) | notify in the failure branch | 245 |
| not notified on absent delete (254) | delete guard removed | 254 |
| storage event rows (266) | packs key: key check removed (`=== null` only); null: `=== SAVED_PACKS_KEY` only; other key: always call | 266 per row |
| unsubscribe (275) | listener kept; window listener kept (two breaks) | 275 |
| hook server snapshot (24) | server snapshot reads storage | 24 |
| hook initial `[]` (29) | absent key returns fake pack | 29 |
| hook lists after save (35) | never subscribes; snapshot always empty; cache never refreshes | 35 |
| hook drops after delete (37) | delete writes without notifying | 37 |
| hook pre-check length (44) | snapshot always empty | 44 |
| hook same instance (46) | cache reset on every render | 46 |
| hook no cache at all (new array per call) | `if (true)` in getSnapshot | tests error inside `renderHook` (React's getSnapshot-must-be-cached check); no assertion line, whole tests fail |
| hook new array on change (59) | snapshot cached forever / never subscribes | 59 |
| hook contents after change (60) | `slice(0, 0)` copy | 60 |
| imports test, both its (7 / 14, 20) | `import "server-only"` in each module; renaming each export | 7 (import) and 14, 20 (assertions) |
| sch PromptListSchema rows (290) | `.min(0)`; `.max(MAX+1)`; `.max(MAX-1)`; `.min(2)` | 290 for no prompts, one past limit, at limit, one prompt |
| sch alias `\|` path, list (299) | refine on answer form gets `{ path: ["q"] }` | 299 |
| sch alias `\|` path, create (300) | extra issue added to `CreateRoomRequestSchema.prompts` | 300 |
| sch normalizePackName rows (316) | no lowercase; limit `-1`; limit `+1`; `< 0` min (blank and empty); no trim (blank) | 316 per row |
| sch over NAME_MAX_LEN accepted (321 / 322 / 323) | `SAVED_PACK_NAME_MAX_LEN = 20`; `normalizeName` limit `+1`; `normalizePackName` uses NAME_MAX_LEN (rejected alternative) | 321 / 322 / 323 |
| sch parity precondition (334) | `normalizeName("ﬁsh")` returns null | 334 |
| sch parity rows (335) | pack fold without NFKC (`ＢＯＢ`, `ﬁsh`); without lowercase (`MiXeD cAsE`); without collapse (`  Bob   Smith `, `a\t\n b`): a copied-folding implementation | 335 per row |
| sch SavedPackSchema rows (357) | name no trim; name max -1; max +1; min 0; savedAt positive; allows negative; allows fraction; id min 0; id max 63; id max 65; id min 5; PromptListSchema min 0; PromptSchema text any | 357 per row (padded, blank, at limit, over limit, zero, negative, fractional, empty id, 64, 65, valid, empty prompts, invalid prompt) |
| sch SavedPacksFileSchema rows (367) | `.max(1)`; `v: z.number()`; `packs: z.unknown()` / `.catch` | 367 per row |

Row/assertion deletions made because no break could fail them: the `not.toContain("old")` assertion, the `readSavedPacks` re-check inside the throwing-delete test, and a `plain` parity row.

## Codegen, build, lint

- Codegen: not set. Build: `npm run build` passes. Lint and typecheck (`npm run lint && npm run typecheck`): zero issues.
- Runtime check: installed node v24; no `engines` mismatch observed.

## Invariant check

- Prompts stay hidden until played: no server code or room payload touched; `POST /api/rooms` takes `PromptListSchema` with the same accepted inputs and issue paths (every `CreateRoomRequestSchema` test passes unchanged; path asserted at `schemas.test.ts:300`).
- One server-side matching function: no answer matching touched.
- Room password gates the room: untouched.
- Shared-module rule: `schemas.ts` and `limits.ts` import nothing server-only or `node:*`; lint passes with the per-file rules.

## Unverified assumptions added

None; the ticket's list already covers the throwing storage fake, `storage` events firing in other tabs only, and `crypto.getRandomValues` on plain http. One further behavior relied on and faked: `Array.prototype.map` copy rather than `.with` (chosen to avoid older-Safari gaps; no fake needed).

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 453a7b4f0b260da4baf862be3ad719056acaa3e1
