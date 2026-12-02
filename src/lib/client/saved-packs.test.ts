import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_SAVED_PACKS } from "@/lib/game/limits";
import type { SavedPack } from "@/lib/game/schemas";
import type { Prompt } from "@/lib/game/types";
import {
  SAVED_PACKS_KEY,
  deleteSavedPack,
  readSavedPacks,
  savePack,
  subscribeSavedPacks,
} from "./saved-packs";

const prompts: Prompt[] = [{ text: "Name a fruit", answers: [{ text: "apple" }] }];
const otherPrompts: Prompt[] = [{ text: "Name a color", answers: [] }];

function pack(name: string, savedAt: number, id = `id-${name}`): SavedPack {
  return { id, name, savedAt, prompts };
}

function store(packs: unknown[]): string {
  const raw = JSON.stringify({ v: 1, packs });
  localStorage.setItem(SAVED_PACKS_KEY, raw);
  return raw;
}

function stored(): SavedPack[] {
  return JSON.parse(localStorage.getItem(SAVED_PACKS_KEY) ?? "null").packs;
}

function throwingSetItem() {
  return vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("readSavedPacks", () => {
  it("returns [] for an absent key", () => {
    expect(readSavedPacks()).toEqual([]);
  });

  it.each<[string, string]>([
    ["invalid JSON", "{not json"],
    ["a non-object", "5"],
    ["null", "null"],
    ["v 2", JSON.stringify({ v: 2, packs: [pack("A", 1)] })],
    ["packs that is not an array", JSON.stringify({ v: 1, packs: "x" })],
  ])("returns [] for %s and leaves the stored string alone", (_name, raw) => {
    localStorage.setItem(SAVED_PACKS_KEY, raw);
    expect(readSavedPacks()).toEqual([]);
    expect(localStorage.getItem(SAVED_PACKS_KEY)).toBe(raw);
  });

  it("returns [] when getItem throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(readSavedPacks()).toEqual([]);
  });

  it("drops entries that fail the schema and lists the rest", () => {
    store([pack("Good", 1), { ...pack("Bad", 2), savedAt: -1 }, "junk", { id: "x" }]);
    expect(readSavedPacks().map((p) => p.name)).toEqual(["Good"]);
  });

  it("lists the newer of two entries sharing a nameKey", () => {
    store([pack("Friday", 1, "old"), pack(" FRIDAY ", 9, "new"), pack("Other", 5)]);
    const listed = readSavedPacks();
    expect(listed.map((p) => p.id)).toEqual(["new", "id-Other"]);
  });

  it("lists the newer entry whichever order the duplicates are stored in", () => {
    store([pack("Friday", 9, "new"), pack("friday", 1, "old")]);
    expect(readSavedPacks().map((p) => p.id)).toEqual(["new"]);
  });

  it("orders by savedAt descending, ties by name", () => {
    store([pack("b", 5), pack("c", 9), pack("a", 5), pack("d", 1)]);
    expect(readSavedPacks().map((p) => p.name)).toEqual(["c", "a", "b", "d"]);
  });
});

describe("savePack", () => {
  it("appends a new pack with a 32-hex id, the given savedAt and replaced false", () => {
    const randomUUID = vi.fn();
    vi.stubGlobal("crypto", {
      getRandomValues: crypto.getRandomValues.bind(crypto),
      randomUUID,
    });
    const first = savePack("Friday", prompts, 1234);
    const second = savePack("Saturday", prompts, 1235);
    expect(first).toMatchObject({ ok: true, replaced: false });
    if (!first.ok || !second.ok) throw new Error("save failed");
    expect(first.pack.id).toMatch(/^[0-9a-f]{32}$/);
    expect(first.pack).toMatchObject({ name: "Friday", savedAt: 1234, prompts });
    expect(second.pack.id).not.toBe(first.pack.id);
    expect(randomUUID).not.toHaveBeenCalled();
    expect(stored().map((p) => p.name)).toEqual(["Friday", "Saturday"]);
  });

  it("defaults savedAt to Date.now()", () => {
    vi.spyOn(Date, "now").mockReturnValue(777);
    const result = savePack("Friday", prompts);
    expect(result.ok && result.pack.savedAt).toBe(777);
  });

  it("replaces a pack with the same nameKey, keeping its id", () => {
    const first = savePack("Friday", prompts, 1);
    const second = savePack(" friday ", otherPrompts, 2);
    if (!first.ok || !second.ok) throw new Error("save failed");
    expect(second.replaced).toBe(true);
    expect(second.pack).toEqual({
      id: first.pack.id,
      name: "friday",
      savedAt: 2,
      prompts: otherPrompts,
    });
    expect(stored()).toEqual([second.pack]);
  });

  it("returns too_many_packs for a new name at the cap and writes nothing", () => {
    const raw = store(Array.from({ length: MAX_SAVED_PACKS }, (_, i) => pack(`p${i}`, i)));
    expect(savePack("new one", prompts, 99)).toEqual({ ok: false, code: "too_many_packs" });
    expect(localStorage.getItem(SAVED_PACKS_KEY)).toBe(raw);
  });

  it("allows a replace at the cap", () => {
    store(Array.from({ length: MAX_SAVED_PACKS }, (_, i) => pack(`p${i}`, i)));
    const result = savePack("P3", otherPrompts, 99);
    expect(result).toMatchObject({ ok: true, replaced: true });
    expect(stored()).toHaveLength(MAX_SAVED_PACKS);
  });

  it("returns storage_failed when setItem throws and leaves the stored string", () => {
    const raw = store([pack("A", 1)]);
    throwingSetItem();
    expect(savePack("B", prompts, 2)).toEqual({ ok: false, code: "storage_failed" });
    expect(localStorage.getItem(SAVED_PACKS_KEY)).toBe(raw);
  });

  it.each<[string, string, unknown]>([
    ["a blank name", "   ", prompts],
    ["a name over the limit", "n".repeat(31), prompts],
    ["an empty prompt list", "Friday", []],
    ["an invalid prompt", "Friday", [{ text: "", answers: [] }]],
  ])("returns storage_failed and writes nothing for %s", (_name, name, list) => {
    expect(savePack(name, list as Prompt[])).toEqual({ ok: false, code: "storage_failed" });
    expect(localStorage.getItem(SAVED_PACKS_KEY)).toBeNull();
  });

  it.each<[string, string]>([
    ["a corrupt store", "{not json"],
    ["another version", JSON.stringify({ v: 2, packs: [pack("Old", 1)] })],
  ])("writes a fresh file over %s", (_name, raw) => {
    localStorage.setItem(SAVED_PACKS_KEY, raw);
    const result = savePack("New", prompts, 5);
    if (!result.ok) throw new Error("save failed");
    expect(JSON.parse(localStorage.getItem(SAVED_PACKS_KEY) ?? "")).toEqual({
      v: 1,
      packs: [result.pack],
    });
  });

  it("keeps packs another tab wrote after this tab's last read", () => {
    store([pack("A", 1)]);
    readSavedPacks();
    store([pack("A", 1), pack("FromOtherTab", 2)]);
    savePack("B", prompts, 3);
    expect(stored().map((p) => p.name).sort()).toEqual(["A", "B", "FromOtherTab"]);
  });

  it("writes only valid, de-duplicated entries", () => {
    store([pack("Dup", 1, "old"), pack("dup", 2, "new"), "junk"]);
    savePack("B", prompts, 3);
    expect(stored()).toHaveLength(2);
    expect(stored().map((p) => p.id)).toContain("new");
  });

  it("writes once", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    savePack("A", prompts, 1);
    expect(setItem).toHaveBeenCalledTimes(1);
  });
});

describe("deleteSavedPack", () => {
  it("removes a present id", () => {
    store([pack("A", 1), pack("B", 2)]);
    deleteSavedPack("id-A");
    expect(stored().map((p) => p.name)).toEqual(["B"]);
  });

  it("writes nothing for an absent id", () => {
    store([pack("A", 1)]);
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    deleteSavedPack("nope");
    expect(setItem).not.toHaveBeenCalled();
  });

  it("does not throw and changes nothing when setItem throws", () => {
    const raw = store([pack("A", 1)]);
    throwingSetItem();
    expect(() => deleteSavedPack("id-A")).not.toThrow();
    expect(localStorage.getItem(SAVED_PACKS_KEY)).toBe(raw);
  });

  it("persists the de-duplicated list", () => {
    store([pack("Dup", 1, "old"), pack("dup", 2, "new"), pack("C", 3)]);
    deleteSavedPack("id-C");
    expect(stored().map((p) => p.id)).toEqual(["new"]);
  });
});

describe("subscribeSavedPacks", () => {
  function storageEvent(key: string | null) {
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }

  it("is notified after this tab's save and delete, with the new list readable", () => {
    const seen: string[][] = [];
    const unsubscribe = subscribeSavedPacks(() =>
      seen.push(readSavedPacks().map((p) => p.name)),
    );
    const saved = savePack("A", prompts, 1);
    if (!saved.ok) throw new Error("save failed");
    deleteSavedPack(saved.pack.id);
    unsubscribe();
    expect(seen).toEqual([["A"], []]);
  });

  it("is not notified by a save whose write fails", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeSavedPacks(onChange);
    throwingSetItem();
    savePack("A", prompts, 1);
    unsubscribe();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("is not notified by a delete of an absent id", () => {
    store([pack("A", 1)]);
    const onChange = vi.fn();
    const unsubscribe = subscribeSavedPacks(onChange);
    deleteSavedPack("nope");
    unsubscribe();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each<[string, string | null, number]>([
    ["the packs key", SAVED_PACKS_KEY, 1],
    ["a null key", null, 1],
    ["another key", "schools:session:abc", 0],
  ])("handles a storage event for %s", (_name, key, calls) => {
    const onChange = vi.fn();
    const unsubscribe = subscribeSavedPacks(onChange);
    storageEvent(key);
    unsubscribe();
    expect(onChange).toHaveBeenCalledTimes(calls);
  });

  it("stops both kinds of notification after unsubscribing", () => {
    const onChange = vi.fn();
    subscribeSavedPacks(onChange)();
    savePack("A", prompts, 1);
    storageEvent(SAVED_PACKS_KEY);
    storageEvent(null);
    expect(onChange).not.toHaveBeenCalled();
  });
});
