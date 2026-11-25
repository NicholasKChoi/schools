import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Countdown } from "./countdown";

const CLIENT_NOW = 1_700_000_000_000;
/** The phone's clock is 5 s behind the server's. */
const OFFSET_MS = 5_000;
const SERVER_NOW = CLIENT_NOW + OFFSET_MS;

const shown = () => Number(screen.getByRole("timer").textContent);

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(CLIENT_NOW);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Countdown", () => {
  it("shows timerSeconds at the round start on the server clock", () => {
    render(<Countdown deadline={SERVER_NOW + 60_000} clockOffsetMs={OFFSET_MS} />);
    expect(shown()).toBe(60);
  });

  it("shows the ceil of the remaining server time each second, down to 0 and never below", () => {
    render(<Countdown deadline={SERVER_NOW + 4_200} clockOffsetMs={OFFSET_MS} />);
    const seen = [shown()];
    for (let i = 0; i < 7; i++) {
      advance(1_000);
      seen.push(shown());
    }
    expect(seen).toEqual([5, 4, 3, 2, 1, 0, 0, 0]);
  });

  it("tells the parent once, not before the deadline and within one tick after it", () => {
    const onExpire = vi.fn();
    render(
      <Countdown deadline={SERVER_NOW + 4_200} clockOffsetMs={OFFSET_MS} onExpire={onExpire} />,
    );
    advance(4_199);
    expect(shown()).toBe(1);
    expect(onExpire).not.toHaveBeenCalled();

    advance(1_001);
    expect(shown()).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);

    advance(5_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("mounted past the deadline shows 0 and tells the parent once", () => {
    const onExpire = vi.fn();
    render(
      <Countdown deadline={SERVER_NOW - 3_000} clockOffsetMs={OFFSET_MS} onExpire={onExpire} />,
    );
    expect(shown()).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);

    advance(5_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("re-arms for a new deadline and tells the parent again when it is reached", () => {
    const onExpire = vi.fn();
    const { rerender } = render(
      <Countdown deadline={SERVER_NOW + 1_000} clockOffsetMs={OFFSET_MS} onExpire={onExpire} />,
    );
    advance(1_000);
    expect(shown()).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);

    rerender(
      <Countdown deadline={SERVER_NOW + 4_000} clockOffsetMs={OFFSET_MS} onExpire={onExpire} />,
    );
    expect(shown()).toBe(3);

    advance(3_000);
    expect(onExpire).toHaveBeenCalledTimes(2);
  });

  it("leaves no interval running after unmount", () => {
    const { unmount } = render(
      <Countdown deadline={SERVER_NOW + 10_000} clockOffsetMs={OFFSET_MS} />,
    );
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
