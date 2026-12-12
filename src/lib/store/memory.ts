import type {
  PlayerRecord,
  Prompt,
  RoomDoc,
  RoundReveal,
} from "@/lib/game/types";
import type { RoomStore } from "./types";

type RoomEntry = { doc: RoomDoc; expiresAt: number; prompts: Prompt[] };
type Answers = Record<string, string>;

const copy = <T>(value: T): T => structuredClone(value);

function byJoinOrder(a: PlayerRecord, b: PlayerRecord): number {
  if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
  if (a.playerId === b.playerId) return 0;
  return a.playerId < b.playerId ? -1 : 1;
}

function getOrCreate<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  let value = map.get(key);
  if (value === undefined) {
    value = create();
    map.set(key, value);
  }
  return value;
}

/**
 * An in-process `RoomStore`. Every method body runs without awaiting, so each call is atomic.
 * `now` is used only for expiry.
 */
export function createMemoryRoomStore(
  now: () => number = Date.now,
): RoomStore {
  const rooms = new Map<string, RoomEntry>();
  const players = new Map<string, Map<string, PlayerRecord>>();
  const answers = new Map<string, Map<number, Answers>>();
  const closed = new Map<string, Set<number>>();
  const reveals = new Map<string, Map<number, RoundReveal>>();

  function purge(roomId: string): void {
    rooms.delete(roomId);
    players.delete(roomId);
    answers.delete(roomId);
    closed.delete(roomId);
    reveals.delete(roomId);
  }

  function live(roomId: string): RoomEntry | null {
    const entry = rooms.get(roomId);
    if (!entry) return null;
    if (now() > entry.expiresAt) {
      purge(roomId);
      return null;
    }
    return entry;
  }

  function roundAnswers(roomId: string, roundIndex: number): Answers | null {
    return answers.get(roomId)?.get(roundIndex) ?? null;
  }

  return {
    async createRoom(doc, prompts) {
      if (live(doc.roomId)) return "id_taken";
      rooms.set(doc.roomId, {
        doc: copy(doc),
        expiresAt: doc.expiresAt,
        prompts: copy(prompts),
      });
      return "ok";
    },

    async getRoom(roomId) {
      const entry = live(roomId);
      return entry ? copy(entry.doc) : null;
    },

    async swapRoom(roomId, expectedVersion, next) {
      const entry = live(roomId);
      if (next.version !== expectedVersion + 1) {
        throw new Error(
          `swapRoom: next.version must be ${expectedVersion + 1}, got ${next.version}`,
        );
      }
      if (!entry || entry.doc.version !== expectedVersion) return false;
      entry.doc = copy(next);
      return true;
    },

    async getPrompt(roomId, index) {
      const prompt = live(roomId)?.prompts[index];
      return prompt ? copy(prompt) : null;
    },

    async listPlayers(roomId) {
      if (!live(roomId)) return [];
      const roomPlayers = players.get(roomId);
      if (!roomPlayers) return [];
      return [...roomPlayers.values()].sort(byJoinOrder).map(copy);
    },

    async addPlayer(roomId, p, maxPlayers, _expiresAt, removedIds) {
      if (!live(roomId)) return "ok";
      const roomPlayers = getOrCreate(players, roomId, () => new Map());
      if (roomPlayers.size >= maxPlayers) return "room_full";
      for (const other of roomPlayers.values()) {
        if (other.nameKey === p.nameKey && !removedIds.includes(other.playerId)) {
          return "name_taken";
        }
      }
      if (roomPlayers.has(p.playerId)) return "id_taken";
      roomPlayers.set(p.playerId, copy(p));
      return "ok";
    },

    async submitAnswer(roomId, roundIndex, playerId, text) {
      if (!live(roomId)) return "ok";
      if (closed.get(roomId)?.has(roundIndex)) return "round_closed";
      const rounds = getOrCreate(answers, roomId, () => new Map());
      // Null-prototype record, so a playerId such as "__proto__" is an ordinary key.
      const round = getOrCreate(rounds, roundIndex, (): Answers =>
        Object.create(null),
      );
      if (Object.hasOwn(round, playerId)) return "already_answered";
      round[playerId] = text;
      return "ok";
    },

    async listAnsweredIds(roomId, roundIndex) {
      if (!live(roomId)) return [];
      return Object.keys(roundAnswers(roomId, roundIndex) ?? {});
    },

    async listAnswers(roomId, roundIndex) {
      if (!live(roomId)) return {};
      return { ...roundAnswers(roomId, roundIndex) };
    },

    async closeRound(roomId, roundIndex) {
      if (!live(roomId)) return;
      getOrCreate(closed, roomId, () => new Set()).add(roundIndex);
    },

    async putReveal(roomId, reveal) {
      if (!live(roomId)) return copy(reveal);
      const roomReveals = getOrCreate(reveals, roomId, () => new Map());
      const stored = roomReveals.get(reveal.roundIndex);
      if (stored) return copy(stored);
      roomReveals.set(reveal.roundIndex, copy(reveal));
      return copy(reveal);
    },

    async getReveal(roomId, roundIndex) {
      if (!live(roomId)) return null;
      const stored = reveals.get(roomId)?.get(roundIndex);
      return stored ? copy(stored) : null;
    },
  };
}
