import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { advanceRoom, type ApiResult } from "@/lib/client/api";
import { MIN_PLAYERS_TO_START } from "@/lib/game/limits";
import type { GamePhase, RoomView, Session } from "@/lib/game/types";
import { HostControls } from "./host-controls";

vi.mock("@/lib/client/api", () => ({ advanceRoom: vi.fn() }));

const advanceMock = vi.mocked(advanceRoom);

const ROOM_ID = "k3m7pq2xya";
const hostSession: Session = { role: "host", token: "host-token" };

function players(count: number): RoomView["players"] {
  return Array.from({ length: count }, (_, i) => ({
    playerId: `player${String(i).padStart(6, "0")}`,
    name: `Player ${i + 1}`,
    drinks: 0,
  }));
}

function makeView(
  phase: GamePhase,
  index: number | null,
  {
    promptCount = 5,
    playerCount = 3,
    viewer = { role: "host" },
  }: { promptCount?: number; playerCount?: number; viewer?: RoomView["viewer"] } = {},
): RoomView {
  return {
    roomId: ROOM_ID,
    serverNow: 1_700_000_000_000,
    viewer,
    players: players(playerCount),
    promptCount,
    timerSeconds: 60,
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
    reveal: null,
  };
}

const applyView = vi.fn();
const refresh = vi.fn();

function renderControls(view: RoomView) {
  const props = { roomId: ROOM_ID, session: hostSession, applyView, refresh };
  const r = render(<HostControls {...props} view={view} />);
  return { ...r, rerender: (next: RoomView) => r.rerender(<HostControls {...props} view={next} />) };
}

function pending() {
  let settle!: (r: ApiResult<RoomView>) => void;
  advanceMock.mockReturnValueOnce(new Promise((resolve) => (settle = resolve)));
  return { settle: (r: ApiResult<RoomView>) => act(async () => settle(r)) };
}

function failure(code: "stale_state" | "not_enough_players" | "store_unavailable") {
  return {
    ok: false as const,
    status: code === "store_unavailable" ? 503 : 409,
    error: { code, message: `Message for ${code}` },
  };
}

const button = () => screen.queryByRole("button") as HTMLButtonElement | null;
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
  it.each<[string, RoomView, string | null]>([
    ["lobby", makeView("lobby", null), "Start game"],
    ["revealed, not the last prompt", makeView("revealed", 3), "Next prompt"],
    ["revealed, the last prompt", makeView("revealed", 4), "End game"],
    ["answering", makeView("answering", 2), null],
    ["ended", makeView("ended", 4), null],
    [
      "player viewer in revealed",
      makeView("revealed", 2, { viewer: { role: "player", playerId: "player000000", name: "Player 1" } }),
      null,
    ],
  ])("%s", (_name, view, label) => {
    const { container } = renderControls(view);
    if (label === null) expect(container.innerHTML).toBe("");
    else expect(button()!.textContent).toBe(label);
  });

  it.each<[number, boolean]>([
    [MIN_PLAYERS_TO_START - 1, true],
    [MIN_PLAYERS_TO_START, false],
  ])("lobby with %i players: disabled with a reason is %s", (count, blocked) => {
    renderControls(makeView("lobby", null, { playerCount: count }));
    expect(button()!.disabled).toBe(blocked);
    expect(screen.queryByText(/at least \d+ players/) !== null).toBe(blocked);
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
