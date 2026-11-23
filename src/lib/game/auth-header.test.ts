// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatAuthHeader, parseAuthHeader } from "./auth-header";
import type { Session } from "./types";

const playerId = "abcdefghjkmn";

describe("parseAuthHeader", () => {
  it.each<[string, string | null, Session | null]>([
    ["host", "Bearer host.x", { role: "host", token: "x" }],
    [
      "player id",
      `Bearer ${playerId}.x`,
      { role: "player", playerId, token: "x" },
    ],
    ["no dot", "Bearer abc", null],
    ["no dot, host-like", "Bearer hostx", null],
    ["no dot, id-like", `Bearer ${playerId}x`, null],
    ["empty id", "Bearer .x", null],
    ["lowercase prefix", "bearer host.x", null],
    ["11-char id", `Bearer ${playerId.slice(0, 11)}.x`, null],
    ["13-char id", `Bearer ${playerId}a.x`, null],
    ["null header", null, null],
    ["empty token", "Bearer host.", null],
    ["id char outside the alphabet", "Bearer abcdefghjkmo.x", null],
    ["uppercase id", `Bearer ${playerId.toUpperCase()}.x`, null],
    [
      "token with a further dot",
      `Bearer ${playerId}.a.b`,
      { role: "player", playerId, token: "a.b" },
    ],
    ["host with a further dot", "Bearer host.a.b", { role: "host", token: "a.b" }],
    ["no space after Bearer", "Bearerhost.x", null],
  ])("%s", (_name, header, expected) => {
    expect(parseAuthHeader(header)).toEqual(expected);
  });

  it.each<[string, Session]>([
    ["host", { role: "host", token: "tok-en_1" }],
    ["player", { role: "player", playerId, token: "tok-en_2" }],
  ])("round-trips a %s session through formatAuthHeader", (_name, session) => {
    const header = formatAuthHeader(session);
    expect(header.startsWith("Bearer ")).toBe(true);
    expect(parseAuthHeader(header)).toEqual(session);
  });
});
