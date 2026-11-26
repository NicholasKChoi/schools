# Schools MVP: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SCH-021 | No answer counts as schooled | none | none | web-app | standard | none | | sch-021-no-answer-counts-as-schooled | 153df98d7e37a392b444cb722e8d2098a378ce0d | integrated | | 20 | tickets/SCH-021-no-answer-counts-as-schooled.md |
| SCH-022 | Reveal groups as sections with answer heading | M2 | M2.1 | web-app | standard | SCH-021 | | sch-022-reveal-group-sections-with-answer-heading | 52ae3fe02a88ab8321e3af22955815ac2bf0635d | blocked | | | tickets/SCH-022-reveal-group-sections-with-answer-heading.md |
| SCH-023 | Fun phrase per schooled group | M2 | M2.1 | web-app | standard | SCH-022 | | | | blocked | | | tickets/SCH-023-fun-phrase-per-schooled-group.md |
| SCH-026 | Remove player (server) | M2 | M2.4 | | high | none | | | | draft | | | tickets/SCH-026-remove-player-server.md |
| SCH-025 | Host review core: reviewed reveal and round drinks | M2 | M2.2 | | high | SCH-023 | | | | draft | | | tickets/SCH-025-host-review-core-reviewed-reveal-and-round-drinks.md |
