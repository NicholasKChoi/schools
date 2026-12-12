# SCH-085 ticket report 1

No ticket written. Verdict NEEDS_DESIGN.

## Why

The owner tagged this Chore, but the backlog item asks for a host notice when a player joins after the game has started. That adds something the host sees, so a Chore does not fit (a Chore changes nothing a user sees). The milestone is `none`. The change adds new behavior rather than correcting wrong behavior: the host phone today shows the new name in the `PlayerList` (`src/components/room/player-list.tsx`) and the backlog calls the missing notice a gap, not a defect. The rules say a standalone ticket that adds new behavior needs a design decision, so I did not write it.

## Decisions the owner or a designer must make

- What the notice is: a transient toast, a persistent banner, or a mark such as "joined late" or "new" on the player row.
- How long it shows and how it is dismissed. The host phone polls state every `POLL_INTERVAL_MS`, so the client would have to tell a newly arrived player from one it has already seen, or the server would have to carry it.
- What counts as "after the game has started". Candidates are any phase other than `lobby`, or only `answering` and `revealed`. `joinRoom` in `src/lib/game/service.ts` allows joining in every phase except `ended`.
- Whether the notice is client-only (diff `view.players` between polls in `use-room-state.ts`) or needs server state (`PlayerRecord.joinedAt` exists, but no field marks a join as late). A server field changes `RoomView` and `PlayerView` in `types.ts`, which makes this a cross-component contract change.
- Whether players should see anything (SCH-084 already covers the player-side note for a join during the reveal).

## Overlap with SCH-084

SCH-084 edits `reveal-view.tsx`, `reveal-view.test.tsx`, and optionally `round-view.tsx`. A host notice would most likely live in `player-list.tsx` or `use-room-state.ts`, so there is no file overlap unless the design puts the notice in a view SCH-084 touches. No Depends on is needed for now.

## Invariants adjacent

No answer shown before the reveal, and Prompts stay hidden until played (both guard `src/components/**`). A notice must show only the player's name and must not leak answers or prompts.

## Verdict
verdict: NEEDS_DESIGN
