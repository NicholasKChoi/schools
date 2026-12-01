# SCH-061-research-10: follow-ups triage (depth frame)

## Question
Which of two leftover follow-ups from the fish-schools reveal should be kept in the backlog?

## Options
- A) Keep the bug, drop the nit - the fish mirror bug becomes a standalone medium-priority fix; the cosmetic word-break is deleted - tradeoff: the mid-word breaks on a 375 px phone stay as they are - conflicts: none found.
- B) Triage each - the manager and owner decide per item - tradeoff: more owner time for a cosmetic item.
- C) Drop both - tradeoff: a real visual bug (fish loses its mirror under reduced motion) is lost.

## Recommendation
A: the fish bug is wrong behavior, the word-break is cosmetic.

## Unknowns
Frame depth: nothing re-verified. Both items are taken from BACKLOG.md lines 8-9 as the manager passed them. Whether the word-breaks are worse than cosmetic (for example an unreadable player name) is unchecked. Opening the room at 375 px would settle it. `decided.sh` was skipped because the item blocks no id.

## Sources
- BACKLOG.md lines 8-9 (as passed by the manager): src/components/fish/fish.tsx:31, src/components/room/player-list.tsx

## Board item

## Q?: Fish schools follow-ups: keep the mirror bug as a fix, delete the cosmetic word-break?
kind: decision
blocks:
options: A) Keep the bug, delete the nit: the mirror fix becomes a medium ticket, the word-break is dropped | B) Triage each: decide per item, more of your time | C) Drop both: no work, the mirror bug stays
recommendation: A: the mirror bug is wrong behavior, the word-break is only cosmetic
research: reports/SCH-061-research-10.md
priority: low

Nothing waits on this; you decide what the backlog keeps after the fish reveal.
- Bug (medium): with reduced motion on, a fish that should be mirrored and also bobs shows unmirrored (facing the wrong way). Recommended as a standalone fix.
- Nit (low): on a 375 px phone screen the player list breaks words mid-word ("Remo/ve", "yo/u", long names). Cosmetic; A deletes it.

### Answer
