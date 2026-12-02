import { act, cleanup, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Prompt } from "@/lib/game/types";
import { SAVED_PACKS_KEY, deleteSavedPack, savePack } from "./saved-packs";
import { useSavedPacks } from "./use-saved-packs";

const prompts: Prompt[] = [{ text: "Name a fruit", answers: [{ text: "apple" }] }];

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("useSavedPacks", () => {
  it("renders [] for the server snapshot even when packs are stored", () => {
    savePack("Friday", prompts, 1);
    function Probe() {
      return <p>{JSON.stringify(useSavedPacks())}</p>;
    }
    expect(renderToString(<Probe />)).toContain("[]");
  });

  it("lists a pack after savePack and drops it after deleteSavedPack", () => {
    const { result } = renderHook(() => useSavedPacks());
    expect(result.current).toEqual([]);
    let id = "";
    act(() => {
      const saved = savePack("Friday", prompts, 1);
      if (saved.ok) id = saved.pack.id;
    });
    expect(result.current.map((p) => p.name)).toEqual(["Friday"]);
    act(() => deleteSavedPack(id));
    expect(result.current).toEqual([]);
  });

  it("returns the same array across re-renders while the stored string is unchanged", () => {
    savePack("Friday", prompts, 1);
    const { result, rerender } = renderHook(() => useSavedPacks());
    const first = result.current;
    expect(first).toHaveLength(1);
    rerender();
    expect(result.current).toBe(first);
  });

  it("returns a new array once the stored string changes from another tab", () => {
    const { result } = renderHook(() => useSavedPacks());
    const before = result.current;
    act(() => {
      localStorage.setItem(
        SAVED_PACKS_KEY,
        JSON.stringify({ v: 1, packs: [{ id: "x", name: "Other", savedAt: 1, prompts }] }),
      );
      window.dispatchEvent(new StorageEvent("storage", { key: SAVED_PACKS_KEY }));
    });
    expect(result.current).not.toBe(before);
    expect(result.current.map((p) => p.name)).toEqual(["Other"]);
  });
});
