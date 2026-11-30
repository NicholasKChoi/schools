import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchRoomState, type ApiResult, type ClientErrorCode } from "@/lib/client/api";
import { clearSession } from "@/lib/client/session";
import { POLL_INTERVAL_MS, ROUND_GRACE_MS } from "@/lib/game/limits";
import type { RoomView, Session } from "@/lib/game/types";
import { useRoomState } from "./use-room-state";

vi.mock("@/lib/client/api", () => ({ fetchRoomState: vi.fn() }));
vi.mock("@/lib/client/session", () => ({
  clearSession: vi.fn(),
  loadSession: vi.fn(),
  saveSession: vi.fn(),
}));

const T0 = 1_000_000;
const ROOM = "k3m7pq2xya";
const OTHER_ROOM = "n4p8qr3zyb";
const HOST: Session = { role: "host", token: "host-token" };
const PLAYER: Session = { role: "player", playerId: "abcdefghjkmn", token: "player-token" };
const TERMINAL_FAILURES: [ClientErrorCode, number][] = [
  ["unauthorized", 401],
  ["room_not_found", 404],
  ["player_removed", 403],
];
const DEADLINE_LAG_MS = ROUND_GRACE_MS + 250;

type Call = {
  roomId: string;
  session: Session;
  resolve: (r: ApiResult<RoomView>) => void;
};

let calls: Call[];
let visibility: DocumentVisibilityState;

function makeView(overrides: Partial<RoomView> = {}): RoomView {
  return {
    roomId: ROOM,
    serverNow: Date.now(),
    viewer: { role: "host" },
    players: [],
    promptCount: 3,
    timerSeconds: 60,
    phase: "lobby",
    round: null,
    reveal: null,
    ...overrides,
  };
}

/** An `answering` view built now by a server `offsetMs` ahead, whose deadline call is due at client time `dueAt`. */
function answeringView(dueAt: number, offsetMs: number, index = 0): RoomView {
  return makeView({
    serverNow: Date.now() + offsetMs,
    phase: "answering",
    round: {
      index,
      prompt: "Name a fruit",
      deadline: dueAt + offsetMs - DEADLINE_LAG_MS,
      playerIds: [],
      answeredPlayerIds: [],
      myAnswer: null,
    },
  });
}

const ok = (data: RoomView): ApiResult<RoomView> => ({ ok: true, data });
const fail = (code: ClientErrorCode, status = 0): ApiResult<RoomView> => ({
  ok: false,
  status,
  error: { code, message: code },
});

type Props = { roomId: string; session: Session };

function setup(session: Session = HOST, roomId = ROOM) {
  return renderHook((p: Props) => useRoomState(p.roomId, p.session), {
    initialProps: { roomId, session },
  });
}

async function settle(index: number, result: ApiResult<RoomView>) {
  expect(calls.length).toBeGreaterThan(index);
  await act(async () => calls[index].resolve(result));
}

async function advanceTo(clientTime: number) {
  await act(async () => vi.advanceTimersByTime(clientTime - Date.now()));
}

async function setVisibility(v: DocumentVisibilityState) {
  visibility = v;
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  calls = [];
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => visibility,
  });
  vi.mocked(clearSession).mockClear();
  vi.mocked(fetchRoomState).mockReset();
  vi.mocked(fetchRoomState).mockImplementation(
    (roomId, session) => new Promise((resolve) => calls.push({ roomId, session, resolve })),
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("keeps applyView and refresh identity across re-renders", async () => {
  const { result, rerender } = setup();
  const first = result.current;
  await settle(0, ok(makeView()));
  rerender({ roomId: ROOM, session: HOST });
  expect(result.current.view).not.toBe(first.view);
  expect(result.current.applyView).toBe(first.applyView);
  expect(result.current.refresh).toBe(first.refresh);
});

describe("cadence", () => {
  it.each([
    ["host", HOST],
    ["player", PLAYER],
  ])("polls at mount and every interval for a %s session", async (_name, session) => {
    setup(session);
    expect(calls.map((c) => [c.roomId, c.session])).toEqual([[ROOM, session]]);
    await settle(0, ok(makeView()));
    await advanceTo(T0 + POLL_INTERVAL_MS - 1);
    expect(calls).toHaveLength(1);
    await advanceTo(T0 + POLL_INTERVAL_MS);
    expect(calls).toHaveLength(2);
  });

  it("makes the mount call while hidden and no interval calls", async () => {
    visibility = "hidden";
    setup();
    expect(calls).toHaveLength(1);
    await settle(0, ok(makeView()));
    await advanceTo(T0 + 5 * POLL_INTERVAL_MS);
    expect(calls).toHaveLength(1);
  });

  it("pauses while hidden and restarts the interval from the visibility call", async () => {
    setup();
    await settle(0, ok(makeView()));
    await advanceTo(T0 + 500);
    await setVisibility("hidden");
    await advanceTo(T0 + 4700);
    expect(calls).toHaveLength(1);
    await setVisibility("visible");
    expect(calls).toHaveLength(2);
    await settle(1, ok(makeView()));
    await advanceTo(T0 + 4700 + POLL_INTERVAL_MS - 1);
    expect(calls).toHaveLength(2);
    await advanceTo(T0 + 4700 + POLL_INTERVAL_MS);
    expect(calls).toHaveLength(3);
  });

  it("turns the visibility call into one follow-up while a call is in flight", async () => {
    setup();
    await setVisibility("hidden");
    await setVisibility("visible");
    expect(calls).toHaveLength(1);
    await settle(0, ok(makeView()));
    expect(calls).toHaveLength(2);
  });
});

it("skips ticks while a call is in flight", async () => {
  setup();
  await advanceTo(T0 + 3 * POLL_INTERVAL_MS + 500);
  expect(calls).toHaveLength(1);
});

describe("refresh", () => {
  it("calls at once and keeps the interval schedule", async () => {
    const { result } = setup();
    await settle(0, ok(makeView()));
    await advanceTo(T0 + 700);
    act(() => result.current.refresh());
    expect(calls).toHaveLength(2);
    await settle(1, ok(makeView()));
    await advanceTo(T0 + POLL_INTERVAL_MS - 1);
    expect(calls).toHaveLength(2);
    await advanceTo(T0 + POLL_INTERVAL_MS);
    expect(calls).toHaveLength(3);
  });

  it("calls at once while hidden", async () => {
    const { result } = setup();
    await settle(0, ok(makeView()));
    await setVisibility("hidden");
    act(() => result.current.refresh());
    expect(calls).toHaveLength(2);
  });

  it.each([
    ["success", ok(makeView())],
    ["failure", fail("network_error")],
  ])("runs one follow-up after a flight that settles with a %s", async (_name, outcome) => {
    const { result } = setup();
    act(() => result.current.refresh());
    expect(calls).toHaveLength(1);
    await settle(0, outcome);
    expect(calls).toHaveLength(2);
  });

  it("collapses several refreshes during a flight into one follow-up", async () => {
    const { result } = setup();
    act(() => {
      result.current.refresh();
      result.current.refresh();
      result.current.refresh();
    });
    await settle(0, ok(makeView()));
    expect(calls).toHaveLength(2);
    await settle(1, ok(makeView()));
    expect(calls).toHaveLength(2);
  });
});

describe("ordering: a poll pending, then applyView, then the poll settling", () => {
  async function applyDuringPoll() {
    const hook = setup();
    await advanceTo(T0 + 100);
    const applied = answeringView(T0 + 1000, 5000);
    act(() => hook.result.current.applyView(applied));
    return { ...hook, applied };
  }

  it("drops a poll success, keeping the applied view, offset, and deadline call", async () => {
    const { result, applied } = await applyDuringPoll();
    await settle(0, ok(answeringView(T0 + 500, 3000)));
    expect(result.current.view).toBe(applied);
    expect(result.current.clockOffsetMs).toBe(5000);
    await advanceTo(T0 + 999);
    expect(calls).toHaveLength(1);
    await advanceTo(T0 + 1000);
    expect(calls).toHaveLength(2);
  });

  it("drops a transient failure and keeps the cadence", async () => {
    const { result } = await applyDuringPoll();
    await settle(0, fail("network_error"));
    expect(result.current.error).toBeNull();
    await advanceTo(T0 + 1000);
    await settle(1, ok(makeView()));
    await advanceTo(T0 + POLL_INTERVAL_MS);
    expect(calls).toHaveLength(3);
  });

  it.each<[ClientErrorCode, number]>([
    ["unauthorized", 401],
    ["room_not_found", 404],
  ])("drops %s without stopping", async (code, status) => {
    const { result, applied } = await applyDuringPoll();
    await settle(0, fail(code, status));
    expect(result.current.error).toBeNull();
    expect(result.current.view).toBe(applied);
    await advanceTo(T0 + 1000);
    await settle(1, ok(makeView()));
    await advanceTo(T0 + POLL_INTERVAL_MS);
    expect(calls).toHaveLength(3);
    await settle(2, ok(makeView()));
    act(() => result.current.refresh());
    expect(calls).toHaveLength(4);
    const later = makeView({ phase: "ended" });
    act(() => result.current.applyView(later));
    expect(result.current.view).toBe(later);
  });

  it("applyView shows its view and clears a transient error", async () => {
    const { result } = setup();
    await settle(0, fail("network_error"));
    expect(result.current.error).toBe("network_error");
    const applied = makeView();
    act(() => result.current.applyView(applied));
    expect(result.current.view).toBe(applied);
    expect(result.current.error).toBeNull();
  });

  it.each([
    ["after room_not_found", "room_not_found", ROOM],
    ["with a different roomId", null, OTHER_ROOM],
  ] as const)("applyView %s leaves view unchanged", async (_name, code, roomId) => {
    const { result } = setup();
    const shown = makeView();
    await settle(0, ok(shown));
    if (code !== null) {
      act(() => result.current.refresh());
      await settle(1, fail(code, 404));
    }
    act(() => result.current.applyView(makeView({ roomId, phase: "ended" })));
    expect(result.current.view).toBe(shown);
  });
});

it("applyView leaves the flight, the follow-up, and the interval alone", async () => {
  const { result } = setup();
  act(() => result.current.refresh());
  await advanceTo(T0 + 300);
  act(() => result.current.applyView(makeView()));
  expect(calls).toHaveLength(1);
  await settle(0, ok(makeView()));
  expect(calls).toHaveLength(2);
  const followed = makeView({ phase: "ended" });
  await settle(1, ok(followed));
  expect(result.current.view).toBe(followed);
  await advanceTo(T0 + POLL_INTERVAL_MS - 1);
  expect(calls).toHaveLength(2);
  await advanceTo(T0 + POLL_INTERVAL_MS);
  expect(calls).toHaveLength(3);
});

describe("deadline call", () => {
  it("fires once at the deadline converted with the clock offset", async () => {
    const { result } = setup();
    const view = answeringView(T0 + 1500, 7000);
    await settle(0, ok(view));
    expect(result.current.clockOffsetMs).toBe(7000);
    await advanceTo(T0 + 1499);
    expect(calls).toHaveLength(1);
    await advanceTo(T0 + 1500);
    expect(calls).toHaveLength(2);
    await settle(1, ok({ ...view, serverNow: Date.now() + 7000 }));
    expect(calls).toHaveLength(2);
  });

  it("is cancelled by a view that leaves answering", async () => {
    const { result } = setup();
    await settle(0, ok(answeringView(T0 + 1500, 7000)));
    await advanceTo(T0 + 500);
    act(() => result.current.applyView(makeView({ phase: "revealed" })));
    await advanceTo(T0 + POLL_INTERVAL_MS - 1);
    expect(calls).toHaveLength(1);
  });

  it.each([
    ["a later deadline in the same round", 0],
    ["the next round", 1],
  ])("is scheduled again for %s after firing", async (_name, index) => {
    setup();
    await settle(0, ok(answeringView(T0 + 1000, 7000)));
    await advanceTo(T0 + 1000);
    expect(calls).toHaveLength(2);
    await settle(1, ok(answeringView(T0 + 1800, 7000, index)));
    await advanceTo(T0 + 1799);
    expect(calls).toHaveLength(2);
    await advanceTo(T0 + 1800);
    expect(calls).toHaveLength(3);
  });

  it("fires at once when already overdue", async () => {
    const { result } = setup();
    await settle(0, ok(makeView()));
    act(() => result.current.applyView(answeringView(T0 - 10, 7000)));
    expect(calls).toHaveLength(2);
  });

  it("is dropped when due while hidden and does not fire after becoming visible", async () => {
    setup();
    const view = answeringView(T0 + 1500, 7000);
    await settle(0, ok(view));
    await advanceTo(T0 + 500);
    await setVisibility("hidden");
    await advanceTo(T0 + 1600);
    expect(calls).toHaveLength(1);
    await setVisibility("visible");
    expect(calls).toHaveLength(2);
    await settle(1, ok({ ...view, serverNow: Date.now() + 7000 }));
    await advanceTo(T0 + 1600 + POLL_INTERVAL_MS - 1);
    expect(calls).toHaveLength(2);
  });
});

describe("failures", () => {
  it.each(TERMINAL_FAILURES)("%s stops every source of calls and keeps the view", async (code, status) => {
    const { result } = setup();
    const shown = answeringView(T0 + 1500, 7000);
    await settle(0, ok(shown));
    act(() => result.current.refresh());
    await settle(1, fail(code, status));
    expect(result.current.error).toBe(code);
    expect(result.current.view).toBe(shown);
    await advanceTo(T0 + 1600);
    expect(calls).toHaveLength(2);
    await advanceTo(T0 + 5 * POLL_INTERVAL_MS);
    expect(calls).toHaveLength(2);
    act(() => result.current.refresh());
    expect(calls).toHaveLength(2);
    await setVisibility("hidden");
    await setVisibility("visible");
    expect(calls).toHaveLength(2);
    expect(clearSession).not.toHaveBeenCalled();
  });

  it.each(TERMINAL_FAILURES)("%s discards a follow-up marked during its flight", async (code, status) => {
    const { result } = setup();
    act(() => result.current.refresh());
    await settle(0, fail(code, status));
    expect(calls).toHaveLength(1);
  });

  it.each<[ClientErrorCode, number]>([
    ["store_unavailable", 503],
    ["internal", 500],
    ["network_error", 0],
  ])("%s keeps the view and the cadence until the next success", async (code, status) => {
    const { result } = setup();
    const shown = makeView();
    await settle(0, ok(shown));
    await advanceTo(T0 + POLL_INTERVAL_MS);
    await settle(1, fail(code, status));
    expect(result.current.error).toBe(code);
    expect(result.current.view).toBe(shown);
    await advanceTo(T0 + 2 * POLL_INTERVAL_MS);
    expect(calls).toHaveLength(3);
    const next = makeView({ phase: "ended" });
    await settle(2, ok(next));
    expect(result.current.error).toBeNull();
    expect(result.current.view).toBe(next);
  });
});

describe("lifecycle", () => {
  it("fires no timer after unmount", async () => {
    const { unmount } = setup();
    await settle(0, ok(answeringView(T0 + 1500, 7000)));
    unmount();
    await advanceTo(T0 + 5 * POLL_INTERVAL_MS);
    expect(calls).toHaveLength(1);
  });

  it("ignores a response that settles after unmount", async () => {
    const { unmount } = setup();
    unmount();
    await settle(0, ok(answeringView(T0 - 10, 7000)));
    expect(calls).toHaveLength(1);
  });

  it("does not reset for an equal-valued session object", async () => {
    const { rerender } = setup(PLAYER);
    await settle(0, ok(makeView()));
    rerender({ roomId: ROOM, session: { ...PLAYER } });
    expect(calls).toHaveLength(1);
  });

  it.each<[string, Props]>([
    ["roomId", { roomId: OTHER_ROOM, session: HOST }],
    ["token", { roomId: ROOM, session: { role: "host", token: "new-token" } }],
    ["role", { roomId: ROOM, session: { ...PLAYER, token: HOST.token } }],
  ])("a %s change resets and polls the new target at once", async (_name, next) => {
    const { result, rerender } = setup(HOST);
    await settle(0, ok(answeringView(T0 + 60_000, 7000)));
    await advanceTo(T0 + POLL_INTERVAL_MS);
    await settle(1, fail("network_error"));
    await advanceTo(T0 + 2 * POLL_INTERVAL_MS);
    expect(result.current).toMatchObject({ error: "network_error", clockOffsetMs: 7000 });
    expect(result.current.view).not.toBeNull();
    rerender(next);
    expect(calls).toHaveLength(4);
    expect([calls[3].roomId, calls[3].session]).toEqual([next.roomId, next.session]);
    expect(result.current).toMatchObject({ view: null, error: null, clockOffsetMs: 0 });
    await settle(2, ok(makeView()));
    expect(result.current.view).toBeNull();
    const fresh = makeView({ roomId: next.roomId });
    await settle(3, ok(fresh));
    expect(result.current.view).toBe(fresh);
  });

  it.each<[string, Props]>([
    ["roomId", { roomId: OTHER_ROOM, session: HOST }],
    ["credential", { roomId: ROOM, session: PLAYER }],
  ])("returning to the first target after a %s change resets as a fresh mount", async (_name, away) => {
    const { result, rerender } = setup(HOST);
    await settle(0, ok(answeringView(T0 + 60_000, 7000)));
    await advanceTo(T0 + POLL_INTERVAL_MS);
    await settle(1, fail("network_error"));
    expect(result.current).toMatchObject({ error: "network_error", clockOffsetMs: 7000 });
    expect(result.current.view?.phase).toBe("answering");
    rerender(away);
    rerender({ roomId: ROOM, session: HOST });
    expect(calls).toHaveLength(4);
    expect(result.current).toMatchObject({ view: null, error: null, clockOffsetMs: 0 });
  });

  it("a credential change clears a stop and resumes polling at once", async () => {
    const { result, rerender } = setup(HOST);
    await settle(0, fail("unauthorized", 401));
    expect(result.current.error).toBe("unauthorized");
    rerender({ roomId: ROOM, session: PLAYER });
    expect(calls).toHaveLength(2);
    expect(result.current.error).toBeNull();
    await settle(1, ok(makeView()));
    act(() => result.current.refresh());
    expect(calls).toHaveLength(3);
    await settle(2, ok(makeView()));
    await advanceTo(T0 + POLL_INTERVAL_MS);
    expect(calls).toHaveLength(4);
  });

  it.each<[string, Props]>([
    ["roomId", { roomId: OTHER_ROOM, session: HOST }],
    ["credential", { roomId: ROOM, session: PLAYER }],
  ])("a %s change abandons the old flight and its follow-up", async (_name, next) => {
    const { result, rerender } = setup(HOST);
    act(() => result.current.refresh());
    await advanceTo(T0 + 500);
    rerender(next);
    expect(calls).toHaveLength(2);
    await settle(0, ok(makeView()));
    expect(calls).toHaveLength(2);
    await advanceTo(T0 + 500 + POLL_INTERVAL_MS);
    expect(calls).toHaveLength(2);
    await settle(1, ok(makeView({ roomId: next.roomId })));
    expect(calls).toHaveLength(2);
    await advanceTo(T0 + 500 + 2 * POLL_INTERVAL_MS);
    expect(calls).toHaveLength(3);
  });
});

describe("screen wake lock", () => {
  const sentinels: { release: ReturnType<typeof vi.fn> }[] = [];
  const request = vi.fn(async () => {
    const sentinel = Object.assign(new EventTarget(), { release: vi.fn(async () => {}) });
    sentinels.push(sentinel);
    return sentinel;
  });

  beforeEach(() => {
    sentinels.length = 0;
    request.mockClear();
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request } });
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, "wakeLock");
  });

  it("is held exactly while the phase is answering", async () => {
    setup();
    expect(request).not.toHaveBeenCalled();

    await settle(0, ok(makeView({ phase: "lobby" })));
    expect(request).not.toHaveBeenCalled();

    await advanceTo(T0 + POLL_INTERVAL_MS);
    await settle(1, ok(answeringView(T0 + 60_000, 0)));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith("screen");
    expect(sentinels[0].release).not.toHaveBeenCalled();

    await advanceTo(T0 + 2 * POLL_INTERVAL_MS);
    await settle(2, ok(makeView({ phase: "revealed" })));
    expect(sentinels[0].release).toHaveBeenCalledTimes(1);
  });

  it("is not held for a player in the ended phase", async () => {
    setup(PLAYER);
    await settle(0, ok(makeView({ phase: "ended" })));
    expect(request).not.toHaveBeenCalled();
  });
});
