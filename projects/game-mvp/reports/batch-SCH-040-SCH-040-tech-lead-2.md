# Tech-lead gate, batch SCH-040

Decision: PASS. No blockers, no untested hotspots. Draft PR opened.

- PR: https://github.com/NicholasKChoi/schools/pull/36 (base main), new, head 76d37f205e70c069dd578c5ae3e20ad64502d4f8
- Merge risk: medium (shared matcher and create-room schema; backward-compatible, revert undoes it)

## Review focus (copied from the body)
- match.ts:19-27 - lowest entry index wins for a form under two entries - pinned by match.test.ts later-entry/earlier-alias rows (lines 51-66)
- fuzzy.ts:5-33 - swap cost and length thresholds - pinned by fuzzy.test.ts isClose table
- create-room-form.tsx:41-55 - schema issue to message mapping - pinned by create-room-form.test.tsx exact-string tests (234-258)

## Reviewed
main...76d37f2, 14 files, +623/-42 total; non-test source +90/-25 (7 files). Checked invariants (matching stays server-side, aliases live in the host-only answers list, no new read endpoint), irreversibility (aliases optional, old stored prompts valid), security (no new surface).

## Notes
- MAX_PROMPTS 50 to 7 and MAX_ACCEPTED_PER_PROMPT 100 to 250 apply to create validation only; no code re-validates stored rooms, so existing larger rooms are unaffected.
- fuzzy.ts is not called yet (later tickets).
