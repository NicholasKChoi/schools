import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readSavedPacks, savePack } from "@/lib/client/saved-packs";
import type { Prompt } from "@/lib/game/types";
import { ZEBRA_PACK } from "./prompt-pack-fixture";
import { SavedPackList } from "./saved-pack-list";

const onLoad = vi.fn();
const onEmptied = vi.fn();

const prompt = (n: number): Prompt => ({ text: `Prompt ${n}`, answers: [{ text: `Answer ${n}` }] });
const promptsOf = (count: number): Prompt[] => Array.from({ length: count }, (_, i) => prompt(i + 1));

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

/** Saved oldest to newest, so the list shows them in reverse. */
function seed(...packs: { name: string; count: number }[]) {
  packs.forEach((p, i) => savePack(p.name, promptsOf(p.count), 1000 + i));
}

function renderList(props: { confirm?: boolean; disabled?: boolean } = {}) {
  const all = { confirm: false, disabled: false, onLoad, onEmptied, ...props };
  const r = render(<SavedPackList {...all} />);
  return { rerender: (next: { confirm?: boolean; disabled?: boolean }) => r.rerender(<SavedPackList {...all} {...next} />) };
}

const loadButton = (name: string) => screen.getByRole("button", { name: `Load ${name} saved pack` }) as HTMLButtonElement;
const deleteButton = (name: string) => screen.getByRole("button", { name: `Delete ${name} saved pack` }) as HTMLButtonElement;
const rowNames = () => screen.queryAllByRole("listitem").map((li) => li.querySelector("span span")?.textContent);

function confirmDelete(name: string) {
  fireEvent.click(deleteButton(name));
  fireEvent.click(screen.getByRole("button", { name: `Confirm delete ${name} saved pack` }));
}

describe("SavedPackList", () => {
  it("renders nothing with no saved packs", () => {
    renderList();
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("lists newest first with singular and plural prompt counts", () => {
    seed({ name: "Oldest", count: 3 }, { name: "Middle", count: 1 }, { name: "Newest", count: 2 });
    renderList();
    expect(screen.getByRole("region", { name: "Your packs" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Your packs");
    expect(rowNames()).toEqual(["Newest", "Middle", "Oldest"]);
    const rows = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(rows[0]).toContain("2 prompts");
    expect(rows[1]).toContain("1 prompt");
    expect(rows[1]).not.toContain("1 prompts");
    expect(rows[2]).toContain("3 prompts");
  });

  it("names its controls apart from a ready-made pack's Load button", () => {
    seed({ name: ZEBRA_PACK.name, count: 1 });
    renderList();
    expect(screen.queryByRole("button", { name: `Load ${ZEBRA_PACK.name} pack` })).toBeNull();
    expect(loadButton(ZEBRA_PACK.name)).toBeTruthy();
    expect(deleteButton(ZEBRA_PACK.name)).toBeTruthy();
  });

  it("gives the pack name the wrap-anywhere class",() => {
    const name = "W".repeat(30);
    seed({ name, count: 1 });
    renderList();
    expect(screen.getByText(name).className).toContain("wrap-anywhere");
  });

  it("loads at once when confirm is false", () => {
    seed({ name: "Friday", count: 2 });
    renderList({ confirm: false });
    fireEvent.click(loadButton("Friday"));
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(onLoad.mock.calls[0][0]).toEqual(readSavedPacks()[0]);
  });

  it("asks before loading when confirm is true: Cancel calls nothing, Confirm loads", () => {
    seed({ name: "Friday", count: 2 });
    renderList({ confirm: true });
    fireEvent.click(loadButton("Friday"));
    expect(screen.getByText("Replace your prompts with Friday?")).toBeTruthy();
    expect(onLoad).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(loadButton("Friday"));
    fireEvent.click(screen.getByRole("button", { name: "Confirm load Friday saved pack" }));
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(onLoad.mock.calls[0][0]).toEqual(readSavedPacks()[0]);
  });

  it("Cancel on Delete keeps the pack", () => {
    seed({ name: "Friday", count: 1 });
    renderList();
    fireEvent.click(deleteButton("Friday"));
    expect(screen.getByText("Delete Friday?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(rowNames()).toEqual(["Friday"]);
  });

  it("Confirm on Delete removes the row from the DOM and storage without loading", () => {
    seed({ name: "Old", count: 1 }, { name: "New", count: 1 });
    renderList();
    confirmDelete("New");
    expect(rowNames()).toEqual(["Old"]);
    expect(readSavedPacks().map((p) => p.name)).toEqual(["Old"]);
    expect(onLoad).not.toHaveBeenCalled();
    expect(onEmptied).not.toHaveBeenCalled();
  });

  it.each([{ confirm: false }, { confirm: true }])(
    "focuses the next row's Load after deleting, then the previous row's after deleting the last (confirm $confirm)",
    ({ confirm }) => {
      seed({ name: "C", count: 1 }, { name: "B", count: 1 }, { name: "A", count: 1 });
      renderList({ confirm });
      expect(rowNames()).toEqual(["A", "B", "C"]);
      confirmDelete("A");
      expect(document.activeElement).toBe(loadButton("B"));
      confirmDelete("C");
      expect(document.activeElement).toBe(loadButton("B"));
    },
  );

  it.each([{ confirm: false }, { confirm: true }])(
    "focuses the next row's Load when a middle row is deleted (confirm $confirm)",
    ({ confirm }) => {
      seed({ name: "C", count: 1 }, { name: "B", count: 1 }, { name: "A", count: 1 });
      renderList({ confirm });
      confirmDelete("B");
      expect(rowNames()).toEqual(["A", "C"]);
      expect(document.activeElement).toBe(loadButton("C"));
    },
  );

  it("calls onEmptied once and removes the section when the only row is deleted", () => {
    seed({ name: "Solo", count: 1 });
    renderList();
    const outside = document.body.appendChild(document.createElement("button"));
    onEmptied.mockImplementation(() => outside.focus());
    fireEvent.click(deleteButton("Solo"));
    const confirmButton = screen.getByRole("button", { name: "Confirm delete Solo saved pack" });
    expect(document.activeElement).toBe(confirmButton);
    fireEvent.click(confirmButton);
    expect(onEmptied).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("region")).toBeNull();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it("calls no onEmptied when storage refuses the only row's delete", () => {
    seed({ name: "A", count: 1 });
    renderList();
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    confirmDelete("A");
    setItem.mockRestore();
    expect(onEmptied).not.toHaveBeenCalled();
  });

  it("moves no focus on a later render after storage refused a delete", () => {
    seed({ name: "B", count: 1 }, { name: "A", count: 1 });
    const { rerender } = renderList();
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    confirmDelete("A");
    setItem.mockRestore();
    rerender({ confirm: true });
    expect(document.activeElement).not.toBe(loadButton("B"));
  });

  it.each([{ confirm: false }, { confirm: true }])("disables every Load and Delete control while disabled and restores them (confirm $confirm)", ({ confirm }) => {
    seed({ name: "B", count: 1 }, { name: "A", count: 1 });
    const { rerender } = renderList({ confirm, disabled: true });
    for (const name of ["A", "B"]) {
      expect(loadButton(name).disabled).toBe(true);
      expect(deleteButton(name).disabled).toBe(true);
    }
    rerender({ disabled: false });
    for (const name of ["A", "B"]) {
      expect(loadButton(name).disabled).toBe(false);
      expect(deleteButton(name).disabled).toBe(false);
    }
  });

  it("disables the open Confirm button while disabled", () => {
    seed({ name: "A", count: 1 });
    const { rerender } = renderList();
    fireEvent.click(deleteButton("A"));
    const confirmButton = screen.getByRole("button", { name: "Confirm delete A saved pack" }) as HTMLButtonElement;
    rerender({ disabled: true });
    expect(confirmButton.disabled).toBe(true);
  });

  it("shows a pack saved after mount without a reload", () => {
    renderList();
    expect(screen.queryByRole("region")).toBeNull();
    act(() => {
      savePack("Later", promptsOf(2), 5);
    });
    expect(rowNames()).toEqual(["Later"]);
  });
});

describe("SavedPackList imports", () => {
  it("loads and renders a saved pack when server-only throws on import", async () => {
    vi.resetModules();
    vi.doMock("server-only", () => {
      throw new Error("server-only imported from a client module");
    });
    try {
      seed({ name: "Friday", count: 1 });
      const mod = await import("./saved-pack-list");
      render(<mod.SavedPackList confirm={false} disabled={false} onLoad={onLoad} onEmptied={onEmptied} />);
      expect(screen.getByRole("button", { name: "Load Friday saved pack" })).toBeTruthy();
    } finally {
      vi.doUnmock("server-only");
    }
  });
});
