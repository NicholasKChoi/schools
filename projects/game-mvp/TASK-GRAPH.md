# Schools MVP: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SCH-021 | No answer counts as schooled | none | none | web-app | standard | none | | sch-021-no-answer-counts-as-schooled | 153df98d7e37a392b444cb722e8d2098a378ce0d | integrated | | 20 | tickets/SCH-021-no-answer-counts-as-schooled.md |
| SCH-022 | Reveal groups as sections with answer heading | M2 | M2.1 | web-app | standard | SCH-021 | | sch-022-reveal-group-sections-with-answer-heading | 67652377104c587dfd49ac9806a8a07adf6455c0 | integrated | 1 | 22 | tickets/SCH-022-reveal-group-sections-with-answer-heading.md |
| SCH-023 | Fun phrase per schooled group | M2 | M2.1 | web-app | standard | SCH-022 | | sch-023-fun-phrase-per-schooled-group | a18874f1fa5f57379c738f5630f0e17d80d24ed2 | integrated | 1 | 23 | tickets/SCH-023-fun-phrase-per-schooled-group.md |
| SCH-026 | Remove player (server) | M2 | M2.4 | web-app | high | none | | sch-026-remove-player-server | 3bfccff | integrated | 1 | 24 | tickets/SCH-026-remove-player-server.md |
| SCH-025 | Host review core: reviewed reveal and round drinks | M2 | M2.2,M2.3 | web-app | high | SCH-023 | | sch-025-host-review-core | d43409f3bfde46ed5ab93b32e6ce010c253a8711 | integrated | 1 | 25 | tickets/SCH-025-host-review-core-reviewed-reveal-and-round-drinks.md |
| SCH-027 | Review and drinks in the service | M2 | M2.2 | web-app | high | SCH-025,SCH-026 | | sch-027-review-and-drinks | 7c05760ff9bf8a0de6192023b52efd770a4e233b | integrated | | 26 | tickets/SCH-027-review-and-drinks-in-the-service.md |
| SCH-028 | Reveal review controls and rejected section | M2 | M2.2 | web-app | standard | SCH-025 | | sch-028-reveal-review-controls | 5f80411be8347272abed198d840b75c282563caf | integrated | 2 | 27 | tickets/SCH-028-reveal-review-controls-and-rejected-section.md |
| SCH-029 | Skip prompt and end game early (server) | M2 | M2.4 | web-app | high | SCH-027 | | sch-029-skip-prompt-end-game | 2dd8d09cf6c6be0054f29393e251ffa05a5475cd | integrated | 1 | 28 | tickets/SCH-029-skip-prompt-and-end-game-early-server.md |
| SCH-030 | Drink tally UI and end summary | M2 | M2.3 | web-app | standard | SCH-027 | | sch-030-drink-tally-end-summary | ce04137e912862094afcea80884170ba7e728e75 | integrated | 1 | 30 | tickets/SCH-030-drink-tally-ui-and-end-summary.md |
| SCH-031 | Rejoin proof: stored session resumes every phase | M2 | M2.5 | web-app | standard | SCH-027 | | sch-031-rejoin-proof | 4fb9b018a2dd810d11dc009e915e647914dd2a3d | integrated | 1 | 29 | tickets/SCH-031-rejoin-proof-stored-session-resumes-every-phase.md |
| SCH-032 | Host controls UI: skip, end, remove | M2 | M2.4 | web-app | standard | SCH-026,SCH-029,SCH-030 | | sch-032-host-controls-ui | c5e39991ca9833d945dfe538ac1067fa552df587 | integrated | 2 | 31 | tickets/SCH-032-host-controls-ui-skip-end-remove.md |
| SCH-033 | How to play explainer | none | none | web-app | low | none | | sch-033-how-to-play-explainer | 16dbfebcd27feb32644f6972950e5d09bdf46a15 | integrated | 1 | 21 | tickets/SCH-033-how-to-play-explainer.md |
| SCH-037 | removePlayer never lands on a due round | none | none | | high | none | | sch-037-remove-player-never-lands-on-a-due-round | | integrated | 1 | 35 | tickets/SCH-037-remove-player-never-lands-on-a-due-round.md |
| SCH-038 | Shared room view fixture in component tests | none | none | | low | none | | sch-038-shared-room-view-fixture-in-component-tests | | integrated | | 34 | tickets/SCH-038-shared-room-view-fixture-in-component-tests.md |
| SCH-039 | Playwright acceptance harness | none | none | | standard | none | | sch-039-playwright-acceptance-harness | | integrated | | 33 | tickets/SCH-039-playwright-acceptance-harness.md |
| SCH-040 | Add aliases to accepted answers, the fuzzy closeness functions, and the new prompt and entry limits | M3 | M3.2 | | standard | | | sch-040-aliases-and-fuzzy-closeness | 76d37f205e70c069dd578c5ae3e20ad64502d4f8 | integrated | 1 | 36 | tickets/SCH-040-aliases-and-fuzzy-closeness.md |
| SCH-042 | Suggest merges of close unlisted answer groups to the host on the reveal | M3 | M3.1 | | high | SCH-040,SCH-041 | | sch-042-reveal-merge-suggestions | 7942a373bc7a4d7119bc17800bc7736725cc02fd | integrated | 1 | 38 | tickets/SCH-042-reveal-merge-suggestions.md |
| SCH-041 | Correct an alias or close answer to its entry name on submit | M3 | M3.3 | | high | SCH-040 | | sch-041-submit-time-correction | eb2fe20aa2a7acf6015957f75c651e577d732fa0 | integrated | 1 | 37 | tickets/SCH-041-submit-time-correction.md |
| SCH-043 | Draft a prompt's accepted answers with Claude behind a cached, rate-limited endpoint | M3 | M3.4 | | high | SCH-040,SCH-042 | | sch-043-draft-answers-server | 2758e906dd664230dfc330bf2fcff20663102138 | integrated | | 39 | tickets/SCH-043-draft-answers-server.md |
| SCH-044 | Draft answers on the create form with collapsed, one-at-a-time drafted cards | M3 | M3.4 | | high | SCH-040,SCH-043 | | sch-044-draft-answers-form | 0d871b4303605034b024325b4cc9b28db30a6a7e | integrated | | 40 | tickets/SCH-044-draft-answers-form.md |
| SCH-045 | Per-card draft button on the create form | M3 | M3.4 | | high | | | sch-045-draft-button-per-card | 01b2efe534152eba5daebf2fcb93cd181720b46f | integrated | 1 | 42 | tickets/SCH-045-draft-button-per-card.md |
| SCH-046 | User text wraps by default | none | none | | standard | | | sch-046-user-text-wraps-by-default | 62af4aec456a42935a56fe5ee7fb7f8be77c1389 | integrated | 1 | 41 | tickets/SCH-046-user-text-wraps-by-default.md |
| SCH-048 | Document phone screen fit | none | none | | low | none | | sch-048-document-phone-screen-fit | 2105b973a7b92c246b121f10ed61cde531a6c570 | integrated | | 43 | tickets/SCH-048-document-phone-screen-fit.md |
| SCH-052 | ConfirmAction trigger content, visible question, and focus return | M4 | M4.1 | | standard | none | | sch-052-confirm-action-question-and-focus | | integrated | 1 | 47 | tickets/SCH-052-confirm-action-question-and-focus.md |
| SCH-051 | Pack format, password-gated POST /api/packs, and pack validation test | M4 | M4.2 | | high | none | | sch-051-pack-format-and-unlock-endpoint | | integrated | | 48 | tickets/SCH-051-pack-format-and-unlock-endpoint.md |
| SCH-053 | Classics prompt pack | M4 | M4.3 | | standard | SCH-051 | | sch-053-classics-pack | 47284784224c7529545c57aadbeb173e0b8e929c | integrated | | 49 | tickets/SCH-053-classics-pack.md |
| SCH-054 | Pop culture prompt pack | M4 | M4.3 | | standard | SCH-053 | | sch-054-pop-culture-pack | 50d4edf3f580648a080a32792705db5ea6cd347b | integrated | 1 | 50 | tickets/SCH-054-pop-culture-pack.md |
| SCH-055 | Password-gated pack picker on the create form | M4 | M4.1,M4.2 | | high | SCH-051,SCH-052,SCH-053 | | sch-055-pack-picker | 267cc92a3223a8fb712e5b69693ede6bffd3abed | integrated | | 51 | tickets/SCH-055-pack-picker.md |
| SCH-058 | Each player's fish color, assigned at join | M5 | M5.1 | | standard | none | | sch-058-fish-color | ec248fd37e924eca1ef059f613df175ec8a38b59 | integrated | 1 | 52 | tickets/SCH-058-fish-color.md |
| SCH-057 | Chalkboard tokens, token swap, bubble loader, e2e look helpers | M5 | M5.1,M5.6 | | standard | none | | sch-057-chalkboard-tokens | cab09b6fb36194b3abcdea5baee6c99a9574b6a2 | integrated | 3 | 53 | tickets/SCH-057-chalkboard-tokens.md |
| SCH-059 | Shared Fish and FishSchool components, home header fish | M5 | M5.1,M5.2,M5.6 | | low | SCH-057,SCH-058 | | sch-059-fish-components | 0f01295161fb173a6676955bf4292fca1a76459f | integrated | | 54 | tickets/SCH-059-fish-components.md |
| SCH-060 | Voice pass for loading, errors, join, create, confirm labels, and README tone guide | M5 | M5.2,M5.4,M5.6 | | standard | SCH-057,SCH-058 | | sch-060-voice-pass | f34dd84538a1b83652ba30ad137e9552c0ed8083 | integrated | 1 | 56 | tickets/SCH-060-voice-pass.md |
| SCH-061 | Reveal: schools of fish, SCHOOLED stamp, lone fish | M5 | M5.3,M5.2,M5.6 | | standard | SCH-057,SCH-058,SCH-059 | | sch-061-reveal-schools | | in_progress | | | tickets/SCH-061-reveal-schools.md |
| SCH-064 | Load the three chalkboard font faces | M5 | M5.1 | | standard | SCH-057,SCH-059,SCH-060,SCH-063 | | | | spec_ready | | | tickets/SCH-064-chalkboard-fonts.md |
| SCH-063 | Report card: fish tally, Most schooled and Teacher's pet | M5 | M5.5,M5.2,M5.6 | | standard | SCH-058,SCH-059,SCH-060 | | sch-063-report-card | | in_progress | | | tickets/SCH-063-report-card.md |
| SCH-062 | Lobby fish tank, round lock-in copy, water-line countdown | M5 | M5.4,M5.2,M5.6 | | standard | SCH-058,SCH-059 | | sch-062-lobby-tank-water-line | | in_progress | | | tickets/SCH-062-lobby-tank-water-line.md |
| SCH-066 | Lint acceptance specs against skips | none | none | | low | SCH-058,SCH-064 | | | | spec_ready | | | tickets/SCH-066-lint-acceptance-specs-against-skips.md |
| SCH-067 | Keep the screen awake while answering | none | none | | standard | | | sch-067-keep-screen-awake | 3ca1f91e544ce785d11e68f47ea9707c692c7f19 | integrated | | 55 | tickets/SCH-067-keep-screen-awake-while-answering.md |
| SCH-068 | Document the screen-awake behavior in the README | none | none | | low | SCH-067,SCH-060,SCH-059,SCH-061,SCH-064,SCH-062 | | | | spec_ready | | | tickets/SCH-068-document-screen-awake.md |
| SCH-069 | Join button accessible name matches its visible text | none | none | | low | SCH-060,SCH-061,SCH-062 | | | | spec_ready | | | tickets/SCH-069-join-button-label-in-name.md |
