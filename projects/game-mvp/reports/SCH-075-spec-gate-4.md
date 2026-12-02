# SCH-075 spec gate, round 4

Checked at origin/main. ticket-lint printed no errors or warnings. Re-read `schemas.ts`, `limits.ts`, `session.ts`, the client test directory, and design/M6.md (Contracts, Behavior rules).

## Notes

- The round-2 gap is closed. The `normalizePackName` criterion is now an observable parity table plus separate limit rows. The tie-break comparison and the `packs` non-array read row are pinned.
- Scope grounding holds: `PromptSchema` is private and `CreateRoomRequestSchema.prompts` is the inline array today. `normalizeName` trims, collapses whitespace, length-checks, then applies NFKC and lowercase, so a shared helper with a per-caller max length is feasible and the parity rows (`ＢＯＢ`, `ﬁsh`) can distinguish no behavior change.
- Contracts match design/M6.md. Invariants are not touched (no server code, nothing rendered). Risk `standard` is right and the LOC estimate is under 400. Unverified assumptions cover the storage-throw, same-tab `storage` event, and `getRandomValues` cases. No doc names saved packs, so there are no stale docs.

## Verdict

verdict: READY
