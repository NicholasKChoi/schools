export type GamePhase = "lobby" | "answering" | "revealed" | "ended";

export type AcceptedAnswer = { text: string };
export type Prompt = { text: string; answers: AcceptedAnswer[] };

export type RoundState = {
  /** 0-based; 0 .. promptCount-1 */
  index: number;
  /** The current prompt's text only. */
  prompt: string;
  /** Epoch ms, server clock. */
  startedAt: number;
  /** startedAt + timerSeconds * 1000 */
  deadline: number;
  /** Players at round start, join order, minus any removed during answering; never the host. */
  playerIds: string[];
};

/** Mutable room document, written with compare-and-swap on `version`. */
export type RoomDoc = {
  roomId: string;
  /** 1 at create; +1 per successful swap. */
  version: number;
  createdAt: number;
  /** createdAt + ROOM_TTL_SECONDS * 1000 */
  expiresAt: number;
  /** "scrypt$<saltB64>$<hashB64>" */
  passwordHash: string;
  /** Hash of the host token; the host has no PlayerRecord. */
  hostTokenHash: string;
  /** One of TIMER_OPTIONS. */
  timerSeconds: number;
  promptCount: number;
  phase: GamePhase;
  /** Null iff phase === "lobby". */
  round: RoundState | null;
  /** Removed players, in removal order. Absent until the first removal; absent = none. */
  removedPlayerIds?: string[];
};

export type PlayerRecord = {
  playerId: string;
  name: string;
  nameKey: string;
  joinedAt: number;
  tokenHash: string;
};

/** The credential a browser holds for one room; also the parsed Authorization header. */
export type Session =
  | { role: "host"; token: string }
  | { role: "player"; playerId: string; token: string };

export type Viewer =
  | { role: "host" }
  | { role: "player"; playerId: string; name: string };

export type PlayerView = { playerId: string; name: string };

export type RoundView = {
  index: number;
  prompt: string;
  deadline: number;
  playerIds: string[];
  /** Ids only, never answer text. */
  answeredPlayerIds: string[];
  /** The viewing player's own answer; always null for the host. */
  myAnswer: string | null;
};

export type RevealEntry = {
  playerId: string;
  name: string;
  /** Display text: trimmed, inner whitespace collapsed; null = no answer. */
  answer: string | null;
  /** Null iff answer is null; 0..k-1 by first appearance in join order. */
  group: number | null;
  /** True iff the answer is null, or another entry has the same group. */
  schooled: boolean;
  /**
   * Set by the server, and only displayed by clients, iff the entry has an answer and is schooled:
   * the readable form of the group's first member's answer, or that member's answer text when the
   * readable form is empty; the same on every entry of the group.
   * Absent on unschooled and no-answer entries, and on reveals stored before it existed.
   */
  heading?: string;
  /**
   * Picked on the server once per schooled group (the no-answer entries share one), and only
   * displayed by clients; the same on every entry of the group. Absent on unschooled entries and
   * on reveals stored before it existed.
   */
  phrase?: string;
};

export type RoundReveal = { roundIndex: number; entries: RevealEntry[] };

/** Body of every state, answer, advance, and remove success. */
export type RoomView = {
  roomId: string;
  /** Epoch ms when the view was built. */
  serverNow: number;
  viewer: Viewer;
  /** Join order (joinedAt, then playerId); never contains the host or a removed player. */
  players: PlayerView[];
  promptCount: number;
  timerSeconds: number;
  phase: GamePhase;
  /** Null iff phase === "lobby"; in "ended" the last round. */
  round: RoundView | null;
  /** Non-null iff phase is "revealed" or "ended"; for round.index. */
  reveal: RoundReveal | null;
};

export type CreateRoomResponse = { roomId: string; hostToken: string };
export type JoinRoomResponse = { playerId: string; token: string };
