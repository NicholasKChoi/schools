import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RoomView, Session } from "@/lib/game/types";
import { LobbyView } from "./lobby-view";
import { makePlayers, makeRoomView, ROOM_ID } from "./room-view-fixture";

vi.mock("@/lib/client/api", () => ({ advanceRoom: vi.fn(), removePlayer: vi.fn() }));

const hostSession: Session = { role: "host", token: "host-token" };

function renderLobby(view: RoomView, session: Session = hostSession) {
  const props = { roomId: ROOM_ID, session, applyView: vi.fn(), refresh: vi.fn() };
  const r = render(<LobbyView {...props} view={view} />);
  return { ...r, rerender: (next: RoomView) => r.rerender(<LobbyView {...props} view={next} />) };
}

const rows = () => within(screen.getByRole("list")).getAllByRole("listitem");
const rowNames = () => rows().map((li) => li.firstChild?.textContent);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("LobbyView players", () => {
  it("re-renders the list and count from a new view with an added player", () => {
    const first = makeRoomView({ players: makePlayers(["Ann", "Bob"]) });
    const second = { ...first, players: makePlayers(["Ann", "Bob", "Cy"]) };
    const { rerender } = renderLobby(first);
    expect(rowNames()).toEqual(["Ann", "Bob"]);
    expect(screen.getByText("2 players")).toBeTruthy();

    rerender(second);

    expect(rowNames()).toEqual(["Ann", "Bob", "Cy"]);
    expect(screen.getByText("3 players")).toBeTruthy();
  });

  it("shows the prompt count", () => {
    renderLobby(makeRoomView({ promptCount: 7 }));
    expect(screen.getByText("7 prompts")).toBeTruthy();
  });

  it("keeps the server's order", () => {
    const names = ["Zed", "Amy", "Mia"];
    expect([...names].sort()).not.toEqual(names);
    renderLobby(makeRoomView({ players: makePlayers(names) }));
    expect(rowNames()).toEqual(names);
  });
});

describe("LobbyView roles", () => {
  it("shows a player viewer 'you' on their own row only and no host content", () => {
    const players = makePlayers(["Ann", "Bob", "Cy"]);
    const viewer = { role: "player" as const, playerId: players[1].playerId, name: "Bob" };
    renderLobby(makeRoomView({ viewer, players }), {
      role: "player",
      playerId: viewer.playerId,
      token: "t",
    });

    expect(rows().map((li) => li.textContent)).toEqual(["Ann", "Bobyou", "Cy"]);
    expect(screen.getByRole("heading", { name: "Class is in session." })).toBeTruthy();
    expect(screen.getByText("Waiting for the host to start.")).toBeTruthy();
    expect(screen.queryByText(/hosting/i)).toBeNull();
    expect(screen.queryByText("Copy")).toBeNull();
    expect(screen.queryByText(`${window.location.origin}/r/${ROOM_ID}`)).toBeNull();
  });

  it("shows a host viewer the heading, link, Copy, and Start game, and no 'you' row", () => {
    renderLobby(makeRoomView());

    expect(screen.getByRole("heading", { name: /hosting/i })).toBeTruthy();
    expect(screen.getByText(`${window.location.origin}/r/${ROOM_ID}`)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start game" })).toBeTruthy();
    expect(screen.queryByText("you")).toBeNull();
    expect(screen.queryByText("Waiting for the host to start.")).toBeNull();
    expect(screen.queryByText("Class is in session.")).toBeNull();
    expect(screen.queryByText("Still filling up.")).toBeNull();
    expect(screen.getByRole("button", { name: "Remove Ann" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remove Bob" })).toBeTruthy();
  });
});

describe("LobbyView tank", () => {
  const guest = () => {
    const players = makePlayers(["Ann", "Bob"]);
    const viewer = { role: "player" as const, playerId: players[0].playerId, name: "Ann" };
    renderLobby(makeRoomView({ viewer, players }), { role: "player", playerId: viewer.playerId, token: "t" });
  };
  const tank = () => screen.queryByTestId("lobby-tank");
  const position = (a: Node | null, b: Node | null) => Boolean(a!.compareDocumentPosition(b!) & Node.DOCUMENT_POSITION_FOLLOWING);

  it("shows a guest the heading, status, tank, rotating line, count, and list in that order", () => {
    guest();
    const ordered = [
      screen.getByRole("heading", { name: "Class is in session." }),
      screen.getByText("Waiting for the host to start."),
      tank(),
      screen.getByText("Still filling up."),
      screen.getByText("2 players"),
      screen.getByRole("list"),
    ];

    ordered.slice(1).forEach((node, i) => expect(position(ordered[i], node)).toBe(true));
  });

  it("shows the host the tank after the room link and before the count, with no rotating line", () => {
    renderLobby(makeRoomView());

    expect(position(screen.getByText(`${window.location.origin}/r/${ROOM_ID}`), tank())).toBe(true);
    expect(position(tank(), screen.getByText("2 players"))).toBe(true);
    expect(screen.queryByText("Still filling up.")).toBeNull();
  });
});

describe("LobbyView room link", () => {
  const link = () => `${window.location.origin}/r/${ROOM_ID}`;
  const click = () => fireEvent.click(screen.getByRole("button", { name: "Copy" }));
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    renderLobby(makeRoomView());
  });

  it("copies exactly the displayed link once", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    click();
    await flush();
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(link());
    expect(screen.getByText("Copied")).toBeTruthy();
  });

  it.each([
    ["is absent", {}],
    ["rejects", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } }],
  ])("keeps the link visible and does not throw when the clipboard %s", async (_, nav) => {
    vi.stubGlobal("navigator", nav);
    click();
    await flush();
    expect(screen.getByText(link())).toBeTruthy();
    expect(screen.getByText(/copy it by hand/i)).toBeTruthy();
    expect(screen.queryByText("Copied")).toBeNull();
  });
});
