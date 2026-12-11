import type { FishColor } from "./fish-color";

export type GamePhase = "lobby" | "answering" | "revealed" | "ended";

export type AcceptedAnswer = { text: string; aliases?: string[] };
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
  /** True only when the game ended during this round's answering phase, so it was never revealed. Absent otherwise. */
  discarded?: true;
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
  /** The host's review of round.index; null or absent when there is none. Reset to null by startRound. */
  review?: RoundReview | null;
  /** Locked drinks per playerId for the rounds already left. Absent key = 0; absent field = none. */
  drinks?: Record<string, number>;
};

export type PlayerRecord = {
  playerId: string;
  name: string;
  nameKey: string;
  joinedAt: number;
  tokenHash: string;
  /** Absent on records stored before colors were assigned. */
  color?: FishColor;
};

/** The credential a browser holds for one room; also the parsed Authorization header. */
export type Session =
  | { role: "host"; token: string }
  | { role: "player"; playerId: string; token: string };

export type Viewer =
  | { role: "host" }
  | { role: "player"; playerId: string; name: string };

export type PlayerView = {
  playerId: string;
  name: string;
  /**
   * Locked drinks, plus this round's while the phase is "revealed". The locked part only ever counts
   * up; a review edit can lower this round's part until the round is locked.
   */
  drinks: number;
  color: FishColor;
};

export type RoundView = {
  index: number;
  prompt: string;
  deadline: number;
  playerIds: string[];
  /** Ids only, never answer text; empty for a discarded round. */
  answeredPlayerIds: string[];
  /** The viewing player's own answer; always null for the host and for a discarded round. */
  myAnswer: string | null;
};

export type RevealEntry = {
  playerId: string;
  name: string;
  /** Display text: trimmed, inner whitespace collapsed; null = no answer. */
  answer: string | null;
  /**
   * Raw reveal: null iff answer is null; 0..k-1 by first appearance in join order.
   * Reviewed reveal: null iff answer is null or the entry is rejected; otherwise the number of the
   * entry's cluster, the smallest raw group number it joins.
   */
  group: number | null;
  /**
   * Raw reveal: true iff the answer is null, or another entry has the same group.
   * Reviewed reveal: true iff the answer is null, the entry is rejected, or its cluster has another
   * non-rejected entry.
   */
  schooled: boolean;
  /**
   * Set by the server, and only displayed by clients, iff the entry has an answer, is schooled and
   * is not rejected; the same on every entry of the group (in a reviewed reveal, of the cluster).
   * Raw reveal: the readable form of the group's first member's answer, or that member's answer
   * text when the readable form is empty.
   * Reviewed reveal: an unmerged group keeps its raw heading; a merged cluster takes the same rule
   * from its first non-rejected member, by raw group number and then raw reveal order.
   * Absent on unschooled, no-answer and rejected entries, and on the unmerged groups of a reveal
   * stored before it existed.
   */
  heading?: string;
  /**
   * Picked on the server and only displayed by clients. Each schooled group (in a reviewed reveal,
   * each schooled cluster) gets one from the schooled list, the no-answer entries share one, and the
   * rejected entries share one from the rejected list. Absent on unschooled entries and on raw
   * reveals stored before it existed; a reviewed reveal of such a raw reveal has it only on its
   * schooled clusters and rejected entries.
   */
  phrase?: string;
  /** True iff the host rejected this answer; then group is null, schooled is true, and answer keeps the display text. Absent otherwise. */
  rejected?: true;
  /** True iff the entry belongs to a schooled cluster whose host merge joins 2+ raw groups. Absent otherwise. */
  merged?: true;
};

/** Two raw groups the server finds close; for the host only. */
export type MergeSuggestion = {
  /** Raw group numbers, a < b. */
  groups: [number, number];
  /** Each group's heading text (the readable form of its first member's answer, or that answer when empty), in `groups` order. */
  answers: [string, string];
};

export type RoundReveal = {
  roundIndex: number;
  entries: RevealEntry[];
  /**
   * Stored raw reveal: every close pair of unlisted raw groups, sorted by groups[0], then groups[1];
   * absent when there is none, and on reveals stored before it existed.
   * RoomView.reveal: present only when the viewer is the host and the phase is "revealed", minus the
   * pairs the host's review already merged or whose group is wholly rejected; absent when none is left.
   */
  suggestions?: MergeSuggestion[];
};

/** The host's edits to one round's reveal; editable only while that round is "revealed". */
export type RoundReview = {
  roundIndex: number;
  /** Disjoint clusters of raw group numbers, each of 2+ groups, each sorted ascending; clusters sorted by first element. */
  merges: number[][];
  /** Player ids whose answer the host rejected, each once, in raw reveal order. Only players with a non-null raw answer. */
  rejected: string[];
};

/** Body of every state, advance, review, remove, skip, and end success, and of an answer success that stored the answer. */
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
  /** Null iff phase === "lobby"; in "ended" the last round played, which may be a discarded one. */
  round: RoundView | null;
  /**
   * Non-null iff phase is revealed, or phase is ended and the round was not discarded; for
   * round.index, with the host's review applied. Its `suggestions` are present only for the host
   * in "revealed".
   */
  reveal: RoundReveal | null;
};

/** Body of a /answer success that stored nothing: the entry the typed answer is corrected to. */
export type AnswerSuggestion = { suggestion: string };

/**
 * Body of a /answer success that stored nothing: the typed answer matches no accepted answer, so the
 * host will judge it. Sending the same text with `confirmUnlisted` stores it.
 */
export type AnswerUnlisted = { unlisted: true };

/** Body of every /answer success. */
export type SubmitAnswerResult = RoomView | AnswerSuggestion | AnswerUnlisted;

export type CreateRoomResponse = { roomId: string; hostToken: string };
export type JoinRoomResponse = { playerId: string; token: string };

export type DraftAnswersResponse = {
  answers: AcceptedAnswer[];
  /** True iff served from the cache without a Claude call. */
  cached: boolean;
};
