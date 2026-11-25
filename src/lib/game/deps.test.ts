// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryRoomStore } from "@/lib/store/memory";
import { getGameDeps } from "./deps";
import { GameError } from "./errors";

const { getRoomStore } = vi.hoisted(() => ({ getRoomStore: vi.fn() }));
vi.mock("@/lib/store", () => ({ getRoomStore }));

afterEach(() => {
  getRoomStore.mockReset();
  vi.useRealTimers();
});

describe("getGameDeps", () => {
  it("looks the store up on every call and returns the store getRoomStore gave", () => {
    const first = createMemoryRoomStore();
    const second = createMemoryRoomStore();
    getRoomStore.mockReturnValueOnce(first).mockReturnValueOnce(second);
    expect(getRoomStore).not.toHaveBeenCalled();

    const a = getGameDeps();
    const b = getGameDeps();

    expect(getRoomStore).toHaveBeenCalledTimes(2);
    expect(a.store).toBe(first);
    expect(b.store).toBe(second);
  });

  it("gives a now() that follows the clock", () => {
    getRoomStore.mockReturnValue(createMemoryRoomStore());
    vi.useFakeTimers();
    vi.setSystemTime(1_800_000_000_000);
    const { now } = getGameDeps();
    expect(now()).toBe(1_800_000_000_000);

    vi.advanceTimersByTime(5_000);

    expect(now()).toBe(1_800_000_005_000);
  });

  it("throws the store_unavailable error getRoomStore throws", () => {
    const unavailable = new GameError("store_unavailable", "The room store is not configured.");
    getRoomStore.mockImplementation(() => {
      throw unavailable;
    });

    let thrown: unknown;
    try {
      getGameDeps();
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBe(unavailable);
  });
});
