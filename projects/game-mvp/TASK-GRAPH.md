# Schools MVP: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SCH-021 | No answer counts as schooled | none | none | web-app | standard | none | | sch-021-no-answer-counts-as-schooled | 153df98d7e37a392b444cb722e8d2098a378ce0d | integrated | | 20 | tickets/SCH-021-no-answer-counts-as-schooled.md |
| SCH-022 | Reveal groups as sections with answer heading | none | none | web-app | standard | SCH-021 | | sch-022-reveal-group-sections-with-answer-heading | 52ae3fe02a88ab8321e3af22955815ac2bf0635d | needs_spec | | | tickets/SCH-022-reveal-group-sections-with-answer-heading.md |
| SCH-023 | Fun phrase per schooled group | none | none | web-app | standard | SCH-022 | | | | spec_ready | | | tickets/SCH-023-fun-phrase-per-schooled-group.md |
