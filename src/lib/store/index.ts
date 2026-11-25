import "server-only";
import { Redis } from "@upstash/redis";
import { GameError } from "@/lib/game/errors";
import { createMemoryRoomStore } from "./memory";
import { createRedisRoomStore } from "./redis";
import type { RoomStore } from "./types";

// On globalThis, not in module scope: `next dev` loads this module once per route bundle, and every
// bundle must see the same rooms and log once.
const shared = globalThis as typeof globalThis & {
  schoolsMemoryRoomStore?: RoomStore;
  schoolsReportedMissingStoreEnv?: boolean;
};

let redisStore: RoomStore | undefined;

function storeEnv(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

/**
 * The room store for this process: Redis when the store env is set; otherwise an in-memory store,
 * except in production, where every call throws `store_unavailable`.
 */
export function getRoomStore(): RoomStore {
  const env = storeEnv();
  if (env) {
    // Retries off: a retried script whose first attempt landed reports a misleading result.
    redisStore ??= createRedisRoomStore(new Redis({ ...env, retry: false }));
    return redisStore;
  }
  if (process.env.NODE_ENV === "production") {
    if (!shared.schoolsReportedMissingStoreEnv) {
      shared.schoolsReportedMissingStoreEnv = true;
      console.error(
        "Room store env is missing: set KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN).",
      );
    }
    throw new GameError("store_unavailable", "The room store is not configured.");
  }
  if (!shared.schoolsMemoryRoomStore) {
    console.warn(
      "Room store env is missing: using an in-memory store that lasts only as long as this process.",
    );
    shared.schoolsMemoryRoomStore = createMemoryRoomStore();
  }
  return shared.schoolsMemoryRoomStore;
}
