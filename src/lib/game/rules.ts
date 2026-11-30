import "server-only";
import { fallbackFishColor } from "./fish-color";
import { ROUND_GRACE_MS } from "./limits";
import { roundDrinks } from "./review";
import type {
  MergeSuggestion,
  PlayerRecord,
  Prompt,
  RoomDoc,
  RoomView,
  RoundReveal,
  RoundState,
  RoundView,
  Viewer,
} from "./types";

export type ViewInput = {
  /** After the finalize step. */
  doc: RoomDoc;
  players: PlayerRecord[];
  viewer: Viewer;
  /** Non-null iff doc.phase === "answering". */
  answering: { answeredPlayerIds: string[]; myAnswer: string | null } | null;
  /**
   * Non-null iff doc.phase is "revealed", or "ended" with a round that was not discarded; already
   * reviewed. A reveal given for a discarded round is an input error. Its `suggestions` are ignored:
   * the view's come from `rawReveal`.
   */
  reveal: RoundReveal | null;
  /**
   * The stored raw reveal `reveal` was reviewed from; non-null whenever `reveal` is. Read for its
   * `suggestions` and for raw group membership only.
   */
  rawReveal: RoundReveal | null;
  /** Becomes serverNow. */
  now: number;
};

type RoundAnswers = Pick<RoundView, "answeredPlayerIds" | "myAnswer">;

function byJoinOrder(a: PlayerRecord, b: PlayerRecord): number {
  if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
  if (a.playerId === b.playerId) return 0;
  return a.playerId < b.playerId ? -1 : 1;
}

function inJoinOrder(players: PlayerRecord[]): PlayerRecord[] {
  return [...players].sort(byJoinOrder);
}

export function startRound(
  doc: RoomDoc,
  players: PlayerRecord[],
  prompt: Prompt,
  index: number,
  now: number,
): RoomDoc {
  const follows =
    doc.phase === "lobby"
      ? index === 0
      : doc.phase === "revealed" &&
        doc.round !== null &&
        index === doc.round.index + 1;
  if (!follows || index >= doc.promptCount) {
    throw new Error(`startRound: round ${index} cannot start from phase ${doc.phase}`);
  }
  return answeringRound(doc, players, prompt, index, now);
}

function answeringRound(
  doc: RoomDoc,
  players: PlayerRecord[],
  prompt: Prompt,
  index: number,
  now: number,
): RoomDoc {
  return {
    ...doc,
    phase: "answering",
    review: null,
    round: {
      index,
      prompt: prompt.text,
      startedAt: now,
      deadline: now + doc.timerSeconds * 1000,
      playerIds: inJoinOrder(players).map((p) => p.playerId),
    },
  };
}

/**
 * From `answering`, the next round; on the last prompt, the `ended` doc with the round discarded.
 * `nextPrompt` is read only when there is a next round, so it is null on the last prompt.
 */
export function skipRound(
  doc: RoomDoc,
  players: PlayerRecord[],
  nextPrompt: Prompt | null,
  now: number,
): RoomDoc {
  if (doc.phase !== "answering" || doc.round === null) {
    throw new Error(`skipRound: phase ${doc.phase} is not answering`);
  }
  const index = doc.round.index + 1;
  if (index >= doc.promptCount) return endEarly(doc);
  if (nextPrompt === null) {
    throw new Error(`skipRound: round ${index} needs its prompt`);
  }
  return answeringRound(doc, players, nextPrompt, index, now);
}

/**
 * From `answering`, ends with the round discarded; from `revealed`, ends with the round and review
 * kept (the caller locks the round's drinks first).
 */
export function endEarly(doc: RoomDoc): RoomDoc {
  const round = doc.round;
  if (round === null || (doc.phase !== "answering" && doc.phase !== "revealed")) {
    throw new Error(`endEarly: phase ${doc.phase} cannot end early`);
  }
  if (doc.phase === "revealed") return { ...doc, phase: "ended" };
  return { ...doc, phase: "ended", round: { ...round, discarded: true } };
}

export const isDiscarded = (doc: RoomDoc): boolean =>
  doc.phase === "ended" && doc.round?.discarded === true;

export function markRevealed(doc: RoomDoc): RoomDoc {
  if (doc.phase !== "answering") {
    throw new Error(`markRevealed: phase ${doc.phase} is not answering`);
  }
  return { ...doc, phase: "revealed" };
}

export function endGame(doc: RoomDoc): RoomDoc {
  if (doc.phase !== "revealed" || doc.round?.index !== doc.promptCount - 1) {
    throw new Error(`endGame: phase ${doc.phase} is not the last reveal`);
  }
  return { ...doc, phase: "ended" };
}

export const removedIds = (doc: RoomDoc): string[] => doc.removedPlayerIds ?? [];

/** Adds the round's drinks into `doc.drinks`, skipping removed players; the caller moves the phase on. */
export function lockDrinks(doc: RoomDoc, reviewedReveal: RoundReveal): RoomDoc {
  if (doc.phase !== "revealed" || reviewedReveal.roundIndex !== doc.round?.index) {
    throw new Error(
      `lockDrinks: cannot lock round ${reviewedReveal.roundIndex} in phase ${doc.phase}`,
    );
  }
  const removed = new Set(removedIds(doc));
  const drinks = { ...(doc.drinks ?? {}) };
  for (const [id, count] of Object.entries(roundDrinks(reviewedReveal))) {
    if (!removed.has(id)) drinks[id] = (drinks[id] ?? 0) + count;
  }
  return { ...doc, drinks };
}

/** In `answering` also drops the player from the round, so it can close once the rest answer. */
export function removeFromRoom(doc: RoomDoc, playerId: string): RoomDoc {
  const removedPlayerIds = [...removedIds(doc), playerId];
  if (doc.phase !== "answering" || doc.round === null) {
    return { ...doc, removedPlayerIds };
  }
  return {
    ...doc,
    removedPlayerIds,
    round: {
      ...doc.round,
      playerIds: doc.round.playerIds.filter((id) => id !== playerId),
    },
  };
}

export function shouldCloseRound(
  doc: RoomDoc,
  answeredCount: number,
  now: number,
): boolean {
  const round = doc.round;
  if (doc.phase !== "answering" || round === null) return false;
  return (
    answeredCount >= round.playerIds.length ||
    now >= round.deadline + ROUND_GRACE_MS
  );
}

function answersFromReveal(
  round: RoundState,
  reveal: RoundReveal,
  viewer: Viewer,
): RoundAnswers {
  const answered = new Set(
    reveal.entries.filter((e) => e.answer !== null).map((e) => e.playerId),
  );
  const viewerId = viewer.role === "player" ? viewer.playerId : null;
  const own = reveal.entries.find((e) => e.playerId === viewerId);
  return {
    answeredPlayerIds: round.playerIds.filter((id) => answered.has(id)),
    myAnswer: own?.answer ?? null,
  };
}

function roundAnswers(input: ViewInput, round: RoundState): RoundAnswers {
  const { doc, answering, reveal } = input;
  if (doc.phase === "answering") {
    if (answering === null) {
      throw new Error("buildRoomView: an answering room needs its answering input");
    }
    return {
      answeredPlayerIds: [...answering.answeredPlayerIds],
      myAnswer: answering.myAnswer,
    };
  }
  if (isDiscarded(doc)) return { answeredPlayerIds: [], myAnswer: null };
  if (reveal === null) {
    throw new Error(`buildRoomView: a ${doc.phase} room needs its reveal`);
  }
  if (reveal.roundIndex !== round.index) {
    throw new Error(
      `buildRoomView: reveal is for round ${reveal.roundIndex}, not ${round.index}`,
    );
  }
  return answersFromReveal(round, reveal, input.viewer);
}

function buildRoundView(input: ViewInput): RoundView | null {
  const { doc, viewer } = input;
  if (doc.phase === "lobby") return null;
  const round = doc.round;
  if (round === null) {
    throw new Error(`buildRoomView: a ${doc.phase} room has no round`);
  }
  const answers = roundAnswers(input, round);
  return {
    index: round.index,
    prompt: round.prompt,
    deadline: round.deadline,
    playerIds: [...round.playerIds],
    answeredPlayerIds: answers.answeredPlayerIds,
    myAnswer: viewer.role === "host" ? null : answers.myAnswer,
  };
}

/**
 * The stored pairs the host still has to decide: minus pairs already in one review cluster and pairs
 * with a group whose every member is rejected. Membership is by raw group, from `rawReveal`.
 */
function hostSuggestions(input: ViewInput): MergeSuggestion[] {
  const { doc, rawReveal } = input;
  if (input.viewer.role !== "host" || doc.phase !== "revealed" || rawReveal === null) return [];
  const stored = rawReveal.suggestions ?? [];
  if (stored.length === 0) return [];
  const review = doc.review && doc.review.roundIndex === doc.round?.index ? doc.review : null;
  const clusterOf = new Map<number, number>();
  for (const cluster of review?.merges ?? []) {
    for (const group of cluster) clusterOf.set(group, cluster[0]);
  }
  const rejected = new Set(review?.rejected ?? []);
  const liveGroups = new Set<number>();
  for (const entry of rawReveal.entries) {
    if (entry.group !== null && !rejected.has(entry.playerId)) liveGroups.add(entry.group);
  }
  return stored.filter(
    ({ groups: [a, b] }) =>
      liveGroups.has(a) &&
      liveGroups.has(b) &&
      (clusterOf.get(a) ?? a) !== (clusterOf.get(b) ?? b),
  );
}

function viewReveal(input: ViewInput): RoundReveal | null {
  if (input.reveal === null) return null;
  const reveal = { ...input.reveal };
  delete reveal.suggestions;
  const suggestions = hostSuggestions(input);
  return suggestions.length > 0 ? { ...reveal, suggestions } : reveal;
}

export function buildRoomView(input: ViewInput): RoomView {
  const { doc } = input;
  if (input.answering !== null && doc.phase !== "answering") {
    throw new Error(`buildRoomView: answering input given in phase ${doc.phase}`);
  }
  const revealPhase = doc.phase === "revealed" || doc.phase === "ended";
  if (input.reveal !== null && !revealPhase) {
    throw new Error(`buildRoomView: reveal given in phase ${doc.phase}`);
  }
  if (input.reveal !== null && isDiscarded(doc)) {
    throw new Error("buildRoomView: reveal given for a discarded round");
  }
  const removed = new Set(removedIds(doc));
  const locked = doc.drinks ?? {};
  const live =
    doc.phase === "revealed" && input.reveal !== null ? roundDrinks(input.reveal) : {};
  return {
    roomId: doc.roomId,
    serverNow: input.now,
    viewer: input.viewer,
    players: inJoinOrder(input.players)
      .filter((p) => !removed.has(p.playerId))
      .map((p) => ({
        playerId: p.playerId,
        name: p.name,
        drinks: (locked[p.playerId] ?? 0) + (live[p.playerId] ?? 0),
        color: p.color ?? fallbackFishColor(p.playerId),
      })),
    promptCount: doc.promptCount,
    timerSeconds: doc.timerSeconds,
    phase: doc.phase,
    round: buildRoundView(input),
    reveal: viewReveal(input),
  };
}
