# Tech-lead batch SCH-033-SCH-033

Decision: no blockers, no untested hotspots. Draft PR opened.

- PR: https://github.com/NicholasKChoi/schools/pull/21, base main, new, head 16dbfebcd27feb32644f6972950e5d09bdf46a15.

## Merge risk
**low** - one static server-renderable component and two render sites; no public surface, no criticalPaths symbol, revert undoes it, tests pin each render site.

## Review focus
No hotspots: static presentational copy; every render site (home, join gate, each phase for host and player) is pinned by a table test asserting a collapsed details element with the rules text.

## Reviewed
Reduced check (low risk) on `git diff $(merge-base origin/main HEAD)...HEAD`: 6 files, +113/-5 (production +35/-5). Invariants (no answer before reveal, one matching function, prompts hidden) untouched: copy is static and shows no prompt or answer. No schema, security, concurrency, or contract change. Stack check: standalone, only its own task.

## Notes
- The wrapper div around ActiveRoom in room-screen.tsx keeps the component at a stable position per gate; no remount concern found.
- No GitHub issue named by the ticket, so no Fixes/Refs line.
