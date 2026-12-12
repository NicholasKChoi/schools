import type {
  PlayerRecord,
  Prompt,
  RoomDoc,
  RoundReveal,
} from "@/lib/game/types";

/**
 * Holds the state of rooms. Each method is atomic on its own: concurrent calls never interleave
 * inside one method. Every value handed out or taken in is a copy, so a caller that mutates it does
 * not change what the store holds.
 *
 * A room and all its data expire together at the `expiresAt` of the doc passed to `createRoom`; an
 * expired room reads as one that never existed.
 */
export interface RoomStore {
  createRoom(doc: RoomDoc, prompts: Prompt[]): Promise<"ok" | "id_taken">;
  getRoom(roomId: string): Promise<RoomDoc | null>;
  /**
   * Compare-and-swap on `version`. Returns `false`, writing nothing, when the stored version is not
   * `expectedVersion` or the room does not exist. Throws a plain `Error`, writing nothing, when
   * `next.version !== expectedVersion + 1`. A swap never changes when the room expires.
   */
  swapRoom(
    roomId: string,
    expectedVersion: number,
    next: RoomDoc,
  ): Promise<boolean>;
  getPrompt(roomId: string, index: number): Promise<Prompt | null>;
  /** Ordered by `joinedAt`, then `playerId`. */
  listPlayers(roomId: string): Promise<PlayerRecord[]>;
  /**
   * Checks run in this order and the first hit wins: player count `>= maxPlayers` -> `room_full`;
   * `p.nameKey` already used -> `name_taken`; `p.playerId` already used -> `id_taken`. Any result
   * other than `ok` writes nothing. A stored record whose id is in `removedIds` does not hold its
   * `nameKey`, but still counts toward `maxPlayers`.
   */
  addPlayer(
    roomId: string,
    p: PlayerRecord,
    maxPlayers: number,
    expiresAt: number,
    removedIds: readonly string[],
  ): Promise<"ok" | "name_taken" | "room_full" | "id_taken">;
  /** The first answer of a player for a round is kept; nothing is written after `closeRound`. */
  submitAnswer(
    roomId: string,
    roundIndex: number,
    playerId: string,
    text: string,
    expiresAt: number,
  ): Promise<"ok" | "already_answered" | "round_closed">;
  listAnsweredIds(roomId: string, roundIndex: number): Promise<string[]>;
  /** playerId -> answer text. */
  listAnswers(
    roomId: string,
    roundIndex: number,
  ): Promise<Record<string, string>>;
  /** Idempotent. */
  closeRound(
    roomId: string,
    roundIndex: number,
    expiresAt: number,
  ): Promise<void>;
  /**
   * Set-once per `reveal.roundIndex`: stores the reveal only if none is stored for that round, and
   * returns the stored one (the first writer's).
   */
  putReveal(
    roomId: string,
    reveal: RoundReveal,
    expiresAt: number,
  ): Promise<RoundReveal>;
  getReveal(roomId: string, roundIndex: number): Promise<RoundReveal | null>;
}
