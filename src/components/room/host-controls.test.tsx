import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { advanceRoom, endGame, skipPrompt, type ApiResult } from "@/lib/client/api";
import { MIN_PLAYERS_TO_START } from "@/lib/game/limits";
import type { GamePhase, RoomView, Session } from "@/lib/game/types";
import { HostControls } from "./host-controls";
import { makePlayers, makeRoomView, ROOM_ID } from "./room-view-fixture";

vi.mock("@/lib/client/api", () => ({ advanceRoom: vi.fn(), skipPrompt: vi.fn(), endGame: vi.fn() }));

const advanceMock = vi.mocked(advanceRoom);
const skipMock = vi.mocked(skipPrompt);
const endMock = vi.mocked(endGame);

const hostSession: Session = { role: "host", token: "host-token" };

function makeView(
  phase: GamePhase,
  index: number | null,
  {
    promptCount = 5,
    playerCount = 3,
    viewer = { role: "host" },
  }: { promptCount?: number; playerCount?: number; viewer?: RoomView["viewer"] } = {},
): RoomView {
  return makeRoomView({
    viewer,
    players: makePlayers(Array.from({ length: playerCount }, (_, i) => `Player ${i + 1}`)),
    promptCount,
    phase,
    round:
      index === null
        ? null
        : {
            index,
            prompt: "Name a food",
            deadline: 1_700_000_000_000,
            playerIds: [],
            answeredPlayerIds: [],
            myAnswer: null,
          },
  });
}

const applyView = vi.fn();
const refresh = vi.fn();

function renderControls(view: RoomView) {
  const props = { roomId: ROOM_ID, session: hostSession, applyView, refresh };
  const r = render(<HostControls {...props} view={view} />);
  return { ...r, rerender: (next: RoomView) => r.rerender(<HostControls {...props} view={next} />) };
}

function pending(mock: { mockReturnValueOnce(v: Promise<ApiResult<RoomView>>): unknown } = advanceMock) {
  let settle!: (r: ApiResult<RoomView>) => void;
  mock.mockReturnValueOnce(new Promise((resolve) => (settle = resolve)));
  return { settle: (r: ApiResult<RoomView>) => act(async () => settle(r)) };
}

function failure(code: "stale_state" | "not_enough_players" | "store_unavailable") {
  return {
    ok: false as const,
    status: code === "store_unavailable" ? 503 : 409,
    error: { code, message: `Message for ${code}` },
  };
}

const button = () =>
  screen.queryByRole("button", { name: /^(Start game|Next prompt|End game)$/ }) as HTMLButtonElement | null;
const named = (name: string) => screen.queryByRole("button", { name }) as HTMLButtonElement | null;
const buttonNames = () => screen.queryAllByRole("button").map((b) => b.textContent);
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;

function startAdvance(view: RoomView, beforeClick?: () => void) {
  const call = pending();
  const { rerender } = renderControls(view);
  beforeClick?.();
  fireEvent.click(button()!);
  return { call, rerender };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("HostControls label", () => {
  it.each<[string, RoomView, string | null, boolean]>([
    ["lobby", makeView("lobby", null), "Start game", false],
    ["revealed, not the last prompt", makeView("revealed", 3), "Next prompt", false],
    ["revealed, the last prompt", makeView("revealed", 4), "End game", false],
    ["answering", makeView("answering", 2), null, false],
    ["ended", makeView("ended", 4), null, true],
    [
      "player viewer in revealed",
      makeView("revealed", 2, { viewer: { role: "player", playerId: "player000000", name: "Player 1" } }),
      null,
      true,
    ],
  ])("%s", (_name, view, label, rendersNothing) => {
    const { container } = renderControls(view);
    const advance = view.phase === "answering" ? named("Start game") ?? named("Next prompt") : button();
    if (label === null) expect(advance).toBeNull();
    else expect(advance!.textContent).toBe(label);
    expect(container.innerHTML === "").toBe(rendersNothing);
  });

  const player = { role: "player", playerId: "player000000", name: "Player 1" } as const;
  it.each<[string, RoomView, string[]]>([
    ["lobby", makeView("lobby", null), ["Start game"]],
    ["answering", makeView("answering", 2), ["Skip prompt", "End game"]],
    ["answering, the last prompt", makeView("answering", 4), ["Skip prompt", "End game"]],
    ["revealed, not the last prompt", makeView("revealed", 3), ["Next prompt", "End game early"]],
    ["revealed, the last prompt", makeView("revealed", 4), ["End game"]],
    ["ended", makeView("ended", 4), []],
    ["player in answering", makeView("answering", 2, { viewer: player }), []],
    ["player in revealed", makeView("revealed", 2, { viewer: player }), []],
  ])("buttons in %s", (_name, view, names) => {
    renderControls(view);
    expect(buttonNames()).toEqual(names);
  });

  it.each<[number, boolean]>([
    [MIN_PLAYERS_TO_START - 1, true],
    [MIN_PLAYERS_TO_START, false],
  ])("lobby with %i players: disabled with a reason is %s", (count, blocked) => {
    renderControls(makeView("lobby", null, { playerCount: count }));
    expect(button()!.disabled).toBe(blocked);
    const line = `Waiting for at least ${MIN_PLAYERS_TO_START} players to join. A school of one is just a fish.`;
    expect(screen.queryByText(line) !== null).toBe(blocked);
  });
});

describe("HostControls request", () => {
  it.each<[string, RoomView, RoomView, string]>([
    ["lobby", makeView("lobby", null), makeView("revealed", 0), "Next prompt"],
    ["revealed at round 3", makeView("revealed", 3), makeView("revealed", 4), "End game"],
  ])("%s: sends the rendered state once and stays disabled until a new state", async (_name, view, next, nextLabel) => {
    const { call, rerender } = startAdvance(view, () => expect(button()!.disabled).toBe(false));

    expect(advanceMock).toHaveBeenCalledTimes(1);
    expect(advanceMock).toHaveBeenCalledWith(ROOM_ID, hostSession, {
      from: { phase: view.phase, roundIndex: view.round?.index ?? null },
    });
    expect(button()!.disabled).toBe(true);

    await call.settle({ ok: true, data: next });
    expect(applyView.mock.calls).toEqual([[next]]);
    expect(button()!.disabled).toBe(true);

    rerender({ ...view });
    expect(button()!.disabled).toBe(true);

    rerender(next);
    expect(button()!.disabled).toBe(false);
    expect(button()!.textContent).toBe(nextLabel);
  });
});

describe("HostControls errors", () => {
  it.each<[string, ReturnType<typeof failure>, { refresh: boolean; error: boolean }]>([
    ["stale_state", failure("stale_state"), { refresh: true, error: false }],
    ["not_enough_players", failure("not_enough_players"), { refresh: false, error: true }],
    ["store_unavailable", failure("store_unavailable"), { refresh: false, error: true }],
  ])("%s", async (_name, result, expected) => {
    const { call } = startAdvance(makeView("lobby", null, { playerCount: MIN_PLAYERS_TO_START }));
    expect(button()!.disabled).toBe(true);

    await call.settle(result);

    expect(refresh).toHaveBeenCalledTimes(expected.refresh ? 1 : 0);
    expect(alertText()).toBe(expected.error ? result.error.message : null);
    expect(applyView).not.toHaveBeenCalled();
    if (expected.error) expect(button()!.disabled).toBe(false);
  });
});

describe("HostControls late results", () => {
  it("drops a failure that settles after the state changed", async () => {
    const { call, rerender } = startAdvance(makeView("revealed", 2, { promptCount: 4 }), () =>
      expect(button()!.textContent).toBe("Next prompt"),
    );

    rerender(makeView("revealed", 3, { promptCount: 4 }));
    await call.settle(failure("store_unavailable"));

    expect({ disabled: button()!.disabled, label: button()!.textContent, error: alertText() }).toEqual({
      disabled: false,
      label: "End game",
      error: null,
    });
    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes instead of applying an ok that settles after the state changed", async () => {
    const { call, rerender } = startAdvance(makeView("revealed", 2));

    rerender(makeView("revealed", 3));
    await call.settle({ ok: true, data: makeView("answering", 3) });

    expect(button()!.disabled).toBe(false);
    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe("HostControls skip and end", () => {
  const answering = () => makeView("answering", 2);
  const click = (name: string) => fireEvent.click(named(name)!);

  it("skips once with the round index and no confirmation, and applies the view", async () => {
    const call = pending(skipMock);
    renderControls(answering());
    click("Skip prompt");

    expect(skipMock).toHaveBeenCalledTimes(1);
    expect(skipMock).toHaveBeenCalledWith(ROOM_ID, hostSession, { roundIndex: 2 });
    expect(named("Yes, end it")).toBeNull();
    const next = makeView("revealed", 2);
    await call.settle({ ok: true, data: next });
    expect(applyView.mock.calls).toEqual([[next]]);
  });

  it("asks before ending: nothing is sent until Confirm, which has focus", () => {
    renderControls(answering());
    click("End game");

    expect(endMock).not.toHaveBeenCalled();
    expect(named("End game")).toBeNull();
    expect(named("Never mind")).not.toBeNull();
    expect(document.activeElement).toBe(named("Yes, end it"));
  });

  it("sends endGame once from answering on Confirm", () => {
    pending(endMock);
    renderControls(answering());
    click("End game");
    click("Yes, end it");

    expect(endMock).toHaveBeenCalledTimes(1);
    expect(endMock).toHaveBeenCalledWith(ROOM_ID, hostSession, {
      from: { phase: "answering", roundIndex: 2 },
    });
  });

  it("sends endGame from a non-last reveal on Confirm", () => {
    pending(endMock);
    renderControls(makeView("revealed", 3));
    click("End game early");
    click("Yes, end it");

    expect(endMock).toHaveBeenCalledWith(ROOM_ID, hostSession, {
      from: { phase: "revealed", roundIndex: 3 },
    });
  });

  it.each<[string, () => void]>([
    ["Escape", () => fireEvent.keyDown(named("Yes, end it")!, { key: "Escape" })],
    ["Cancel", () => fireEvent.click(named("Never mind")!)],
  ])("%s closes the confirmation and sends nothing", (_name, close) => {
    renderControls(answering());
    click("End game");
    expect(named("Yes, end it")).not.toBeNull();

    close();

    expect(named("Yes, end it")).toBeNull();
    expect(named("End game")).not.toBeNull();
    expect(document.activeElement).toBe(named("End game"));
    expect(endMock).not.toHaveBeenCalled();
  });

  it("closes the confirmation when the round index changes", () => {
    const { rerender } = renderControls(answering());
    click("End game");
    expect(named("Yes, end it")).not.toBeNull();

    rerender(makeView("answering", 3));

    expect(named("Yes, end it")).toBeNull();
    expect(named("End game")).not.toBeNull();
    expect(document.activeElement).not.toBe(named("End game"));
  });

  it("closes the confirmation when the phase changes", () => {
    const { rerender } = renderControls(makeView("answering", 2));
    click("End game");

    rerender(makeView("revealed", 2));

    expect(named("Yes, end it")).toBeNull();
  });

  it.each<[string, () => RoomView, string]>([
    ["Skip", () => makeView("answering", 2), "Skip prompt"],
    ["End", () => makeView("answering", 2), "End game"],
    ["advance", () => makeView("revealed", 2), "Next prompt"],
  ])("%s pending disables every control and a second click sends nothing", async (which, view, name) => {
    const mock = which === "Skip" ? skipMock : which === "End" ? endMock : advanceMock;
    const call = pending(mock);
    renderControls(view());
    const all = () => screen.queryAllByRole("button") as HTMLButtonElement[];
    expect(all().length).toBeGreaterThan(1);
    expect(all().every((b) => !b.disabled)).toBe(true);

    click(name);
    if (which === "End") click("Yes, end it");

    expect(all().every((b) => b.disabled)).toBe(true);
    for (const b of all()) fireEvent.click(b);
    expect(skipMock.mock.calls.length + endMock.mock.calls.length + advanceMock.mock.calls.length).toBe(1);

    await call.settle(failure("store_unavailable"));
    expect(all().every((b) => !b.disabled)).toBe(true);
    expect(alertText()).toBe("Message for store_unavailable");
  });

  it.each<[string, ReturnType<typeof failure>, boolean]>([
    ["stale_state", failure("stale_state"), false],
    ["store_unavailable", failure("store_unavailable"), true],
  ])("a %s on Skip refreshes only for stale_state and shows an error only otherwise", async (_n, result, shown) => {
    const call = pending(skipMock);
    renderControls(answering());
    click("Skip prompt");
    await call.settle(result);

    expect(refresh).toHaveBeenCalledTimes(shown ? 0 : 1);
    expect(alertText()).toBe(shown ? result.error.message : null);
  });

  it("a stale_state on End confirm refreshes without an error", async () => {
    const call = pending(endMock);
    renderControls(answering());
    click("End game");
    click("Yes, end it");
    await call.settle(failure("stale_state"));

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(alertText()).toBeNull();
    expect(named("End game")!.disabled).toBe(false);
  });

  it("drops a failure and refreshes an ok that settle after the round changed", async () => {
    const dropped = pending(skipMock);
    const { rerender, unmount } = renderControls(answering());
    click("Skip prompt");
    rerender(makeView("answering", 3));
    await dropped.settle(failure("store_unavailable"));
    expect(alertText()).toBeNull();
    expect(refresh).not.toHaveBeenCalled();
    unmount();

    const late = pending(endMock);
    const second = renderControls(answering());
    click("End game");
    click("Yes, end it");
    second.unmount();
    await late.settle({ ok: true, data: makeView("ended", 2) });
    expect(applyView).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
