import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@/lib/game/types";
import { clearSession, loadSession, saveSession } from "./session";

const host: Session = { role: "host", token: "ht" };
const player: Session = { role: "player", playerId: "abcdefghjkmn", token: "pt" };

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("round trip", () => {
  it.each([
    ["host", host],
    ["player", player],
  ])("saves and loads a %s session", (_name, session) => {
    saveSession("room1", session);
    expect(loadSession("room1")).toEqual(session);
  });

  it("returns null for a room never saved", () => {
    saveSession("room1", host);
    expect(loadSession("room2")).toBeNull();
  });

  it("stores under the lowercased room id and reads it case-insensitively", () => {
    saveSession("ABC", host);
    expect(localStorage.getItem("schools:session:abc")).toBe(JSON.stringify(host));
    expect(loadSession("abc")).toEqual(host);
    expect(loadSession("aBc")).toEqual(host);
  });

  it("keeps separate entries per room and clears one only", () => {
    saveSession("one", host);
    saveSession("two", player);
    expect(loadSession("one")).toEqual(host);
    expect(loadSession("two")).toEqual(player);
    clearSession("ONE");
    expect(loadSession("one")).toBeNull();
    expect(loadSession("two")).toEqual(player);
  });

  it("returns only the Session fields of a stored entry with extras", () => {
    localStorage.setItem(
      "schools:session:r",
      JSON.stringify({ ...player, extra: 1 }),
    );
    expect(loadSession("r")).toStrictEqual(player);
    localStorage.setItem(
      "schools:session:h",
      JSON.stringify({ ...host, playerId: "zzz", extra: 1 }),
    );
    expect(loadSession("h")).toStrictEqual(host);
  });
});

describe("invalid stored values", () => {
  it.each([
    ["malformed JSON", "{not json"],
    ["null", "null"],
    ["an unknown role", JSON.stringify({ role: "admin", token: "t" })],
    ["a host without token", JSON.stringify({ role: "host" })],
    ["a host with an empty token", JSON.stringify({ role: "host", token: "" })],
    ["a player without playerId", JSON.stringify({ role: "player", token: "t" })],
    [
      "a player with an empty playerId",
      JSON.stringify({ role: "player", playerId: "", token: "t" }),
    ],
    ["a non-string token", JSON.stringify({ role: "host", token: 5 })],
    ["a legacy shape without role", JSON.stringify({ playerId: "p", token: "t" })],
  ])("%s returns null and is removed", (_name, stored) => {
    const k = "schools:session:room1";
    localStorage.setItem(k, stored);
    expect(loadSession("room1")).toBeNull();
    expect(localStorage.getItem(k)).toBeNull();
  });
});

describe("storage access throws", () => {
  it("loadSession returns null", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(loadSession("room1")).toBeNull();
  });

  it("loadSession returns null when removing a bad entry throws", () => {
    localStorage.setItem("schools:session:room1", "{bad");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(loadSession("room1")).toBeNull();
  });

  it("saveSession does not throw", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => saveSession("room1", host)).not.toThrow();
  });

  it("clearSession does not throw", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => clearSession("room1")).not.toThrow();
  });
});
