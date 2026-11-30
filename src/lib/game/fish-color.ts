import type { PlayerView } from "./types";

export const FISH_COLORS = 5;

export type FishColor = 0 | 1 | 2 | 3 | 4;

/** The color for a new player's record, given how many records the room already holds. */
export function nextFishColor(existingPlayerCount: number): FishColor {
  return (existingPlayerCount % FISH_COLORS) as FishColor;
}

/** A stable color from the player id, for records stored without one. */
export function fallbackFishColor(playerId: string): FishColor {
  let hash = 0;
  for (let i = 0; i < playerId.length; i++) {
    hash = (Math.imul(hash, 31) + playerId.charCodeAt(i)) >>> 0;
  }
  return (hash % FISH_COLORS) as FishColor;
}

export function fishColorVar(color: FishColor): string {
  return `var(--f${color + 1})`;
}

/** The color the room view gives the player, else the id's fallback (a reveal entry for a removed player). */
export function playerColor(players: PlayerView[], playerId: string): FishColor {
  return (
    players.find((p) => p.playerId === playerId)?.color ??
    fallbackFishColor(playerId)
  );
}
