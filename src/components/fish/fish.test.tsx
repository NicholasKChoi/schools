import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { FishColor } from "@/lib/game/fish-color";
import { Fish, FishSchool } from "./fish";

afterEach(cleanup);

const svgOf = (container: HTMLElement) => container.querySelector("svg") as SVGSVGElement;
const classesOf = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);
const colors = (n: number) => Array.from({ length: n }, (_, i) => (i % 5) as FishColor);

describe("Fish", () => {
  it("is an aria-hidden standalone svg with the 28x14 viewBox", () => {
    const { container } = render(<Fish color={0} />);
    const svg = svgOf(container);

    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("viewBox")).toBe("0 0 28 14");
    expect(container.querySelector("use")).toBeNull();
    expect(svg.querySelectorAll("path").length).toBeGreaterThan(0);
  });

  it.each([
    [0, "var(--f1)"],
    [3, "var(--f4)"],
    ["muted", "var(--ink-soft)"],
  ] as const)("colors color %s as %s", (color, expected) => {
    const { container } = render(<Fish color={color} />);

    expect(svgOf(container).style.color).toBe(expected);
  });

  it("draws a solid fish by default: filled paths and an eye circle in var(--eye)", () => {
    const { container } = render(<Fish color={1} />);
    const eye = container.querySelector("circle");

    expect(eye?.style.fill).toBe("var(--eye)");
    expect([...container.querySelectorAll("path")].map((p) => p.getAttribute("fill"))).toEqual([
      "currentColor",
      "currentColor",
    ]);
    expect(container.querySelector("[stroke]")).toBeNull();
  });

  it("draws an outline fish: stroked unfilled paths with an X eye and no eye circle", () => {
    const { container } = render(<Fish color={1} variant="outline" />);
    const paths = [...container.querySelectorAll("path")];

    expect(container.querySelector("circle")).toBeNull();
    expect(paths).toHaveLength(3);
    for (const path of paths) expect(path.getAttribute("stroke")).toBe("currentColor");
    expect(paths.filter((p) => p.getAttribute("fill") === "none")).toHaveLength(2);
    expect(paths[2].getAttribute("d")).toContain("l2.4 2.4");
  });

  it.each([
    [undefined, "28", "14"],
    ["sm", "18", "9"],
    ["md", "28", "14"],
    ["lg", "40", "20"],
  ] as const)("size %s is %sx%s", (size, width, height) => {
    const { container } = render(<Fish color={0} size={size} />);

    expect(svgOf(container).getAttribute("width")).toBe(width);
    expect(svgOf(container).getAttribute("height")).toBe(height);
  });

  it.each([
    { flip: false, bob: false, has: [], lacks: ["-scale-x-100", "motion-safe:animate-bob", "motion-safe:animate-bobflip"] },
    { flip: true, bob: false, has: ["-scale-x-100"], lacks: ["motion-safe:animate-bob", "motion-safe:animate-bobflip"] },
    { flip: false, bob: true, has: ["motion-safe:animate-bob"], lacks: ["-scale-x-100", "motion-safe:animate-bobflip"] },
    { flip: true, bob: true, has: ["-scale-x-100", "motion-safe:animate-bob"], lacks: ["motion-safe:animate-bobflip"] },
  ])("flip $flip, bob $bob gives the mirror and animation classes", ({ flip, bob, has, lacks }) => {
    const { container } = render(<Fish color={0} flip={flip} bob={bob} />);
    const classes = classesOf(svgOf(container));

    for (const name of has) expect(classes).toContain(name);
    for (const name of lacks) expect(classes).not.toContain(name);
    expect(classes).not.toContain("animate-bob");
    expect(classes).not.toContain("animate-bobflip");
  });

  it("merges a caller's className and style with its own", () => {
    const { container } = render(<Fish color={2} size="lg" className="extra" style={{ animationDelay: "0.4s" }} />);
    const svg = svgOf(container);

    expect(classesOf(svg)).toContain("extra");
    expect(classesOf(svg)).toContain("inline-block");
    expect(svg.style.animationDelay).toBe("0.4s");
    expect(svg.style.color).toBe("var(--f3)");
    expect(svg.getAttribute("width")).toBe("40");
  });
});

describe("FishSchool", () => {
  const fishOf = (container: HTMLElement) => [...container.querySelectorAll("svg")];

  it.each([
    { count: 8, max: undefined, drawn: 8, text: "" },
    { count: 9, max: undefined, drawn: 8, text: "×9" },
    { count: 12, max: undefined, drawn: 8, text: "×12" },
    { count: 5, max: 3, drawn: 3, text: "×5" },
    { count: 3, max: 3, drawn: 3, text: "" },
  ])("$count colors with max $max draw $drawn fish and the text '$text'", ({ count, max, drawn, text }) => {
    const { container } = render(<FishSchool colors={colors(count)} max={max} />);

    expect(fishOf(container)).toHaveLength(drawn);
    expect(container.textContent).toBe(text);
  });

  it("draws each fish in the color at its index and overlaps every fish after the first", () => {
    const { container } = render(<FishSchool colors={[4, 0, 2, 1]} />);
    const fish = fishOf(container);

    expect(fish.map((f) => f.style.color)).toEqual(["var(--f5)", "var(--f1)", "var(--f3)", "var(--f2)"]);
    expect(fish.map((f) => f.style.marginLeft)).toEqual(["", "-9px", "-9px", "-9px"]);
  });

  it("draws nothing for an empty list", () => {
    const { container } = render(<FishSchool colors={[]} />);

    expect(fishOf(container)).toHaveLength(0);
    expect(container.textContent).toBe("");
  });

  it("has an aria-hidden wrapper that wraps and never outgrows its container", () => {
    const { container } = render(<FishSchool colors={colors(3)} />);
    const wrapper = container.firstElementChild as HTMLElement;

    expect(wrapper.getAttribute("aria-hidden")).toBe("true");
    expect(classesOf(wrapper)).toContain("flex-wrap");
    expect(classesOf(wrapper)).toContain("max-w-full");
  });
});
