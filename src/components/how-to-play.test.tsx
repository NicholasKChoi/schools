import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { HowToPlay } from "./how-to-play";

afterEach(cleanup);

// jsdom applies no UI stylesheet, so a closed <details> still computes as displayed; `open` is what the browser hides the body by.
const isOpen = () => screen.getByRole("group").hasAttribute("open");

it("hides the rules until the summary is opened, then shows them", () => {
  render(<HowToPlay />);
  expect(isOpen()).toBe(false);

  fireEvent.click(screen.getByText("How to play"));

  expect(isOpen()).toBe(true);
});

it.each([
  ["everyone answers the same prompt", /same prompt/i],
  ["no answer is schooled", /no answer.*schooled/i],
  ["the host creates the room", /host creates the room/i],
  ["the host shares the link", /shares the link/i],
  ["the host advances the prompts", /advances the prompts/i],
])("states that %s", (_, pattern) => {
  render(<HowToPlay />);
  expect(document.body.textContent).toMatch(pattern);
});

it("says the matching bullet got schooled, and nothing in it or the rest mentions drinking", () => {
  render(<HowToPlay />);
  const matching = screen.getAllByRole("listitem").find((li) => /match/i.test(li.textContent ?? ""));
  expect(matching?.textContent).toMatch(/schooled/i);
  expect(document.body.textContent).not.toMatch(/drink/i);
});

it("adds no link or image", () => {
  render(<HowToPlay />);
  expect(screen.queryAllByRole("link")).toEqual([]);
  expect(screen.queryAllByRole("img")).toEqual([]);
});
