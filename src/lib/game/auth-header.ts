import { HOST_AUTH_ID, PLAYER_ID_PATTERN } from "./limits";
import type { Session } from "./types";

const PREFIX = "Bearer ";

export function formatAuthHeader(s: Session): string {
  const id = s.role === "host" ? HOST_AUTH_ID : s.playerId;
  return `${PREFIX}${id}.${s.token}`;
}

export function parseAuthHeader(header: string | null): Session | null {
  if (header === null || !header.startsWith(PREFIX)) return null;
  const credential = header.slice(PREFIX.length);
  const dot = credential.indexOf(".");
  if (dot === -1) return null;
  const id = credential.slice(0, dot);
  const token = credential.slice(dot + 1);
  if (token === "") return null;
  if (id === HOST_AUTH_ID) return { role: "host", token };
  if (PLAYER_ID_PATTERN.test(id)) return { role: "player", playerId: id, token };
  return null;
}
