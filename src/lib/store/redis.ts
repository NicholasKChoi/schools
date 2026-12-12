import "server-only";
import type { Redis } from "@upstash/redis";
import { GameError } from "@/lib/game/errors";
import { STORE_TIMEOUT_MS } from "@/lib/game/limits";
import type {
  PlayerRecord,
  Prompt,
  RoomDoc,
  RoundReveal,
} from "@/lib/game/types";
import type { RoomStore } from "./types";

const roomKey = (roomId: string) => `room:{${roomId}}`;
const promptsKey = (roomId: string) => `${roomKey(roomId)}:prompts`;
const playersKey = (roomId: string) => `${roomKey(roomId)}:players`;
const namesKey = (roomId: string) => `${roomKey(roomId)}:names`;
const closedKey = (roomId: string, round: number) =>
  `${roomKey(roomId)}:closed:${round}`;
const answersKey = (roomId: string, round: number) =>
  `${roomKey(roomId)}:answers:${round}`;
const revealKey = (roomId: string, round: number) =>
  `${roomKey(roomId)}:reveal:${round}`;

// Sets the expiry only on a key that has none, so a key that already exists keeps the room's.
const EXPIRE_NEW = `
local function expire_new(key, at)
  if redis.call('PTTL', key) == -1 then redis.call('PEXPIREAT', key, at) end
end
`;

const CREATE_ROOM = `
if redis.call('EXISTS', KEYS[1]) == 1 then return 'id_taken' end
redis.call('HSET', KEYS[1], 'v', ARGV[1], 'doc', ARGV[2])
redis.call('PEXPIREAT', KEYS[1], ARGV[3])
if #ARGV > 3 then
  local fields = {}
  for i = 4, #ARGV do
    fields[#fields + 1] = tostring(i - 4)
    fields[#fields + 1] = ARGV[i]
  end
  redis.call('HSET', KEYS[2], unpack(fields))
  redis.call('PEXPIREAT', KEYS[2], ARGV[3])
end
return 'ok'
`;

const SWAP_ROOM = `
if redis.call('HGET', KEYS[1], 'v') ~= ARGV[1] then return 0 end
redis.call('HSET', KEYS[1], 'v', ARGV[2], 'doc', ARGV[3])
return 1
`;

const ADD_PLAYER = `${EXPIRE_NEW}
if redis.call('HLEN', KEYS[1]) >= tonumber(ARGV[4]) then return 'room_full' end
local holder = redis.call('HGET', KEYS[2], ARGV[2])
if holder then
  local removed = false
  for i = 6, #ARGV do
    if ARGV[i] == holder then removed = true end
  end
  if not removed then return 'name_taken' end
end
if redis.call('HEXISTS', KEYS[1], ARGV[1]) == 1 then return 'id_taken' end
redis.call('HSET', KEYS[1], ARGV[1], ARGV[3])
redis.call('HSET', KEYS[2], ARGV[2], ARGV[1])
expire_new(KEYS[1], ARGV[5])
expire_new(KEYS[2], ARGV[5])
return 'ok'
`;

const SUBMIT_ANSWER = `${EXPIRE_NEW}
if redis.call('EXISTS', KEYS[1]) == 1 then return 'round_closed' end
if redis.call('HSETNX', KEYS[2], ARGV[1], ARGV[2]) == 0 then return 'already_answered' end
expire_new(KEYS[2], ARGV[3])
return 'ok'
`;

const CLOSE_ROUND = `${EXPIRE_NEW}
redis.call('SET', KEYS[1], '1', 'NX')
expire_new(KEYS[1], ARGV[1])
return 'ok'
`;

const PUT_REVEAL = `${EXPIRE_NEW}
if redis.call('SET', KEYS[1], ARGV[1], 'NX') then
  expire_new(KEYS[1], ARGV[2])
  return ARGV[1]
end
return redis.call('GET', KEYS[1])
`;

const HGET = `return redis.call('HGET', KEYS[1], ARGV[1])`;
const GET = `return redis.call('GET', KEYS[1])`;
const HVALS = `return redis.call('HVALS', KEYS[1])`;

// By default the client JSON-parses the strings it returns (an answer "123" comes back as a number), so
// free text is read with a leading mark that makes it invalid JSON.
const TEXT_MARK = "s";
const marked = (command: "HKEYS" | "HGETALL") => `
local out = redis.call('${command}', KEYS[1])
for i = 1, #out do out[i] = '${TEXT_MARK}' .. out[i] end
return out
`;
const MARKED_HKEYS = marked("HKEYS");
const MARKED_HGETALL = marked("HGETALL");

/** Stored JSON comes back parsed or as a string, depending on the client's deserialization. */
export function parseStored<T>(value: unknown): T | null {
  if (value === null || value === undefined) return null;
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

function unmark(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith(TEXT_MARK)) {
    throw new Error(`Unexpected marked text from the store: ${String(value)}`);
  }
  return value.slice(TEXT_MARK.length);
}

function asList(value: unknown): unknown[] {
  if (value === null || value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new Error(`Unexpected list from the store: ${String(value)}`);
  }
  return value;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T {
  if (!allowed.includes(value as T)) {
    throw new Error(`Unexpected script result: ${String(value)}`);
  }
  return value as T;
}

function byJoinOrder(a: PlayerRecord, b: PlayerRecord): number {
  if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
  if (a.playerId === b.playerId) return 0;
  return a.playerId < b.playerId ? -1 : 1;
}

export async function guarded<T>(method: string, work: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`timed out after ${STORE_TIMEOUT_MS} ms`)),
      STORE_TIMEOUT_MS,
    );
  });
  try {
    return await Promise.race([work(), timeout]);
  } catch (cause) {
    if (cause instanceof GameError) throw cause;
    console.error(`Room store ${method} failed:`, cause);
    throw new GameError("store_unavailable", "The room store is unavailable.");
  } finally {
    clearTimeout(timer);
  }
}

/** A `RoomStore` on Upstash Redis. Each method is one Lua script, so each is atomic. */
export function createRedisRoomStore(redis: Redis): RoomStore {
  const run = (script: string, keys: string[], args: (string | number)[]) =>
    redis.eval<(string | number)[], unknown>(script, keys, args);

  return {
    createRoom: (doc, prompts) =>
      guarded("createRoom", async () =>
        oneOf(
          await run(
            CREATE_ROOM,
            [roomKey(doc.roomId), promptsKey(doc.roomId)],
            [
              doc.version,
              JSON.stringify(doc),
              doc.expiresAt,
              ...prompts.map((p) => JSON.stringify(p)),
            ],
          ),
          ["ok", "id_taken"] as const,
        ),
      ),

    getRoom: (roomId) =>
      guarded("getRoom", async () =>
        parseStored<RoomDoc>(await run(HGET, [roomKey(roomId)], ["doc"])),
      ),

    async swapRoom(roomId, expectedVersion, next) {
      if (next.version !== expectedVersion + 1) {
        throw new Error(
          `swapRoom: next.version must be ${expectedVersion + 1}, got ${next.version}`,
        );
      }
      return guarded("swapRoom", async () => {
        const result = await run(
          SWAP_ROOM,
          [roomKey(roomId)],
          [expectedVersion, next.version, JSON.stringify(next)],
        );
        return result === 1;
      });
    },

    getPrompt: (roomId, index) =>
      guarded("getPrompt", async () =>
        parseStored<Prompt>(await run(HGET, [promptsKey(roomId)], [index])),
      ),

    listPlayers: (roomId) =>
      guarded("listPlayers", async () => {
        const values = asList(await run(HVALS, [playersKey(roomId)], []));
        return values
          .map((v) => parseStored<PlayerRecord>(v) as PlayerRecord)
          .sort(byJoinOrder);
      }),

    addPlayer: (roomId, p, maxPlayers, expiresAt, removedIds) =>
      guarded("addPlayer", async () =>
        oneOf(
          await run(
            ADD_PLAYER,
            [playersKey(roomId), namesKey(roomId)],
            [
              p.playerId,
              p.nameKey,
              JSON.stringify(p),
              maxPlayers,
              expiresAt,
              ...removedIds,
            ],
          ),
          ["ok", "name_taken", "room_full", "id_taken"] as const,
        ),
      ),

    submitAnswer: (roomId, roundIndex, playerId, text, expiresAt) =>
      guarded("submitAnswer", async () =>
        oneOf(
          await run(
            SUBMIT_ANSWER,
            [closedKey(roomId, roundIndex), answersKey(roomId, roundIndex)],
            [playerId, text, expiresAt],
          ),
          ["ok", "already_answered", "round_closed"] as const,
        ),
      ),

    listAnsweredIds: (roomId, roundIndex) =>
      guarded("listAnsweredIds", async () =>
        asList(
          await run(MARKED_HKEYS, [answersKey(roomId, roundIndex)], []),
        ).map(unmark),
      ),

    listAnswers: (roomId, roundIndex) =>
      guarded("listAnswers", async () => {
        const flat = asList(
          await run(MARKED_HGETALL, [answersKey(roomId, roundIndex)], []),
        ).map(unmark);
        const pairs: [string, string][] = [];
        for (let i = 0; i + 1 < flat.length; i += 2) {
          pairs.push([flat[i], flat[i + 1]]);
        }
        return Object.fromEntries(pairs);
      }),

    closeRound: (roomId, roundIndex, expiresAt) =>
      guarded("closeRound", async () => {
        oneOf(
          await run(CLOSE_ROUND, [closedKey(roomId, roundIndex)], [expiresAt]),
          ["ok"] as const,
        );
      }),

    putReveal: (roomId, reveal, expiresAt) =>
      guarded("putReveal", async () => {
        const stored = parseStored<RoundReveal>(
          await run(
            PUT_REVEAL,
            [revealKey(roomId, reveal.roundIndex)],
            [JSON.stringify(reveal), expiresAt],
          ),
        );
        if (!stored) throw new Error("putReveal: the script returned no reveal");
        return stored;
      }),

    getReveal: (roomId, roundIndex) =>
      guarded("getReveal", async () =>
        parseStored<RoundReveal>(await run(GET, [revealKey(roomId, roundIndex)], [])),
      ),
  };
}
