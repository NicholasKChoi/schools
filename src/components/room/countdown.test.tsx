import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Countdown } from "./countdown";

const CLIENT_NOW = 1_700_000_000_000;
/** The phone's clock is 5 s behind the server's. */
const OFFSET_MS = 5_000;
const SERVER_NOW = CLIENT_NOW + OFFSET_MS;
const TOTAL = 60;

const shown = () => Number(screen.getByRole("timer").textContent);

const fill = () => document.querySelector<HTMLElement>("[data-state]")!;
const fraction = () => Number(/scaleX\((.*)\)/.exec(fill().style.transform)![1]);
const pulsing = () => screen.getByRole("timer").className.includes("animate-pulse");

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
    render(<Countdown deadline={SERVER_NOW + 60_000} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} />);
    expect(shown()).toBe(60);
  });

  it("shows the ceil of the remaining server time each second, down to 0 and never below", () => {
    render(<Countdown deadline={SERVER_NOW + 4_200} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} />);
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
      <Countdown deadline={SERVER_NOW + 4_200} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} onExpire={onExpire} />,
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
      <Countdown deadline={SERVER_NOW - 3_000} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} onExpire={onExpire} />,
    );
    expect(shown()).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);

    advance(5_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("re-arms for a new deadline and tells the parent again when it is reached", () => {
    const onExpire = vi.fn();
    const { rerender } = render(
      <Countdown deadline={SERVER_NOW + 1_000} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} onExpire={onExpire} />,
    );
    advance(1_000);
    expect(shown()).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);

    rerender(
      <Countdown deadline={SERVER_NOW + 4_000} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} onExpire={onExpire} />,
    );
    expect(shown()).toBe(3);

    advance(3_000);
    expect(onExpire).toHaveBeenCalledTimes(2);
  });

  it("leaves no interval running after unmount", () => {
    const { unmount } = render(
      <Countdown deadline={SERVER_NOW + 10_000} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} />,
    );
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each<[string, number, number | undefined, number]>([
    ["a mid value", 15_000, 60, 0.25],
    ["more seconds left than the total", 30_000, 10, 1],
    ["no seconds left", 0, 60, 0],
    ["a total of 0", 15_000, 0, 0],
    ["a missing total", 15_000, undefined, 0],
  ])("fills %s as secondsLeft / totalSeconds, clamped to 0..1", (_name, leftMs, total, expected) => {
    render(
      <Countdown
        deadline={SERVER_NOW + leftMs}
        clockOffsetMs={OFFSET_MS}
        totalSeconds={total as number}
      />,
    );
    expect(fraction()).toBe(expected);
  });

  it("is urgent and pulsing only in the last 5 s, and urgent but still at 0", () => {
    render(<Countdown deadline={SERVER_NOW + 7_000} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} />);
    const seen: [number, string, boolean][] = [];
    for (let i = 0; i < 8; i++) {
      seen.push([shown(), fill().dataset.state!, pulsing()]);
      advance(1_000);
    }
    expect(seen).toEqual([
      [7, "calm", false],
      [6, "calm", false],
      [5, "urgent", true],
      [4, "urgent", true],
      [3, "urgent", true],
      [2, "urgent", true],
      [1, "urgent", true],
      [0, "urgent", false],
    ]);
  });

  it("keeps the timer's text to the number and adds three bubbles that only show with motion allowed", () => {
    render(<Countdown deadline={SERVER_NOW + 10_000} clockOffsetMs={OFFSET_MS} totalSeconds={TOTAL} />);
    expect(screen.getByRole("timer").textContent).toBe("10");
    const bubbles = fill().parentElement!.querySelectorAll("span");
    expect(bubbles).toHaveLength(3);
    for (const bubble of bubbles) expect(bubble.className).toMatch(/\bhidden\b.*motion-safe:block/);
  });
});
