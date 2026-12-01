import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { removePlayer, type ApiResult } from "@/lib/client/api";
import { fishColorVar, type FishColor } from "@/lib/game/fish-color";
import type { RoomView, Session } from "@/lib/game/types";
import { makePlayers, makeRoomView, ROOM_ID } from "./room-view-fixture";
import { PlayerList } from "./player-list";

vi.mock("@/lib/client/api", () => ({ removePlayer: vi.fn() }));

const removeMock = vi.mocked(removePlayer);
const applyView = vi.fn();
const refresh = vi.fn();
const hostSession: Session = { role: "host", token: "host-token" };
const viewerPlayer = { role: "player" as const, playerId: "player000099", name: "Zoe" };

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function Subject({ view }: { view: RoomView }) {
  return <PlayerList view={view} roomId={ROOM_ID} session={hostSession} applyView={applyView} refresh={refresh} />;
}

function renderList(view: RoomView) {
  const r = render(<Subject view={view} />);
  return { ...r, rerender: (next: RoomView) => r.rerender(<Subject view={next} />) };
}

const rowNames = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

it("renders players in the order given, not sorted", () => {
  const names = ["Zed", "Amy", "Mia"];
  expect([...names].sort()).not.toEqual(names);
  renderList(makeRoomView({ players: makePlayers(names), viewer: viewerPlayer }));
  expect(rowNames()).toEqual(names);
});

it("colors each name with its own player's fish color, not its row position", () => {
  const colors: FishColor[] = [3, 0, 4];
  const players = makePlayers(["Zed", "Amy", "Mia"]).map((p, i) => ({ ...p, color: colors[i] }));
  renderList(makeRoomView({ players, viewer: viewerPlayer }));

  expect(["Zed", "Amy", "Mia"].map((n) => screen.getByText(n).style.color)).toEqual(colors.map(fishColorVar));
});

it("renders an empty list without error", () => {
  renderList(makeRoomView({ players: [], viewer: viewerPlayer }));
  expect(screen.getByRole("list")).toBeTruthy();
  expect(rowNames()).toEqual([]);
});

it("shows only names: no player id, token, or password text", () => {
  const view = {
    ...makeRoomView({ players: makePlayers(["Ann"]), viewer: viewerPlayer }),
    token: "token-secret-value",
    password: "password-secret-value",
    hostToken: "host-secret-value",
  };
  const { container } = renderList(view);
  expect(container.textContent).toContain("Ann");
  for (const hidden of [
    view.players[0].playerId,
    "token-secret-value",
    "password-secret-value",
    "host-secret-value",
  ]) {
    expect(container.textContent).not.toContain(hidden);
  }
});

const withDrinks = (names: string[], drinks: number[]) =>
  makePlayers(names).map((p, i) => ({ ...p, drinks: drinks[i] }));

describe("PlayerList drinks", () => {
  const players = withDrinks(["Zed", "Amy", "Mia"], [2, 0, 5]);

  it.each(["answering", "revealed", "ended"] as const)(
    "shows each player's own count in %s, including 0, and none in the lobby",
    (phase) => {
      const lobby = renderList(makeRoomView({ players, phase: "lobby", viewer: viewerPlayer }));
      expect(rowNames()).toEqual(["Zed", "Amy", "Mia"]);
      lobby.unmount();

      renderList(makeRoomView({ players, phase, viewer: viewerPlayer }));
      expect(rowNames()).toEqual(["Zed2 drinks", "Amy0 drinks", "Mia5 drinks"]);
    },
  );

  it("reads 1 as a singular drink", () => {
    const one = withDrinks(["Ann"], [1]);
    renderList(makeRoomView({ players: one, phase: "answering", viewer: viewerPlayer }));
    expect(rowNames()).toEqual(["Ann1 drink"]);
  });

  it("keeps the view's order, not the drinks order, and marks the viewer's row", () => {
    const viewer = { role: "player" as const, playerId: players[1].playerId, name: "Amy" };
    renderList(makeRoomView({ players, phase: "answering", viewer }));
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((li) => li.firstChild?.textContent)).toEqual(["Zed", "Amy", "Mia"]);
    expect(rows.map((li) => li.textContent?.includes("you"))).toEqual([false, true, false]);
  });

  it("shows PlayerView.drinks, not the schooled entries in the reveal", () => {
    const [ann] = withDrinks(["Ann"], [7]);
    const reveal = {
      roundIndex: 0,
      entries: [{ playerId: ann.playerId, name: "Ann", answer: "Ohio", group: 0, schooled: true }],
    };
    renderList(makeRoomView({ players: [ann], phase: "revealed", reveal, viewer: viewerPlayer }));
    expect(rowNames()).toEqual(["Ann7 drinks"]);
  });
});

describe("PlayerList remove", () => {
  const names = ["Ann", "Bob", "Cy"];
  const hostView = (phase: RoomView["phase"] = "answering") =>
    makeRoomView({ players: makePlayers(names), phase });
  const remove = (name: string) => screen.queryByRole("button", { name: `Remove ${name}` }) as HTMLButtonElement | null;
  const named = (name: string) => screen.queryByRole("button", { name }) as HTMLButtonElement | null;
  const allButtons = () => screen.queryAllByRole("button") as HTMLButtonElement[];

  function pending() {
    let settle!: (r: ApiResult<RoomView>) => void;
    removeMock.mockReturnValueOnce(new Promise((resolve) => (settle = resolve)));
    return { settle: (r: ApiResult<RoomView>) => act(async () => settle(r)) };
  }

  const failure = (code: "stale_state" | "game_ended" | "player_not_found" | "store_unavailable") => ({
    ok: false as const,
    status: 409,
    error: { code, message: `Message for ${code}` },
  });

  it.each<[string, RoomView, number]>([
    ["host in the lobby", hostView("lobby"), 3],
    ["host answering", hostView("answering"), 3],
    ["host revealed", hostView("revealed"), 3],
    ["host in ended", hostView("ended"), 0],
    ["player answering", { ...hostView("answering"), viewer: viewerPlayer }, 0],
  ])("%s: Remove buttons per row", (_name, view, count) => {
    renderList(view);
    expect(allButtons()).toHaveLength(count);
    if (count > 0) expect(names.every((n) => remove(n) !== null)).toBe(true);
  });

  it("asks first: Remove sends nothing and swaps to a focused Confirm and Cancel on that row only", () => {
    renderList(hostView());
    fireEvent.click(remove("Bob")!);

    expect(removeMock).not.toHaveBeenCalled();
    expect(remove("Bob")).toBeNull();
    expect(document.activeElement).toBe(named("Confirm remove Bob"));
    expect(named("Never mind")).not.toBeNull();
    expect(named("Confirm remove Bob")!.textContent).toBe("Remove them");
    expect(remove("Ann")).not.toBeNull();
    expect(remove("Cy")).not.toBeNull();
  });

  it.each<[string, () => void]>([
    ["Escape", () => fireEvent.keyDown(named("Confirm remove Bob")!, { key: "Escape" })],
    ["Cancel", () => fireEvent.click(named("Never mind")!)],
  ])("%s restores Remove and sends nothing", (_name, close) => {
    renderList(hostView());
    fireEvent.click(remove("Bob")!);
    close();

    expect(remove("Bob")).not.toBeNull();
    expect(document.activeElement).toBe(remove("Bob"));
    expect(removeMock).not.toHaveBeenCalled();
  });

  it("Escape in one row's confirmation leaves another row's confirmation open", () => {
    renderList(hostView());
    fireEvent.click(remove("Ann")!);
    fireEvent.click(remove("Cy")!);
    fireEvent.keyDown(named("Confirm remove Cy")!, { key: "Escape" });

    expect(remove("Cy")).not.toBeNull();
    expect(document.activeElement).toBe(remove("Cy"));
    expect(named("Confirm remove Ann")).not.toBeNull();
  });

  it("Confirm sends that row's player id once and disables every button until it settles", async () => {
    const players = makePlayers(names);
    const call = pending();
    renderList(hostView());
    fireEvent.click(remove("Bob")!);
    fireEvent.click(named("Confirm remove Bob")!);

    expect(removeMock).toHaveBeenCalledTimes(1);
    expect(removeMock).toHaveBeenCalledWith(ROOM_ID, hostSession, { playerId: players[1].playerId });
    expect(allButtons().every((b) => b.disabled)).toBe(true);
    for (const b of allButtons()) fireEvent.click(b);
    expect(removeMock).toHaveBeenCalledTimes(1);

    const next = makeRoomView({ players: [players[0], players[2]], phase: "answering" });
    await call.settle({ ok: true, data: next });
    expect(applyView.mock.calls).toEqual([[next]]);
    expect(allButtons().every((b) => !b.disabled)).toBe(true);
  });

  it.each<[string, ReturnType<typeof failure>, boolean]>([
    ["stale_state", failure("stale_state"), false],
    ["game_ended", failure("game_ended"), false],
    ["player_not_found", failure("player_not_found"), false],
    ["store_unavailable", failure("store_unavailable"), true],
  ])("%s: refreshes without an error unless it is store_unavailable", async (_name, result, shown) => {
    const call = pending();
    renderList(hostView());
    fireEvent.click(remove("Ann")!);
    fireEvent.click(named("Confirm remove Ann")!);
    await call.settle(result);

    expect(refresh).toHaveBeenCalledTimes(shown ? 0 : 1);
    expect(screen.queryByRole("alert")?.textContent ?? null).toBe(shown ? result.error.message : null);
    expect(applyView).not.toHaveBeenCalled();
    expect(remove("Ann")!.disabled).toBe(false);
  });

  it.each<[string, ApiResult<RoomView>, number]>([
    ["a failure", failure("store_unavailable"), 0],
    ["an ok", { ok: true, data: makeRoomView() }, 1],
  ])("%s settling after unmount: nothing shown, refresh only for an ok, never applyView", async (_name, result, refreshes) => {
    const call = pending();
    const { unmount } = renderList(hostView());
    fireEvent.click(remove("Ann")!);
    fireEvent.click(named("Confirm remove Ann")!);
    unmount();
    await call.settle(result);

    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(refreshes);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("drops an open confirmation when the player leaves the list, and the next row does not inherit it", () => {
    const players = makePlayers(names);
    const { rerender } = renderList(makeRoomView({ players, phase: "answering" }));
    fireEvent.click(remove("Ann")!);
    expect(named("Confirm remove Ann")).not.toBeNull();

    rerender(makeRoomView({ players: players.slice(1), phase: "answering" }));

    expect(named("Never mind")).toBeNull();
    expect(remove("Bob")).not.toBeNull();
    expect(named("Confirm remove Bob")).toBeNull();
  });
});
