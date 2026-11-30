import type { PlayerView } from "@/lib/game/types";

const MIN_PLAYERS = 3;

export function superlatives(players: PlayerView[]): { mostSchooled: Set<string>; teachersPet: Set<string> } {
  const none = { mostSchooled: new Set<string>(), teachersPet: new Set<string>() };
  if (players.length < MIN_PLAYERS) return none;
  const counts = players.map((p) => p.drinks);
  const most = Math.max(...counts);
  const least = Math.min(...counts);
  if (most === least) return none;
  const idsAt = (drinks: number) => new Set(players.filter((p) => p.drinks === drinks).map((p) => p.playerId));
  return { mostSchooled: idsAt(most), teachersPet: idsAt(least) };
}
