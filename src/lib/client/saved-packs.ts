import { MAX_SAVED_PACKS } from "@/lib/game/limits";
import {
  PromptListSchema,
  SavedPackSchema,
  SavedPacksFileSchema,
  normalizePackName,
  type SavedPack,
} from "@/lib/game/schemas";
import type { Prompt } from "@/lib/game/types";

export const SAVED_PACKS_KEY = "schools:packs";

export type SavePackResult =
  | { ok: true; pack: SavedPack; replaced: boolean }
  | { ok: false; code: "too_many_packs" | "storage_failed" };

const listeners = new Set<() => void>();

function nameKeyOf(pack: SavedPack): string {
  return normalizePackName(pack.name)?.nameKey ?? "";
}

function parseStored(raw: string | null): SavedPack[] {
  if (raw === null) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  const file = SavedPacksFileSchema.safeParse(value);
  if (!file.success) return [];
  const newestByKey = new Map<string, SavedPack>();
  for (const entry of file.data.packs) {
    const parsed = SavedPackSchema.safeParse(entry);
    if (!parsed.success) continue;
    const key = nameKeyOf(parsed.data);
    const kept = newestByKey.get(key);
    if (kept === undefined || parsed.data.savedAt > kept.savedAt) {
      newestByKey.set(key, parsed.data);
    }
  }
  return [...newestByKey.values()].sort(
    (a, b) =>
      b.savedAt - a.savedAt || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );
}

export function readSavedPacks(): SavedPack[] {
  try {
    return parseStored(localStorage.getItem(SAVED_PACKS_KEY));
  } catch {
    return [];
  }
}

function writePacks(packs: SavedPack[]): boolean {
  try {
    localStorage.setItem(SAVED_PACKS_KEY, JSON.stringify({ v: 1, packs }));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function savePack(
  name: string,
  prompts: Prompt[],
  now: number = Date.now(),
): SavePackResult {
  const normalized = normalizePackName(name);
  const parsedPrompts = PromptListSchema.safeParse(prompts);
  if (normalized === null || !parsedPrompts.success) {
    return { ok: false, code: "storage_failed" };
  }
  const packs = readSavedPacks();
  const index = packs.findIndex((p) => nameKeyOf(p) === normalized.nameKey);
  const replaced = index >= 0;
  if (!replaced && packs.length >= MAX_SAVED_PACKS) {
    return { ok: false, code: "too_many_packs" };
  }
  const pack: SavedPack = {
    id: replaced ? packs[index].id : newId(),
    name: normalized.name,
    savedAt: now,
    prompts: parsedPrompts.data,
  };
  const next = replaced ? packs.map((p, i) => (i === index ? pack : p)) : [...packs, pack];
  if (!writePacks(next)) return { ok: false, code: "storage_failed" };
  return { ok: true, pack, replaced };
}

export function deleteSavedPack(id: string): void {
  const packs = readSavedPacks();
  if (!packs.some((p) => p.id === id)) return;
  writePacks(packs.filter((p) => p.id !== id));
}

export function subscribeSavedPacks(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SAVED_PACKS_KEY) onChange();
  };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}
