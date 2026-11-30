import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchRoomState } from "@/lib/client/api";
import { saveSession } from "@/lib/client/session";
import type { RevealEntry, RoomView, Session } from "@/lib/game/types";
import { RoomScreen } from "./room-screen";
import { makePlayers, makeRoomView, ROOM_ID } from "./room-view-fixture";

vi.mock("@/lib/client/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/client/api")>()),
  fetchRoomState: vi.fn(),
}));

const fetchMock = vi.mocked(fetchRoomState);

const hostSession: Session = { role: "host", token: "host-token" };
const players = makePlayers(["Ann", "Bob", "Cy"]).map((p, i) => ({ ...p, drinks: [1, 1, 0][i] }));
const [ann, bob, cy] = players;
const playerSession: Session = { role: "player", playerId: ann.playerId, token: "ann-token" };

const entries: RevealEntry[] = [
  { playerId: ann.playerId, name: "Ann", answer: "Pizza", group: 0, schooled: true, heading: "pizza" },
  { playerId: bob.playerId, name: "Bob", answer: "pizza", group: 0, schooled: true, heading: "pizza" },
  { playerId: cy.playerId, name: "Cy", answer: "Tacos", group: 1, schooled: false },
];

function roundView(myAnswer: string | null): Partial<RoomView> {
  return {
    viewer: { role: "player", playerId: ann.playerId, name: "Ann" },
    players,
    serverNow: Date.now(),
    phase: "answering",
    round: {
      index: 0,
      prompt: "Name a food",
      deadline: Date.now() + 60_000,
      playerIds: players.map((p) => p.playerId),
      answeredPlayerIds: myAnswer === null ? [] : [ann.playerId],
      myAnswer,
    },
  };
}

function revealedView(viewer: RoomView["viewer"]): Partial<RoomView> {
  return {
    viewer,
    players,
    serverNow: Date.now(),
    phase: "revealed",
    round: {
      index: 0,
      prompt: "Name a food",
      deadline: Date.now() - 60_000,
      playerIds: players.map((p) => p.playerId),
      answeredPlayerIds: players.map((p) => p.playerId),
      myAnswer: null,
    },
    reveal: { roundIndex: 0, entries },
  };
}

type Case = [string, Session, Partial<RoomView>, () => void];

const cases: Case[] = [
  [
    "a player in answering with no answer yet",
    playerSession,
    roundView(null),
    () => expect(screen.getByRole("form", { name: "Answer" })).toBeTruthy(),
  ],
  [
    "a player in answering who already answered",
    playerSession,
    roundView("my pizza"),
    () => {
      expect(screen.getByText("my pizza").parentElement?.textContent).toBe("Locked in: my pizza. No take-backs.");
      expect(screen.queryByRole("form", { name: "Answer" })).toBeNull();
    },
  ],
  [
    "a player in revealed",
    playerSession,
    revealedView({ role: "player", playerId: ann.playerId, name: "Ann" }),
    () => {
      expect(screen.getByRole("heading", { name: "pizza" })).toBeTruthy();
      expect(screen.getByText("Tacos")).toBeTruthy();
      expect(screen.getByText("Waiting for the host")).toBeTruthy();
    },
  ],
  [
    "the host in revealed",
    hostSession,
    revealedView({ role: "host" }),
    () => expect(screen.getByRole("button", { name: "Next prompt" })).toBeTruthy(),
  ],
];

async function renderScreen() {
  const r = render(<RoomScreen roomId={ROOM_ID} />);
  await act(async () => {});
  return r;
}

const passwordField = () => screen.queryByLabelText("Room password");

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("RoomScreen with a stored session", () => {
  it.each(cases)("resumes %s, also after the tab is closed and reopened", async (_name, session, overrides, expectPhase) => {
    fetchMock.mockResolvedValue({ ok: true, data: makeRoomView(overrides) });

    await renderScreen();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(passwordField()).not.toBeNull();
    cleanup();

    saveSession(ROOM_ID, session);
    for (const visit of ["first", "reopened"]) {
      fetchMock.mockClear();
      await renderScreen();

      expect(fetchMock, visit).toHaveBeenCalledWith(ROOM_ID, session);
      expect(passwordField(), visit).toBeNull();
      expectPhase();
      cleanup();
    }
  });
});
