# Backlog

- (milestone) Hosts can start a game from a ready-made, editable prompt pack (hand-curated prompts with accepted-answer lists, no AI), instead of authoring every prompt (M1.1). Evidence: Jackbox and Kahoot ship content. Recommended: milestone. Source: discovery milestone 2026-11-21, standard. Report: discovery/milestone-2026-11-21-1.md
- [follow-up SCH-027] design/M2.md says `PlayerView.drinks` "only ever counts up" (line ~75) and that M2 code always writes `review`, `drinks`, `removedPlayerIds` in `createRoom`; the code does neither (a reject or split lowers the live round count; `createRoom` writes none, readers tolerate missing fields). Design text is wrong, not the code.
