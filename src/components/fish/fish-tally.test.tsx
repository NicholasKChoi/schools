import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { FishColor } from "@/lib/game/fish-color";
import { FishTally } from "./fish-tally";

afterEach(cleanup);

const tally = (count: number, color: FishColor = 0, cap?: number) => {
  const { container } = render(<FishTally count={count} color={color} cap={cap} />);
  const root = container.firstElementChild as HTMLElement;
  const groups = [...root.children].filter((el) => el.querySelector("svg"));
  return {
    root,
    fish: container.querySelectorAll("svg"),
    groupSizes: groups.map((g) => g.querySelectorAll("svg").length),
    slashes: container.querySelectorAll("[data-slash]").length,
    text: root.textContent,
  };
};

describe("FishTally", () => {
  it.each([
    [0, 0, ""],
    [5, 5, ""],
    [10, 10, ""],
    [11, 10, "+1"],
    [13, 10, "+3"],
  ])("with the default cap, count %i draws %i fish and the text %j", (count, fish, text) => {
    const result = tally(count);
    expect(result.fish).toHaveLength(fish);
    expect(result.text).toBe(text);
  });

  it("follows a cut tally with the count minus the cap, not the total", () => {
    const result = tally(13, 0, 6);
    expect(result.fish).toHaveLength(6);
    expect(result.text).toBe("+7");
  });

  it("shows no overflow text at exactly the cap", () => {
    expect(tally(6, 0, 6).text).toBe("");
  });

  it.each([
    [5, undefined, [5], 1],
    [10, undefined, [5, 5], 2],
    [4, undefined, [4], 0],
    [7, undefined, [5, 2], 1],
    [9, 6, [5, 1], 1],
  ])("count %i with cap %s groups the fish as %j and slashes %i of them", (count, cap, groupSizes, slashes) => {
    const result = tally(count, 0, cap);
    expect(result.groupSizes).toEqual(groupSizes);
    expect(result.slashes).toBe(slashes);
  });

  it("slashes the full group in red", () => {
    const { container } = render(<FishTally count={5} color={0} />);
    const group = container.querySelector("[data-slash]")!.parentElement!;
    expect(group.querySelectorAll("svg")).toHaveLength(5);
    expect((container.querySelector("[data-slash]") as HTMLElement).style.background).toBe("var(--red)");
  });

  it("takes the fish color from color", () => {
    const colorOf = (color: FishColor) => (tally(2, color).fish[0] as SVGElement).style.color;
    expect(colorOf(0)).toBe("var(--f1)");
    expect(colorOf(3)).toBe("var(--f4)");
  });

  it("draws sm fish", () => {
    const fish = tally(1).fish[0];
    expect([fish.getAttribute("width"), fish.getAttribute("height")]).toEqual(["18", "9"]);
  });

  it("is aria-hidden", () => {
    expect(tally(3).root.getAttribute("aria-hidden")).toBe("true");
  });

  it.each([7, 13])("keeps the line height of an empty tally equal to that of a tally of %i", (count) => {
    const empty = tally(0).root.style.minHeight;
    expect(empty).toBe("12px");
    cleanup();
    expect(tally(count).root.style.minHeight).toBe(empty);
  });
});
