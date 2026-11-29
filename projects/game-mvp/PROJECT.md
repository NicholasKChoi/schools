---
# Project profile for code-factory. Created by /code-factory:manage <slug>.

slug: game-mvp
title: Schools MVP
idPrefix: SCH                     # ticket ids are <idPrefix>-<NNN>
branchPrefix: sch                 # task branches are <branchPrefix>-<nnn>-<slug>
owner: "NicholasKChoi"              # human who answers design questions and reviews PRs
components: [web-app]              # bounded list of components tickets may name

stackMarker: cf-stack             # HTML marker that delimits the stack footer
reworkCap: 3                      # reworks per task before a human-stop
respecThreshold: 2                # reworks citing the same criterion, or 2 distinct gates, before re-spec
questionBoard: true               # true: every mode files owner questions on QUESTIONS.md (Discord bot), not polls
driveOnAnswer: true               # true (needs questionBoard): an owner answer starts scripts/drive-loop.sh
maxOpenQuestions: 5               # board items open at once; board.py queues the rest (handoffs and repros
                                  #   always post), and stages size their questions to the free slots;
                                  #   none or 0: no cap
questionBot: auto                 # auto: the manager, file, and drive start the bot; manual: the owner runs
                                  #   the bot and none of those commands starts it
designQuestions: chat             # board: milestone stages 0 criteria to 2b design questions ask per
                                  #   questionBoard; chat: they ask in chat, and a drive stops before them

strongModelTriggers:              # any hit => ticket risk is high (strong model for implementer and review)
  # Not triggers alone: docs, data snapshots, dependency/config upgrades, dead-code deletion, UI styling, test-only.
  - changes behavior an invariant in INVARIANTS.md guards
  - changes an existing core control loop or state machine
  - changes an existing public schema, API, or cross-component contract that current callers depend on
    (a new contract the design doc already specifies, with exact names, does not count)
  - concurrency, or the order of operations a result depends on
  - estimated over 250 lines of business logic (UI components, tests, generated or schema JSON, and data excluded)
---

## Purpose

The first playable version of "schools", a party drinking game for people in the same physical
place. Everyone joins a shared online room on their own phone, answers the same prompt, and anyone
whose answer matches someone else's got schooled and drinks. The app keeps score for the room over
an evening of a couple of hours.

## Decisions

- 2026-11-21: Players are assumed non-malicious. The room password is a light gate for people in the same place, not a security boundary; hiding answers before the reveal is a UI rule, not a server-side guarantee.
- 2026-11-21: Players are anonymous (display name only, no accounts). The host creates the room and sets its password and prompts.
- 2026-11-21: Sameness is decided programmatically, never by AI: each answer is normalized and matched to the prompt's predefined list of accepted answers (M1: exact after normalization; M2: fuzzy search plus a heuristic). Two answers not on the list are a match when identical after the same normalization.
- 2026-11-21: A round waits for every player to answer, with a timer; a player who times out counts as no answer.
- 2026-11-21: Rooms hold about 30 players and live 1 day.
- 2026-11-24: No answer counts as schooled: every player who times out is marked schooled on the reveal, even when only one player has no answer.
- 2026-11-25: Drink scoring: one drink per schooling, per round; no-answer counts as a schooling (2026-11-24). Host review (merge/reject) changes who is schooled before drinks are counted.
- 2026-11-26: AI may draft answer lists, never judge answers (M3). When a host creates a room, Claude Sonnet 5.5 (`claude-sonnet-5-5`, Anthropic API, server-side) drafts each prompt's accepted answers with aliases; the host edits them. Results are cached in Redis by normalized prompt text so a repeated prompt costs nothing. Matching and merge suggestions stay programmatic. Lists hold up to 250 entries (2026-11-27); expected cost ~$0.08–0.12 per uncached prompt, ~$0.55–0.85 per 7-prompt room before caching (rooms hold at most 7 prompts, 2026-11-27).
- 2026-11-28: Prompt-pack content (`src/lib/packs/<pack>.ts`) waits for the owner: a PR that adds or changes a pack file is never auto-merged; the manager logs `needs-you: #<n> owner review of pack content (M4.4)` when it opens or updates such a PR, and the owner merges it on GitHub.
- 2026-11-28: Ready-made packs are kept hidden until the party behind one pack password (`PACKS_PASSWORD`, server-only env); pack content reaches the browser only after it.

## Open questions

- TODO: timer length, and whether the host sets it per room.
- TODO: plural/normalization rules beyond case, punctuation, and whitespace.

## Out of scope

- Accounts or sign-in.
- Game history kept after a room expires.
- A native app.
- AI or LLM answer matching (AI drafting answer lists is in scope; see Decisions 2026-11-26).

## Notes

- Hosting is Vercel: functions do not share memory, so room state needs an external store and a live-update method; the M1 design picks both (load the vercel:marketplace skill before recommending a provider).
