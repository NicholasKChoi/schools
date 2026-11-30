import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BubbleLoader, LoadingStatus } from "./bubble-loader";

afterEach(cleanup);

const bubbles = (root: HTMLElement) => [...root.querySelectorAll("i")];
const isHidden = (el: Element) => el.closest('[aria-hidden="true"]') !== null;

describe("BubbleLoader", () => {
  it("renders three aria-hidden bubbles and no text", () => {
    const { container } = render(<BubbleLoader />);

    expect(bubbles(container)).toHaveLength(3);
    expect(bubbles(container).every(isHidden)).toBe(true);
    expect(container.textContent).toBe("");
  });

  it("rises in turn, only under motion-safe, so reduced motion leaves still dots", () => {
    const { container } = render(<BubbleLoader />);

    expect(bubbles(container).map((b) => b.style.animationDelay)).toEqual(["0s", "0.2s", "0.4s"]);
    for (const bubble of bubbles(container)) {
      expect(bubble.className.split(" ")).toContain("motion-safe:animate-rise");
      expect(bubble.className.split(" ")).not.toContain("animate-rise");
    }
  });
});

describe("LoadingStatus", () => {
  it("renders a status holding the label, after three aria-hidden bubbles", () => {
    render(<LoadingStatus label="Finding the tank…" />);

    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Finding the tank…");
    expect(bubbles(status)).toHaveLength(3);
    expect(bubbles(status).every(isHidden)).toBe(true);
    const [first, label] = [...status.childNodes];
    expect((first as Element).querySelectorAll("i")).toHaveLength(3);
    expect(label.nodeType).toBe(Node.TEXT_NODE);
  });
});
