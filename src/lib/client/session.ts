import type { Session } from "@/lib/game/types";

function key(roomId: string): string {
  return `schools:session:${roomId.toLowerCase()}`;
}

function nonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v !== "";
}

function parseSession(raw: string): Session | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const { role, token, playerId } = value as Record<string, unknown>;
  if (!nonEmptyString(token)) return null;
  if (role === "host") return { role, token };
  if (role === "player" && nonEmptyString(playerId)) {
    return { role, playerId, token };
  }
  return null;
}

export function loadSession(roomId: string): Session | null {
  try {
    const k = key(roomId);
    const raw = localStorage.getItem(k);
    if (raw === null) return null;
    const session = parseSession(raw);
    if (session === null) localStorage.removeItem(k);
    return session;
  } catch {
    return null;
  }
}

export function saveSession(roomId: string, s: Session): void {
  try {
    localStorage.setItem(key(roomId), JSON.stringify(s));
  } catch {
    // Storage disabled or full: the session just does not persist.
  }
}

export function clearSession(roomId: string): void {
  try {
    localStorage.removeItem(key(roomId));
  } catch {
    // Storage disabled: nothing to clear.
  }
}
