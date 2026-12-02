# Tech-lead gate: SCH-075

Decision: no blockers, no untested hotspots. Opened draft PR.

## PR

- https://github.com/NicholasKChoi/schools/pull/70 (base main), new, head 453a7b4f0b260da4baf862be3ad719056acaa3e1

## Merge risk
**medium** - `CreateRoomRequestSchema.prompts` now uses the shared `PromptListSchema` (an API request schema, same accepted inputs and issue paths); everything else is new, unused client code and a revert undoes it.

## Review focus
- `src/lib/client/saved-packs.ts:72-98` - save re-reads then writes the whole list; a lossy read would drop packs another tab saved, a failed write must not notify - pinned by `saved-packs.test.ts`: keeps packs another tab wrote after this tab's last read
- `src/lib/client/use-saved-packs.ts:19-26` - snapshot must return the same array while the raw string is unchanged, or `useSyncExternalStore` loops - pinned by `use-saved-packs.test.tsx`: returns the same array across re-renders while the stored string is unchanged

## Reviewed
Range 846ae2c..453a7b4 (2 commits), 8 files, +643/-4 (about +194/-4 non-test). Client-only and shared schema code; no server, route, or room payload change; INVARIANTS (prompts hidden, matching function, room password) untouched. criticalPaths is empty. Tests inspected for the focus entries assert real outcomes.

## Notes
- Non-blocking: `savePack` returns `storage_failed` for invalid input (spec-mandated).

## Verdict
verdict: OPENED
pr: SCH-075 70 453a7b4f0b260da4baf862be3ad719056acaa3e1 new
