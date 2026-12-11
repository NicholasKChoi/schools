import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { joinRoom, type ClientErrorCode } from "@/lib/client/api";
import { clearSession, loadSession, saveSession } from "@/lib/client/session";
import { useRoomState, type RoomStateHook } from "@/lib/client/use-room-state";
import { ROOM_ID_PATTERN } from "@/lib/game/limits";
import type { RoomView, Session } from "@/lib/game/types";
import { RoomScreen } from "./room-screen";
import { makePlayers, makeRoomView, ROOM_ID } from "./room-view-fixture";

vi.mock("@/lib/client/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/client/api")>()),
  joinRoom: vi.fn(),
  advanceRoom: vi.fn(),
  submitAnswer: vi.fn(),
  skipPrompt: vi.fn(),
  endGame: vi.fn(),
  removePlayer: vi.fn(),
}));
vi.mock("@/lib/client/session", () => ({
  loadSession: vi.fn(),
  saveSession: vi.fn(),
  clearSession: vi.fn(),
}));
vi.mock("@/lib/client/use-room-state", () => ({ useRoomState: vi.fn() }));

const loadMock = vi.mocked(loadSession);
const saveMock = vi.mocked(saveSession);
const clearMock = vi.mocked(clearSession);
const joinMock = vi.mocked(joinRoom);
const hookMock = vi.mocked(useRoomState);

const OTHER_ROOM_ID = "m4n8qr3zbc";
const hostSession: Session = { role: "host", token: "host-token" };
const UPPER = ROOM_ID.toUpperCase();

let hook: RoomStateHook;

function setHook(patch: Partial<RoomStateHook>) {
  hook = {
    view: null,
    error: null,
    clockOffsetMs: 0,
    applyView: vi.fn(),
    refresh: vi.fn(),
    ...patch,
  };
}

beforeEach(() => {
  setHook({});
  hookMock.mockImplementation(() => hook);
  loadMock.mockReturnValue(hostSession);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const homeLink = (name: RegExp) =>
  screen.getByRole("link", { name }).getAttribute("href");
const passwordField = () => screen.queryByLabelText("Room password");

async function renderScreen(roomId: string = ROOM_ID) {
  const r = render(<RoomScreen roomId={roomId} />);
  await act(async () => {});
  return {
    ...r,
    rerenderWith: async (next: string = roomId) => {
      r.rerender(<RoomScreen roomId={next} />);
      await act(async () => {});
    },
  };
}

describe("RoomScreen room id", () => {
  it.each([
    ["too short", "k3m7pq2xy"],
    ["too long", "k3m7pq2xyaa"],
    ["a character outside the alphabet", "k3m7pq2xyl"],
    ["a zero", "k3m7pq2xy0"],
  ])("shows not-found without any request or session read for an id that is %s", async (_, id) => {
    expect(ROOM_ID_PATTERN.test(id.toLowerCase())).toBe(false);
    await renderScreen(id);

    expect(screen.getByText("No such room. Check the link, or the person who sent it.")).toBeTruthy();
    expect(homeLink(/home/i)).toBe("/");
    expect(loadMock).not.toHaveBeenCalled();
    expect(hookMock).not.toHaveBeenCalled();
  });

  it("does not show not-found for an id that passes only after lowercasing", async () => {
    expect(ROOM_ID_PATTERN.test(UPPER)).toBe(false);
    await renderScreen(UPPER);
    expect(screen.queryByText("No such room. Check the link, or the person who sent it.")).toBeNull();
  });

  it("passes only the lowercased id to the session, the hook, and the room link", async () => {
    setHook({ view: makeRoomView() });
    await renderScreen(UPPER);

    expect(loadMock).toHaveBeenCalledWith(ROOM_ID);
    expect(hookMock).toHaveBeenCalled();
    for (const [id] of hookMock.mock.calls) expect(id).toBe(ROOM_ID);
    expect(screen.getByText(`${window.location.origin}/r/${ROOM_ID}`)).toBeTruthy();
    expect(document.body.textContent).not.toContain(UPPER);
  });

  it("passes only the lowercased id to joinRoom and saveSession", async () => {
    loadMock.mockReturnValue(null);
    joinMock.mockResolvedValue({ ok: true, data: { playerId: "player000001", token: "t" } });
    await renderScreen(UPPER);
    fireEvent.change(screen.getByLabelText("Room password"), { target: { value: "pizza" } });
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Bob" } });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Dive in" }));
    });

    expect(joinMock.mock.calls[0][0]).toBe(ROOM_ID);
    expect(saveMock.mock.calls[0][0]).toBe(ROOM_ID);
  });

  it("passes only the lowercased id to clearSession on a terminal error", async () => {
    setHook({ view: makeRoomView(), error: "unauthorized" });
    await renderScreen(UPPER);
    expect(clearMock).toHaveBeenCalledTimes(1);
    expect(clearMock).toHaveBeenCalledWith(ROOM_ID);
  });

  it("re-reads the session on a room change and never pairs the new id with the old session", async () => {
    const sessions: Record<string, Session | null> = {
      [ROOM_ID]: hostSession,
      [OTHER_ROOM_ID]: null,
    };
    loadMock.mockImplementation((id) => sessions[id]);
    setHook({ view: makeRoomView() });
    const { rerenderWith } = await renderScreen(ROOM_ID);
    expect(hookMock).toHaveBeenCalledWith(ROOM_ID, hostSession);

    await rerenderWith(OTHER_ROOM_ID);

    expect(loadMock).toHaveBeenLastCalledWith(OTHER_ROOM_ID);
    expect(passwordField()).toBeTruthy();
    expect(hookMock.mock.calls.filter(([id]) => id === OTHER_ROOM_ID)).toEqual([]);
  });
});

describe("RoomScreen session", () => {
  it("shows JoinForm and never calls the hook with no stored session", async () => {
    loadMock.mockReturnValue(null);
    await renderScreen();
    expect(passwordField()).toBeTruthy();
    expect(hookMock).not.toHaveBeenCalled();
  });

  it("polls with the id and stored session and shows loading until the first view", async () => {
    await renderScreen();
    expect(hookMock).toHaveBeenCalledWith(ROOM_ID, hostSession);
    expect(screen.getByRole("status").textContent).toBe("Finding the tank…");
    expect(passwordField()).toBeNull();
  });

  it("does not read the session or show JoinForm during a server render", () => {
    const html = renderToString(<RoomScreen roomId={ROOM_ID} />);
    expect(loadMock).not.toHaveBeenCalled();
    expect(html).not.toContain("Room password");
    expect(html).toContain("Finding the tank…");
    expect(html).toContain('role="status"');
  });

  it("starts polling with the saved session right after a successful join, with no reload", async () => {
    loadMock.mockReturnValue(null);
    joinMock.mockResolvedValue({ ok: true, data: { playerId: "player000001", token: "tok" } });
    await renderScreen();
    expect(hookMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Room password"), { target: { value: "pizza" } });
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Bob" } });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Dive in" }));
    });

    const session: Session = { role: "player", playerId: "player000001", token: "tok" };
    expect(saveMock).toHaveBeenCalledWith(ROOM_ID, session);
    expect(hookMock).toHaveBeenCalledWith(ROOM_ID, session);
    expect(saveMock.mock.invocationCallOrder[0]).toBeLessThan(
      hookMock.mock.invocationCallOrder[0],
    );
    expect(passwordField()).toBeNull();
  });
});

describe("RoomScreen terminal errors", () => {
  it.each<["unauthorized" | "room_not_found" | "player_removed", () => HTMLElement | null]>([
    ["unauthorized", passwordField],
    ["room_not_found", () => screen.queryByText("No such room. Check the link, or the person who sent it.")],
    ["player_removed", passwordField],
  ])("on %s clears the session once, shows the next screen, and stops the hook", async (code, shown) => {
    setHook({ view: makeRoomView(), error: code });
    const { rerenderWith } = await renderScreen();

    expect(clearMock).toHaveBeenCalledTimes(1);
    expect(clearMock).toHaveBeenCalledWith(ROOM_ID);
    expect(shown()).toBeTruthy();

    const calls = hookMock.mock.calls.length;
    await rerenderWith();
    await rerenderWith();
    expect(hookMock.mock.calls.length).toBe(calls);
    expect(clearMock).toHaveBeenCalledTimes(1);
  });

  it("shows JoinForm after unauthorized and a link home after room_not_found", async () => {
    setHook({ view: makeRoomView(), error: "unauthorized" });
    const first = await renderScreen();
    expect(passwordField()).toBeTruthy();
    first.unmount();

    setHook({ view: makeRoomView(), error: "room_not_found" });
    await renderScreen();
    expect(homeLink(/home/i)).toBe("/");
    expect(passwordField()).toBeNull();
  });
});

describe("RoomScreen removed notice", () => {
  const notice = () => screen.queryByText(/removed you/i);

  it("shows above the join form on player_removed only, and clears after joining again", async () => {
    setHook({ view: makeRoomView(), error: null });
    const active = await renderScreen();
    expect(notice()).toBeNull();
    expect(passwordField()).toBeNull();
    expect(screen.getByRole("list", { name: "Players" })).toBeTruthy();

    setHook({ view: makeRoomView(), error: "player_removed" });
    await active.rerenderWith();
    expect(clearMock).toHaveBeenCalledWith(ROOM_ID);
    expect(screen.queryByRole("list", { name: "Players" })).toBeNull();
    expect(notice()?.textContent).toBe(
      "The host removed you from this room. Hall pass revoked. You can join again with a new name.",
    );
    expect(passwordField()).toBeTruthy();
    const position = notice()!.compareDocumentPosition(passwordField()!);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    joinMock.mockResolvedValue({ ok: true, data: { playerId: "player000001", token: "t" } });
    setHook({ view: makeRoomView(), error: null });
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Cy" } });
    fireEvent.change(passwordField()!, { target: { value: "pw" } });
    fireEvent.click(screen.getByRole("button", { name: "Dive in" }));
    await act(async () => {});
    expect(notice()).toBeNull();
    expect(passwordField()).toBeNull();
  });

  it.each<[string, ClientErrorCode | null, Session | null]>([
    ["unauthorized", "unauthorized", hostSession],
    ["a first load with no session", null, null],
  ])("is absent on %s", async (_name, error, session) => {
    loadMock.mockReturnValue(session);
    setHook({ view: error === null ? null : makeRoomView(), error });
    await renderScreen();
    expect(passwordField()).toBeTruthy();
    expect(notice()).toBeNull();
  });
});

describe("RoomScreen reconnecting", () => {
  it.each<ClientErrorCode>(["store_unavailable", "network_error"])(
    "keeps the view and shows a banner on %s, until the error clears",
    async (code) => {
      setHook({ view: makeRoomView({ players: makePlayers(["Ann", "Bob"]) }), error: code });
      const { rerenderWith } = await renderScreen();

      expect(screen.getByText("Lost you for a second. Looking.")).toBeTruthy();
      const start = screen.getByRole("button", { name: "Start game" }) as HTMLButtonElement;
      expect(start.matches(":disabled")).toBe(false);
      expect(clearMock).not.toHaveBeenCalled();

      setHook({ view: makeRoomView({ players: makePlayers(["Ann", "Bob"]) }), error: null });
      await rerenderWith();
      expect(screen.queryByText("Lost you for a second. Looking.")).toBeNull();
      expect(screen.getByRole("button", { name: "Start game" })).toBeTruthy();
    },
  );

  it("shows a reconnecting state, not JoinForm, with no view yet", async () => {
    setHook({ error: "network_error" });
    await renderScreen();
    expect(screen.getByText("Lost you for a second. Looking.")).toBeTruthy();
    expect(passwordField()).toBeNull();
    expect(clearMock).not.toHaveBeenCalled();
  });
});

describe("RoomScreen phases", () => {
  const players = makePlayers(["Ann", "Bob"]);
  const reveal = (): RoomView["reveal"] => ({
    roundIndex: 0,
    entries: [
      { playerId: players[0].playerId, name: "Ann", answer: "Ohio", group: 0, schooled: true },
      { playerId: players[1].playerId, name: "Bob", answer: "Ohio", group: 0, schooled: true },
    ],
  });
  const round = (prompt: string): RoomView["round"] => ({
    index: 0,
    prompt,
    deadline: 1_700_000_060_000,
    playerIds: players.map((p) => p.playerId),
    answeredPlayerIds: [],
    myAnswer: null,
  });
  const views: Record<string, RoomView> = {
    lobby: makeRoomView({ players }),
    answering: makeRoomView({ players, phase: "answering", round: round("Name an answering state") }),
    revealed: makeRoomView({
      players,
      phase: "revealed",
      round: round("Name a revealed state"),
      reveal: reveal(),
    }),
    ended: makeRoomView({
      players,
      phase: "ended",
      round: round("Name an ended state"),
      reveal: reveal(),
    }),
  };

  it("maps lobby to the lobby", async () => {
    setHook({ view: views.lobby });
    await renderScreen();
    expect(screen.getByRole("button", { name: "Start game" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Report card" })).toBeNull();
  });

  it("maps answering to the round view", async () => {
    setHook({ view: views.answering });
    await renderScreen();
    expect(screen.getByText("Name an answering state")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Answers in" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start game" })).toBeNull();
  });

  it("maps revealed to the reveal view with the host's advance button", async () => {
    setHook({ view: views.revealed });
    await renderScreen();
    expect(screen.getByText("Name a revealed state")).toBeTruthy();
    expect(screen.getAllByText("Schooled!")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /^(Next prompt|End game)$/ })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Report card" })).toBeNull();
  });

  it("maps ended to the report card, then the last reveal, with no host controls", async () => {
    setHook({ view: views.ended });
    await renderScreen();
    const card = screen.getByRole("region", { name: "Report card" });
    const heading = screen.getByRole("heading", { name: "Report card" });
    const dismissed = screen.getByText("Class dismissed.");
    const summary = screen.getByRole("list", { name: "Drinks per player" });
    const hallPass = screen.getByText("Hall pass not required.");
    const link = screen.getByRole("link", { name: "Start a new term" });
    const reveal = screen.getByText("Schooled!");
    expect(screen.getByText("Name an ended state")).toBeTruthy();
    expect(screen.getAllByText("Schooled!")).toHaveLength(1);
    expect(homeLink(/^Start a new term$/)).toBe("/");
    expect(screen.queryByText("Game over")).toBeNull();
    expect(screen.queryByText(/create a new room/i)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("list", { name: "Players" })).toBeNull();
    const follows = (a: Node, b: Node) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
    const inOrder = [heading, dismissed, summary, hallPass, link, reveal];
    inOrder.slice(1).forEach((node, i) => expect(follows(inOrder[i], node)).toBeTruthy());
    for (const inside of [heading, dismissed, summary, hallPass, link]) expect(card.contains(inside)).toBe(true);
    expect(card.contains(reveal)).toBe(false);
  });

  it("shows the report card and the link, with no reveal, when ended has a null reveal", async () => {
    setHook({ view: { ...views.ended, reveal: null } });
    await renderScreen();
    expect(screen.getByRole("heading", { name: "Report card" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Drinks per player" })).toBeTruthy();
    expect(screen.queryByText("Schooled!")).toBeNull();
    expect(screen.queryByText("Name an ended state")).toBeNull();
    expect(homeLink(/^Start a new term$/)).toBe("/");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each(["answering", "revealed"] as const)(
    "shows one player list with drinks in %s",
    async (phase) => {
      const drinkers = players.map((p, i) => ({ ...p, drinks: i + 3 }));
      const viewer = { role: "player" as const, playerId: "player000009", name: "Zed" };
      setHook({ view: { ...views[phase], viewer, players: drinkers } });
      await renderScreen();
      const list = screen.getByRole("list", { name: "Players" });
      expect(list.textContent).toBe("Ann3 drinksBob4 drinks");
    },
  );

  it("shows no drink counts in the lobby", async () => {
    setHook({ view: { ...views.lobby, players: players.map((p) => ({ ...p, drinks: 0 })) } });
    await renderScreen();
    expect(screen.getAllByRole("list", { name: "Players" })).toHaveLength(1);
    expect(document.body.textContent).not.toContain("drinks");
  });
});

describe("RoomScreen how to play", () => {
  const players = makePlayers(["Ann", "Bob"]);
  const round: RoomView["round"] = {
    index: 0,
    prompt: "Name a state",
    deadline: 1_700_000_060_000,
    playerIds: players.map((p) => p.playerId),
    answeredPlayerIds: [],
    myAnswer: null,
  };
  const reveal: RoomView["reveal"] = { roundIndex: 0, entries: [] };
  const playerSession: Session = { role: "player", playerId: players[0].playerId, token: "t" };

  it.each<[string, Session | null, Partial<RoomView>]>([
    ["the join form", null, {}],
    ["the lobby as host", hostSession, { players }],
    ["the lobby as player", playerSession, { players }],
    ["answering as host", hostSession, { players, phase: "answering", round }],
    ["answering as player", playerSession, { players, phase: "answering", round }],
    ["revealed as host", hostSession, { players, phase: "revealed", round, reveal }],
    ["revealed as player", playerSession, { players, phase: "revealed", round, reveal }],
    ["ended as host", hostSession, { players, phase: "ended", round, reveal }],
    ["ended as player", playerSession, { players, phase: "ended", round, reveal }],
  ])("shows the explainer, collapsed, on %s", async (_, session, patch) => {
    loadMock.mockReturnValue(session);
    if (session !== null) setHook({ view: makeRoomView(patch) });
    await renderScreen();

    const details = screen.getByText("How to play").closest("details");
    expect(details).not.toBeNull();
    expect(details?.hasAttribute("open")).toBe(false);
    expect(details?.textContent).toMatch(/same prompt/i);
  });
});
