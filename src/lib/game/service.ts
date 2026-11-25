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
import {
  MAX_PLAYERS,
  ROOM_ID_ATTEMPTS,
  ROOM_ID_PATTERN,
  ROOM_TTL_SECONDS,
} from "./limits";
import { buildRoomView, type ViewInput } from "./rules";
import {
  normalizeName,
  type CreateRoomRequest,
  type JoinRoomRequest,
} from "./schemas";
import type {
  CreateRoomResponse,
  JoinRoomResponse,
  PlayerRecord,
  RoomDoc,
  RoomView,
  Session,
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

const roomNotFound = () =>
  new GameError("room_not_found", "That room does not exist.");
const unauthorized = () =>
  new GameError("unauthorized", "Your session is not valid for this room.");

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
    throw new GameError("wrong_password", "That password is not right.");
  }
  const named = normalizeName(req.name);
  if (named === null) {
    throw new GameError("invalid_request", "That name is not valid.");
  }
  const token = newToken();
  const tokenHash = hashToken(token);
  for (let attempt = 0; attempt < ROOM_ID_ATTEMPTS; attempt++) {
    const record: PlayerRecord = {
      playerId: newPlayerId(),
      name: named.name,
      nameKey: named.nameKey,
      joinedAt: deps.now(),
      tokenHash,
    };
    const result = await deps.store.addPlayer(
      roomId,
      record,
      MAX_PLAYERS,
      doc.expiresAt,
    );
    if (result === "ok") return { playerId: record.playerId, token };
    if (result === "name_taken") {
      throw new GameError("name_taken", "Someone in this room has that name.");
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

async function revealInput(
  deps: GameDeps,
  { roomId, doc }: AuthedRoom,
): Promise<ViewInput["reveal"]> {
  const round = doc.round;
  if ((doc.phase !== "revealed" && doc.phase !== "ended") || round === null) {
    return null;
  }
  const reveal = await deps.store.getReveal(roomId, round.index);
  if (reveal === null) {
    throw new GameError(
      "internal",
      `Room ${roomId} is ${doc.phase} but has no reveal for round ${round.index}.`,
    );
  }
  return reveal;
}

export async function getRoomView(
  deps: GameDeps,
  roomId: string,
  auth: AuthInput,
): Promise<RoomView> {
  const room = await authenticate(deps, roomId, auth);
  const answering = await answeringInput(deps, room);
  const reveal = await revealInput(deps, room);
  return buildRoomView({
    doc: room.doc,
    players: room.players,
    viewer: room.viewer,
    answering,
    reveal,
    now: deps.now(),
  });
}
