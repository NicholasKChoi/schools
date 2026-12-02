"use client";

import { useSyncExternalStore } from "react";
import type { SavedPack } from "@/lib/game/schemas";
import {
  SAVED_PACKS_KEY,
  readSavedPacks,
  subscribeSavedPacks,
} from "./saved-packs";

const NO_PACKS: readonly SavedPack[] = Object.freeze([]);

let cachedRaw: string | null | undefined;
let cachedPacks: readonly SavedPack[] = NO_PACKS;

function readRaw(): string | null {
  try {
    return localStorage.getItem(SAVED_PACKS_KEY);
  } catch {
    return null;
  }
}

function getSnapshot(): readonly SavedPack[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedPacks = readSavedPacks();
  }
  return cachedPacks;
}

function getServerSnapshot(): readonly SavedPack[] {
  return NO_PACKS;
}

export function useSavedPacks(): readonly SavedPack[] {
  return useSyncExternalStore(subscribeSavedPacks, getSnapshot, getServerSnapshot);
}
