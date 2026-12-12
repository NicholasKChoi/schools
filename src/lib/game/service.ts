import "server-only";
import type { RoomStore } from "@/lib/store/types";
import {
  hashPassword,
  hashToken,
  newPlayerId,
  newRoomId,
  newToken,
  verifyPassword,
  verifyToken,
} from "./auth";
import { GameError } from "./errors";
import { nextFishColor } from "./fish-color";
import {
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  ROOM_ID_ATTEMPTS,
  ROOM_ID_PATTERN,
  ROOM_TTL_SECONDS,
  ROUND_GRACE_MS,
} from "./limits";
import { computeReveal } from "./match";
import { normalizeAnswer } from "./normalize";
import { applyReview, nextReview } from "./review";
import {
  buildRoomView,
  endEarly,
  endGame,
  isDiscarded,
  lockDrinks,
  markRevealed,
  removedIds,
  removeFromRoom,
  shouldCloseRound,
  skipRound,
  startRound,
  type ViewInput,
} from "./rules";
import {
  normalizeName,
  type AdvanceRequest,
  type CreateRoomRequest,
  type EndRequest,
  type EndRoundRequest,
  type JoinRoomRequest,
  type RemovePlayerRequest,
  type ReviewRequest,
  type SkipRequest,
  type SubmitAnswerRequest,
} from "./schemas";
import { isUnlisted, suggestEntry } from "./suggest";
import type {
  CreateRoomResponse,
  JoinRoomResponse,
  PlayerRecord,
  Prompt,
  RoomDoc,
  RoomView,
  RoundReveal,
  Session,
  SubmitAnswerResult,
  Viewer,
} from "./types";

export type GameDeps = { store: RoomStore; now: () => number };
/** From parseAuthHeader. */
export type AuthInput = Session | null;

type AuthedRoom = {
  roomId: string;
  doc: RoomDoc;
  players: PlayerRecord[];
  viewer: Viewer;
};

/** Swap attempts per finalize step, advance, review edit, removal, skip, or end before giving up. */
const SWAP_ATTEMPTS = 3;

const roomNotFound = () =>
  new GameError("room_not_found", "That room does not exist.");
const unauthorized = () =>
  new GameError("unauthorized", "Your session is not valid for this room.");
const roundClosed = () =>
  new GameError("round_closed", "This round is closed.");
const staleState = () =>
  new GameError("stale_state", "The room has moved on. Refresh and try again.");

/** Lowercases the raw id; an id failing the pattern is `room_not_found` without a store call. */
function parseRoomId(rawRoomId: string): string {
  const roomId = rawRoomId.toLowerCase();
  if (!ROOM_ID_PATTERN.test(roomId)) throw roomNotFound();
  return roomId;
}

async function loadRoom(deps: GameDeps, roomId: string): Promise<RoomDoc> {
  const doc = await deps.store.getRoom(roomId);
  if (doc === null) throw roomNotFound();
  return doc;
}

async function authenticate(
  deps: GameDeps,
  rawRoomId: string,
  auth: AuthInput,
): Promise<AuthedRoom> {
  const roomId = parseRoomId(rawRoomId);
  const doc = await loadRoom(deps, roomId);
  if (auth === null) throw unauthorized();
  if (auth.role === "host") {
    if (!verifyToken(auth.token, doc.hostTokenHash)) throw unauthorized();
    const players = await deps.store.listPlayers(roomId);
    return { roomId, doc, players, viewer: { role: "host" } };
  }
  const players = await deps.store.listPlayers(roomId);
  const player = players.find((p) => p.playerId === auth.playerId);
  if (player === undefined || !verifyToken(auth.token, player.tokenHash)) {
    throw unauthorized();
  }
  if (removedIds(doc).includes(player.playerId)) {
    throw new GameError("player_removed", "The host removed you from this room.");
  }
  const viewer: Viewer = {
    role: "player",
    playerId: player.playerId,
    name: player.name,
  };
  return { roomId, doc, players, viewer };
}

export async function createRoom(
  deps: GameDeps,
  req: CreateRoomRequest,
): Promise<CreateRoomResponse> {
  const passwordHash = await hashPassword(req.password);
  const hostToken = newToken();
  const createdAt = deps.now();
  const base: Omit<RoomDoc, "roomId"> = {
    version: 1,
    createdAt,
    expiresAt: createdAt + ROOM_TTL_SECONDS * 1000,
    passwordHash,
    hostTokenHash: hashToken(hostToken),
    timerSeconds: req.timerSeconds,
    promptCount: req.prompts.length,
    phase: "lobby",
    round: null,
  };
  for (let attempt = 0; attempt < ROOM_ID_ATTEMPTS; attempt++) {
    const roomId = newRoomId();
    const result = await deps.store.createRoom({ ...base, roomId }, req.prompts);
    if (result === "ok") return { roomId, hostToken };
  }
  throw new GameError(
    "store_unavailable",
    "Could not find a free room id. Try again.",
  );
}

export async function joinRoom(
  deps: GameDeps,
  rawRoomId: string,
  req: JoinRoomRequest,
): Promise<JoinRoomResponse> {
  const roomId = parseRoomId(rawRoomId);
  const doc = await loadRoom(deps, roomId);
  if (doc.phase === "ended") {
    throw new GameError("game_ended", "This game has ended.");
  }
  if (!(await verifyPassword(req.password, doc.passwordHash))) {
    throw new GameError("wrong_password", "Wrong password. The host knows it.");
  }
  const named = normalizeName(req.name);
  if (named === null) {
    throw new GameError("invalid_request", "That name is not valid.");
  }
  const token = newToken();
  const tokenHash = hashToken(token);
  // Removed players' records stay in the store, so their slots are never reused.
  const color = nextFishColor((await deps.store.listPlayers(roomId)).length);
  for (let attempt = 0; attempt < ROOM_ID_ATTEMPTS; attempt++) {
    const record: PlayerRecord = {
      playerId: newPlayerId(),
      name: named.name,
      nameKey: named.nameKey,
      joinedAt: deps.now(),
      tokenHash,
      color,
    };
    const result = await deps.store.addPlayer(
      roomId,
      record,
      MAX_PLAYERS,
      doc.expiresAt,
      removedIds(doc),
    );
    if (result === "ok") return { playerId: record.playerId, token };
    if (result === "name_taken") {
      throw new GameError("name_taken", "Someone here already has that name. Pick another.");
    }
    if (result === "room_full") {
      throw new GameError("room_full", "This room is full.");
    }
  }
  throw new GameError(
    "store_unavailable",
    "Could not find a free player id. Try again.",
  );
}

async function answeringInput(
  deps: GameDeps,
  { roomId, doc, viewer }: AuthedRoom,
): Promise<ViewInput["answering"]> {
  const round = doc.round;
  if (doc.phase !== "answering" || round === null) return null;
  const answers = await deps.store.listAnswers(roomId, round.index);
  const answered = (id: string) => Object.hasOwn(answers, id);
  const inRound =
    viewer.role === "player" && round.playerIds.includes(viewer.playerId);
  return {
    answeredPlayerIds: round.playerIds.filter(answered),
    myAnswer: inRound && answered(viewer.playerId) ? answers[viewer.playerId] : null,
  };
}

/** The stored raw reveal of the doc's round; a missing one is `internal`. */
async function rawReveal(
  deps: GameDeps,
  roomId: string,
  doc: RoomDoc,
): Promise<RoundReveal> {
  const index = doc.round?.index;
  const reveal =
    index === undefined ? null : await deps.store.getReveal(roomId, index);
  if (reveal === null) {
    throw new GameError(
      "internal",
      `Room ${roomId} is ${doc.phase} but has no reveal for round ${index}.`,
    );
  }
  return reveal;
}

async function revealInput(
  deps: GameDeps,
  { roomId, doc }: AuthedRoom,
): Promise<RoundReveal | null> {
  if ((doc.phase !== "revealed" && doc.phase !== "ended") || doc.round === null) {
    return null;
  }
  // A finalize that lost to the end may have stored a reveal for a discarded round; it is never shown.
  if (isDiscarded(doc)) return null;
  return rawReveal(deps, roomId, doc);
}

/** `knownReveal`, when given, is the stored raw reveal of `room.doc`'s round, so it is not read again. */
async function buildView(
  deps: GameDeps,
  room: AuthedRoom,
  knownReveal: RoundReveal | null = null,
): Promise<RoomView> {
  const answering = await answeringInput(deps, room);
  const raw = knownReveal ?? (await revealInput(deps, room));
  const reveal =
    raw === null ? null : applyReview(raw, room.doc.review ?? null, room.roomId);
  return buildRoomView({
    doc: room.doc,
    players: room.players,
    viewer: room.viewer,
    answering,
    reveal,
    rawReveal: raw,
    now: deps.now(),
  });
}

async function loadPrompt(
  deps: GameDeps,
  roomId: string,
  index: number,
): Promise<Prompt> {
  const prompt = await deps.store.getPrompt(roomId, index);
  if (prompt === null) {
    throw new GameError("internal", `Room ${roomId} has no prompt ${index}.`);
  }
  return prompt;
}

async function roundIsDue(
  deps: GameDeps,
  roomId: string,
  doc: RoomDoc,
): Promise<boolean> {
  const round = doc.round;
  if (doc.phase !== "answering" || round === null) return false;
  const answeredIds = await deps.store.listAnsweredIds(roomId, round.index);
  const answeredCount = answeredIds.filter((id) =>
    round.playerIds.includes(id),
  ).length;
  return shouldCloseRound(doc, answeredCount, deps.now());
}

/** Closes the round so no answer lands after the read, then stores the reveal once. */
async function storeReveal(
  deps: GameDeps,
  roomId: string,
  doc: RoomDoc,
): Promise<RoundReveal> {
  const round = doc.round;
  if (round === null) throw new Error("storeReveal: the doc has no round");
  await deps.store.closeRound(roomId, round.index, doc.expiresAt);
  const [answers, prompt, allPlayers] = await Promise.all([
    deps.store.listAnswers(roomId, round.index),
    loadPrompt(deps, roomId, round.index),
    deps.store.listPlayers(roomId),
  ]);
  const players = allPlayers.filter((p) => round.playerIds.includes(p.playerId));
  const reveal = computeReveal({
    roomId,
    roundIndex: round.index,
    prompt,
    players,
    answers,
  });
  // Another request may have stored its reveal first; that one is the round's reveal.
  return deps.store.putReveal(roomId, reveal, doc.expiresAt);
}

type Finalized = { doc: RoomDoc; reveal: RoundReveal | null };

type FinalizeOptions = {
  /**
   * Reveals this round whether or not it is due, while the doc is still `answering` it. Bound to the
   * requested index, not the re-read doc's, so after a skip lands between attempts the next round is
   * not revealed.
   */
  force?: { roundIndex: number };
};

/**
 * Moves a due `answering` round, or with `force` the named one, to `revealed`. Every write is
 * idempotent, so concurrent or interrupted calls converge. After `SWAP_ATTEMPTS` lost swaps it
 * returns the still-`answering` doc without an error, and a later request closes the round.
 */
async function finalizeRound(
  deps: GameDeps,
  roomId: string,
  doc: RoomDoc,
  { force }: FinalizeOptions = {},
): Promise<Finalized> {
  let current = doc;
  for (let attempt = 0; attempt < SWAP_ATTEMPTS; attempt++) {
    const ready =
      force === undefined
        ? await roundIsDue(deps, roomId, current)
        : current.phase === "answering" && current.round?.index === force.roundIndex;
    if (!ready) return { doc: current, reveal: null };
    const reveal = await storeReveal(deps, roomId, current);
    const next = { ...markRevealed(current), version: current.version + 1 };
    if (await deps.store.swapRoom(roomId, current.version, next)) {
      return { doc: next, reveal };
    }
    // A re-read doc no longer answering fails the trigger check and is returned as is.
    current = await loadRoom(deps, roomId);
  }
  return { doc: current, reveal: null };
}

export async function getRoomView(
  deps: GameDeps,
  roomId: string,
  auth: AuthInput,
): Promise<RoomView> {
  const room = await authenticate(deps, roomId, auth);
  const { doc, reveal } = await finalizeRound(deps, room.roomId, room.doc);
  return buildView(deps, { ...room, doc }, reveal);
}

export async function submitAnswer(
  deps: GameDeps,
  rawRoomId: string,
  auth: AuthInput,
  req: SubmitAnswerRequest,
): Promise<SubmitAnswerResult> {
  const room = await authenticate(deps, rawRoomId, auth);
  const { roomId, doc, viewer } = room;
  const round = doc.round;
  if (
    doc.phase !== "answering" ||
    round === null ||
    req.roundIndex !== round.index
  ) {
    throw roundClosed();
  }
  if (viewer.role !== "player" || !round.playerIds.includes(viewer.playerId)) {
    throw new GameError("not_in_round", "You are not playing this round.");
  }
  const closeAndThrow = async (): Promise<never> => {
    await finalizeRound(deps, roomId, doc);
    throw roundClosed();
  };
  if (deps.now() >= round.deadline + ROUND_GRACE_MS) await closeAndThrow();
  if (normalizeAnswer(req.text) === "") {
    throw new GameError("answer_empty", "That answer has no letters or digits.");
  }
  const prompt = await loadPrompt(deps, roomId, round.index);
  const suggestion = suggestEntry(prompt, req.text);
  if (suggestion !== null) return { suggestion };
  if (req.confirmUnlisted !== true && isUnlisted(prompt, req.text)) return { unlisted: true };
  const displayText = req.text.trim().replace(/\s+/g, " ");
  const result = await deps.store.submitAnswer(
    roomId,
    round.index,
    viewer.playerId,
    displayText,
    doc.expiresAt,
  );
  if (result === "already_answered") {
    throw new GameError("already_answered", "You already answered this round.");
  }
  if (result === "round_closed") await closeAndThrow();
  const finalized = await finalizeRound(deps, roomId, doc);
  return buildView(deps, { ...room, doc: finalized.doc }, finalized.reveal);
}

function matchesFrom(
  from: AdvanceRequest["from"] | EndRequest["from"],
  doc: RoomDoc,
): boolean {
  return (
    from.phase === doc.phase && from.roundIndex === (doc.round?.index ?? null)
  );
}

/**
 * The doc after the host's advance from `doc`, which is in `lobby` or `revealed`. Leaving `revealed`
 * locks the round's reviewed drinks in the same doc, before `startRound` clears the review.
 */
async function advancedDoc(
  deps: GameDeps,
  roomId: string,
  doc: RoomDoc,
  players: PlayerRecord[],
): Promise<RoomDoc> {
  let from = doc;
  if (doc.phase === "revealed") {
    const raw = await rawReveal(deps, roomId, doc);
    from = lockDrinks(doc, applyReview(raw, doc.review ?? null, roomId));
    if (doc.round?.index === doc.promptCount - 1) return endGame(from);
  }
  const removed = removedIds(doc);
  const active = players.filter((p) => !removed.includes(p.playerId));
  if (doc.phase === "lobby" && active.length < MIN_PLAYERS_TO_START) {
    throw new GameError(
      "not_enough_players",
      `At least ${MIN_PLAYERS_TO_START} players are needed to start.`,
    );
  }
  const index = doc.round === null ? 0 : doc.round.index + 1;
  const prompt = await loadPrompt(deps, roomId, index);
  return startRound(from, active, prompt, index, deps.now());
}

export async function advanceRoom(
  deps: GameDeps,
  rawRoomId: string,
  auth: AuthInput,
  req: AdvanceRequest,
): Promise<RoomView> {
  const room = await authenticate(deps, rawRoomId, auth);
  if (room.viewer.role !== "host") {
    throw new GameError("not_host", "Only the host can advance the game.");
  }
  const { roomId } = room;
  let doc = (await finalizeRound(deps, roomId, room.doc)).doc;
  for (let attempt = 0; attempt < SWAP_ATTEMPTS; attempt++) {
    if (!matchesFrom(req.from, doc)) throw staleState();
    const players = await deps.store.listPlayers(roomId);
    const next = await advancedDoc(deps, roomId, doc, players);
    const swapped = { ...next, version: doc.version + 1 };
    if (await deps.store.swapRoom(roomId, doc.version, swapped)) {
      return buildView(deps, { ...room, doc: swapped, players });
    }
    doc = await loadRoom(deps, roomId);
  }
  throw staleState();
}

/**
 * Applies one host edit to the review of the revealed round. An edit that changes nothing returns the
 * host's view without a swap; a lost swap re-applies the edit to the fresh review.
 */
export async function reviewRound(
  deps: GameDeps,
  rawRoomId: string,
  auth: AuthInput,
  req: ReviewRequest,
): Promise<RoomView> {
  const room = await authenticate(deps, rawRoomId, auth);
  if (room.viewer.role !== "host") {
    throw new GameError("not_host", "Only the host can review the answers.");
  }
  const { roomId } = room;
  let doc = (await finalizeRound(deps, roomId, room.doc)).doc;
  for (let attempt = 0; attempt < SWAP_ATTEMPTS; attempt++) {
    if (doc.phase !== "revealed" || doc.round?.index !== req.roundIndex) {
      throw staleState();
    }
    const raw = await rawReveal(deps, roomId, doc);
    const current = doc.review ?? null;
    const review = nextReview(raw, current, req.op);
    const empty = review.merges.length === 0 && review.rejected.length === 0;
    // nextReview returns its starting review itself on a no-op: `current`, or a fresh empty one.
    const unchanged =
      review === current || (empty && current?.roundIndex !== raw.roundIndex);
    if (unchanged) return buildView(deps, { ...room, doc }, raw);
    const swapped = { ...doc, review, version: doc.version + 1 };
    if (await deps.store.swapRoom(roomId, doc.version, swapped)) {
      return buildView(deps, { ...room, doc: swapped }, raw);
    }
    doc = await loadRoom(deps, roomId);
  }
  throw staleState();
}

/** A repeat removal returns the host's view without a swap. */
export async function removePlayer(
  deps: GameDeps,
  rawRoomId: string,
  auth: AuthInput,
  req: RemovePlayerRequest,
): Promise<RoomView> {
  const room = await authenticate(deps, rawRoomId, auth);
  if (room.viewer.role !== "host") {
    throw new GameError("not_host", "Only the host can remove a player.");
  }
  const { roomId } = room;
  let doc = room.doc;
  for (let attempt = 0; attempt < SWAP_ATTEMPTS; attempt++) {
    // Finalize before each removal swap: a round found due must close with this player still in it.
    // A round that turns due without a version bump after this check is not caught by the swap.
    doc = (await finalizeRound(deps, roomId, doc)).doc;
    if (await roundIsDue(deps, roomId, doc)) continue;
    if (doc.phase === "ended") {
      throw new GameError("game_ended", "This game has ended.");
    }
    const players = await deps.store.listPlayers(roomId);
    if (!players.some((p) => p.playerId === req.playerId)) {
      throw new GameError("player_not_found", "That player is not in this room.");
    }
    if (removedIds(doc).includes(req.playerId)) {
      return buildView(deps, { ...room, doc, players });
    }
    const swapped = { ...removeFromRoom(doc, req.playerId), version: doc.version + 1 };
    if (await deps.store.swapRoom(roomId, doc.version, swapped)) {
      return buildView(deps, { ...room, doc: swapped, players });
    }
    doc = await loadRoom(deps, roomId);
  }
  throw staleState();
}

/**
 * Leaves the answering round with no reveal and no drinks: to the next round, or on the last prompt
 * to `ended` with the round discarded. The round is closed before the swap, so no answer lands once
 * the room has moved on; after lost swaps it stays closed and `answering`, and a retry can still skip it.
 */
export async function skipPrompt(
  deps: GameDeps,
  rawRoomId: string,
  auth: AuthInput,
  req: SkipRequest,
): Promise<RoomView> {
  const room = await authenticate(deps, rawRoomId, auth);
  if (room.viewer.role !== "host") {
    throw new GameError("not_host", "Only the host can skip the prompt.");
  }
  const { roomId } = room;
  let doc = (await finalizeRound(deps, roomId, room.doc)).doc;
  for (let attempt = 0; attempt < SWAP_ATTEMPTS; attempt++) {
    if (doc.phase !== "answering" || doc.round?.index !== req.roundIndex) {
      throw staleState();
    }
    const index = req.roundIndex + 1;
    const nextPrompt =
      index < doc.promptCount ? await loadPrompt(deps, roomId, index) : null;
    const players = await deps.store.listPlayers(roomId);
    const removed = removedIds(doc);
    const active = players.filter((p) => !removed.includes(p.playerId));
    await deps.store.closeRound(roomId, req.roundIndex, doc.expiresAt);
    const next = skipRound(doc, active, nextPrompt, deps.now());
    const swapped = { ...next, version: doc.version + 1 };
    if (await deps.store.swapRoom(roomId, doc.version, swapped)) {
      return buildView(deps, { ...room, doc: swapped, players });
    }
    doc = await loadRoom(deps, roomId);
  }
  throw staleState();
}

/**
 * Reveals the answering round now, as its timer would: players with no stored answer get the no-answer
 * entry. A repeat on the already revealed round returns the view without a write; after lost swaps the
 * round stays closed and `answering`, and a retry or the timer reveals it.
 */
export async function endRound(
  deps: GameDeps,
  rawRoomId: string,
  auth: AuthInput,
  req: EndRoundRequest,
): Promise<RoomView> {
  const room = await authenticate(deps, rawRoomId, auth);
  if (room.viewer.role !== "host") {
    throw new GameError("not_host", "Only the host can end the round.");
  }
  const { roomId } = room;
  const settled = (await finalizeRound(deps, roomId, room.doc)).doc;
  const { doc, reveal } = await finalizeRound(deps, roomId, settled, {
    force: { roundIndex: req.roundIndex },
  });
  if (doc.phase !== "revealed" || doc.round?.index !== req.roundIndex) {
    throw staleState();
  }
  return buildView(deps, { ...room, doc }, reveal);
}

/**
 * Ends the game from `answering` (the round is closed, then discarded with no drinks) or from
 * `revealed` (the round's reviewed drinks are locked in the same swap, and the review is kept).
 */
export async function endGameEarly(
  deps: GameDeps,
  rawRoomId: string,
  auth: AuthInput,
  req: EndRequest,
): Promise<RoomView> {
  const room = await authenticate(deps, rawRoomId, auth);
  if (room.viewer.role !== "host") {
    throw new GameError("not_host", "Only the host can end the game.");
  }
  const { roomId } = room;
  let doc = (await finalizeRound(deps, roomId, room.doc)).doc;
  for (let attempt = 0; attempt < SWAP_ATTEMPTS; attempt++) {
    if (!matchesFrom(req.from, doc)) throw staleState();
    let raw: RoundReveal | null = null;
    let next: RoomDoc;
    if (req.from.phase === "answering") {
      await deps.store.closeRound(roomId, req.from.roundIndex, doc.expiresAt);
      next = endEarly(doc);
    } else {
      raw = await rawReveal(deps, roomId, doc);
      next = endEarly(lockDrinks(doc, applyReview(raw, doc.review ?? null, roomId)));
    }
    const swapped = { ...next, version: doc.version + 1 };
    if (await deps.store.swapRoom(roomId, doc.version, swapped)) {
      return buildView(deps, { ...room, doc: swapped }, raw);
    }
    doc = await loadRoom(deps, roomId);
  }
  throw staleState();
}
