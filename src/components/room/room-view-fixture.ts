import { FISH_COLORS, type FishColor } from "@/lib/game/fish-color";
import type { PlayerView, RoomView } from "@/lib/game/types";

export const ROOM_ID = "k3m7pq2xya";

export function makePlayers(names: string[]): PlayerView[] {
  return names.map((name, i) => ({
    playerId: `player${String(i).padStart(6, "0")}`,
    name,
    drinks: 0,
    color: (i % FISH_COLORS) as FishColor,
  }));
}

export function makeRoomView(overrides: Partial<RoomView> = {}): RoomView {
  return {
    roomId: ROOM_ID,
    serverNow: 1_700_000_000_000,
    viewer: { role: "host" },
    players: makePlayers(["Ann", "Bob"]),
    promptCount: 3,
    timerSeconds: 60,
    phase: "lobby",
    round: null,
    reveal: null,
    ...overrides,
  };
}
