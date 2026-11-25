import "server-only";
import { getRoomStore } from "@/lib/store";
import type { GameDeps } from "./service";

/** Looks the store up on every call, so a store that is unavailable fails each request. */
export function getGameDeps(): GameDeps {
  return { store: getRoomStore(), now: Date.now };
}
