import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MergeSuggestion } from "@/lib/game/types";
import { MergeSuggestions } from "./merge-suggestions";
import type { Review } from "./review-controls";

// Raw group numbers that differ from the row positions, so a Merge that sent positions would fail.
const krillin: MergeSuggestion = { groups: [2, 5], answers: ["krillion", "krillin"] };
const vegeta: MergeSuggestion = { groups: [3, 7], answers: ["vegeta", "vegetta"] };

const makeReview = (busy = false): Review => ({ selected: new Set(), busy, toggle: vi.fn(), send: vi.fn() });

function renderList(suggestions: MergeSuggestion[] | undefined, review: Review = makeReview()) {
  const r = render(<MergeSuggestions suggestions={suggestions} review={review} />);
  return {
    ...r,
    rerender: (next: MergeSuggestion[] | undefined, nextReview: Review = review) =>
      r.rerender(<MergeSuggestions suggestions={next} review={nextReview} />),
  };
}

const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const rowTexts = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

afterEach(() => {
  cleanup();
});

describe("MergeSuggestions", () => {
  it("shows both answers of each pair in one row", () => {
    renderList([krillin, vegeta]);

    expect(rowTexts()).toEqual(["krillion/krillinMergeIgnore", "vegeta/vegettaMergeIgnore"]);
  });

  it.each<[string, MergeSuggestion, string]>([
    ["first", krillin, "Merge krillion and krillin"],
    ["second", vegeta, "Merge vegeta and vegetta"],
  ])("Merge on the %s row sends the merge op with that pair's raw group numbers", (_name, pair, name) => {
    const review = makeReview();
    renderList([krillin, vegeta], review);

    fireEvent.click(button(name));

    expect(review.send).toHaveBeenCalledTimes(1);
    expect(review.send).toHaveBeenCalledWith({ type: "merge", groups: pair.groups });
  });

  it("names each row's buttons by both answers of its pair", () => {
    renderList([krillin, vegeta]);

    for (const name of [
      "Merge krillion and krillin",
      "Ignore krillion and krillin",
      "Merge vegeta and vegetta",
      "Ignore vegeta and vegetta",
    ]) {
      expect(screen.queryByRole("button", { name })).not.toBeNull();
    }
  });

  it("hides only the ignored row, sends nothing, and keeps it hidden across an updated list", () => {
    const review = makeReview();
    const { rerender } = renderList([krillin, vegeta], review);
    expect(rowTexts()).toHaveLength(2);

    fireEvent.click(button("Ignore krillion and krillin"));

    expect(rowTexts()).toEqual([expect.stringContaining("vegetta")]);
    expect(review.send).not.toHaveBeenCalled();
    rerender([structuredClone(krillin), structuredClone(vegeta)]);
    expect(rowTexts()).toEqual([expect.stringContaining("vegetta")]);
  });

  it("renders nothing once every pair is ignored", () => {
    const { container } = renderList([krillin]);
    expect(container.firstChild).not.toBeNull();

    fireEvent.click(button("Ignore krillion and krillin"));

    expect(container.firstChild).toBeNull();
  });

  it.each<[string, MergeSuggestion[] | undefined]>([
    ["an empty list", []],
    ["an absent list", undefined],
  ])("renders nothing for %s", (_name, suggestions) => {
    const { container } = renderList(suggestions);

    expect(container.firstChild).toBeNull();
  });

  it("while a review request is in flight disables every Merge and leaves every Ignore working", () => {
    const { rerender } = renderList([krillin, vegeta]);
    const merges = () => [button("Merge krillion and krillin"), button("Merge vegeta and vegetta")];
    expect(merges().map((b) => b.disabled)).toEqual([false, false]);

    rerender([krillin, vegeta], makeReview(true));

    expect(merges().map((b) => b.disabled)).toEqual([true, true]);
    const ignores = [button("Ignore krillion and krillin"), button("Ignore vegeta and vegetta")];
    expect(ignores.map((b) => b.disabled)).toEqual([false, false]);
    fireEvent.click(ignores[1]);
    expect(rowTexts()).toEqual([expect.stringContaining("krillin")]);
  });
});
