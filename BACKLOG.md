# Backlog

- (milestone) Hosts can start a game from a ready-made, editable prompt pack (hand-curated prompts with accepted-answer lists, no AI), instead of authoring every prompt (M1.1). Evidence: Jackbox and Kahoot ship content. Recommended: milestone. Source: discovery milestone 2026-11-21, standard. Report: discovery/milestone-2026-11-21-1.md
- (milestone) Host can pick when a round starts (owner request on M1 design approval, Q10). Recommended: milestone (M2). Source: owner answer 2026-11-22.
- [follow-up SCH-009] `src/lib/store/room-store.contract.ts` row "lists players by joinedAt, not insertion order" cannot catch an unsorted Redis store (player records over 64 bytes make the hash order arbitrary; the row passed with no sort). Only the equal-joinedAt row caught it. Reporting ticket: SCH-009.
