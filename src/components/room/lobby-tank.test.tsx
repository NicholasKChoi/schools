import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlayerView } from "@/lib/game/types";
import { LobbyRotatingLine, LobbyTank } from "./lobby-tank";
import { makePlayers } from "./room-view-fixture";

const names = (count: number) => Array.from({ length: count }, (_, i) => `Guest ${i}`);
const playersOf = (count: number): PlayerView[] => makePlayers(names(count));

function renderTank(players: PlayerView[]) {
  const r = render(<LobbyTank players={players} />);
  return { ...r, rerender: (next: PlayerView[]) => r.rerender(<LobbyTank players={next} />) };
}

const strip = (container: HTMLElement) => container.firstElementChild as HTMLElement;
/** One wrapper per drawn fish, in draw order. */
const fishBoxes = (container: HTMLElement) =>
  Array.from(strip(container).querySelectorAll<HTMLElement>(":scope > span[style]"));
const fishOf = (box: HTMLElement) => box.querySelector("svg")!;
const drifting = (container: HTMLElement) =>
  fishBoxes(container).flatMap((box, i) => (box.className.includes("animate-drift") ? [i] : []));

afterEach(cleanup);

describe("LobbyTank fish", () => {
  it.each([
    [1, 1, null],
    [20, 20, null],
    [21, 20, "+1 more"],
    [26, 20, "+6 more"],
  ])("draws %i players as %i fish with overflow text %s", (count, fish, overflow) => {
    const { container } = renderTank(playersOf(count));

    expect(fishBoxes(container)).toHaveLength(fish);
    expect(strip(container).textContent).toBe(overflow ?? "");
  });

  it("draws each player's color in players order and keeps them after the cap", () => {
    const players = playersOf(23);
    const { container } = renderTank(players);

    const colors = fishBoxes(container).map((box) => fishOf(box).style.color);
    expect(colors).toEqual(players.slice(0, 20).map((p) => `var(--f${p.color + 1})`));
  });

  it("is hidden from assistive tech and holds no player name or list", () => {
    const { container } = renderTank(playersOf(3));

    expect(strip(container).getAttribute("aria-hidden")).toBe("true");
    expect(strip(container).textContent).not.toContain("Guest");
    expect(strip(container).querySelector("ul, ol, li")).toBeNull();
  });

  it("places fish from the seven-spot list by index, so the 8th shares the 1st's spot", () => {
    const { container } = renderTank(playersOf(9));

    const spots = fishBoxes(container).map((box) => `${box.style.left} ${box.style.top}`);
    expect(new Set(spots.slice(0, 7)).size).toBe(7);
    expect(spots[7]).toBe(spots[0]);
    expect(spots[8]).toBe(spots[1]);
  });
});

describe("LobbyTank arrivals", () => {
  it("drifts in only a fish whose player was not in an earlier render, and never replaces nodes", () => {
    const players = playersOf(3);
    const { container, rerender } = renderTank(players);
    const before = fishBoxes(container);
    expect(drifting(container)).toEqual([]);

    rerender(playersOf(3));
    expect(drifting(container)).toEqual([]);

    rerender(playersOf(4));
    expect(drifting(container)).toEqual([3]);
    fishBoxes(container)
      .slice(0, 3)
      .forEach((box, i) => expect(box).toBe(before[i]));
  });

  it("removes a left player's fish at once, with no other fish changing", () => {
    const { container, rerender } = renderTank(playersOf(4));
    rerender(playersOf(5));
    const snapshot = () =>
      fishBoxes(container).map((box) => [box.className, box.style.left, box.style.top, fishOf(box).getAttribute("class")]);
    const withDrift = snapshot();
    expect(withDrift[4][0]).toContain("animate-drift");

    rerender(playersOf(5).filter((_, i) => i !== 2));

    expect(snapshot()).toEqual(withDrift.filter((_, i) => i !== 2));
  });
});

describe("LobbyRotatingLine", () => {
  const reduce = (matches: boolean) =>
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: matches && query.includes("reduce") }));
  const line = (container: HTMLElement) => container.firstElementChild!;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("starts on the first line and advances every 8 s, cycling back", () => {
    const { container } = render(<LobbyRotatingLine />);
    expect(line(container).getAttribute("aria-hidden")).toBe("true");
    const seen = [line(container).textContent];
    for (const ms of [7_999, 1, 8_000, 8_000, 8_000]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
      seen.push(line(container).textContent);
    }

    expect(seen).toEqual([
      "Still filling up.",
      "Still filling up.",
      "Everyone is here that is coming.",
      "The host is stalling. Probably.",
      "Still filling up.",
      "Everyone is here that is coming.",
    ]);
  });

  it("stays on its first line under reduced motion, and advances when the preference is not reduce", () => {
    reduce(true);
    const still = render(<LobbyRotatingLine />);
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(line(still.container).textContent).toBe("Still filling up.");
    still.unmount();

    reduce(false);
    const moving = render(<LobbyRotatingLine />);
    act(() => {
      vi.advanceTimersByTime(8_000);
    });
    expect(line(moving.container).textContent).toBe("Everyone is here that is coming.");
  });

  it("leaves no timer after unmount", () => {
    const { unmount } = render(<LobbyRotatingLine />);
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
