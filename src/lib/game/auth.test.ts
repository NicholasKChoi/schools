// @vitest-environment node
import { scrypt, timingSafeEqual } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  hashPassword,
  hashToken,
  newPlayerId,
  newRoomId,
  newToken,
  verifyPassword,
  verifyToken,
} from "./auth";
import { PASSWORD_MAX_LEN, PLAYER_ID_PATTERN, ROOM_ID_PATTERN } from "./limits";

vi.mock("node:crypto", async (importActual) => {
  const actual = await importActual<typeof import("node:crypto")>();
  return {
    ...actual,
    scrypt: vi.fn(actual.scrypt),
    timingSafeEqual: vi.fn(actual.timingSafeEqual),
  };
});

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
// The largest multiple of 31 not above 256; bytes from here up are discarded.
const FIRST_BIASED_BYTE = 248;

beforeEach(() => {
  vi.mocked(scrypt).mockReset();
  vi.mocked(timingSafeEqual).mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const replacePart = (stored: string, index: number, part: string) => {
  const parts = stored.split("$");
  parts[index] = part;
  return parts.join("$");
};

describe("hashPassword and verifyPassword", () => {
  it("verifies a password against its own hash", async () => {
    const stored = await hashPassword("pizza");
    await expect(verifyPassword("pizza", stored)).resolves.toBe(true);
  });

  it.each<[string, string, string, boolean]>([
    ["case and surrounding whitespace at verify", "pizza", "  Pizza ", true],
    ["case and surrounding whitespace at hash", "  PIZZA ", "pizza", true],
    ["different inner text", "pizza", "piz za", false],
  ])("%s", async (_name, hashed, attempt, expected) => {
    const stored = await hashPassword(hashed);
    await expect(verifyPassword(attempt, stored)).resolves.toBe(expected);
  });

  it("verifies a padded password whose trimmed length is the maximum", async () => {
    const password = ` ${"p".repeat(PASSWORD_MAX_LEN)} `;
    expect(password.length).toBeGreaterThan(PASSWORD_MAX_LEN);
    const stored = await hashPassword(password);
    await expect(verifyPassword(password, stored)).resolves.toBe(true);
  });

  it.each<[string, string]>([
    ["empty", ""],
    ["whitespace-only", "   "],
    ["over-long after trim", ` ${"p".repeat(PASSWORD_MAX_LEN + 1)} `],
  ])("rejects an %s password without running scrypt", async (_name, password) => {
    const stored = await hashPassword(password);
    vi.mocked(scrypt).mockClear();

    await expect(verifyPassword(password, stored)).resolves.toBe(false);
    expect(scrypt).not.toHaveBeenCalled();
  });

  it("salts each hash, and both hashes verify", async () => {
    const first = await hashPassword("pizza");
    const second = await hashPassword("pizza");

    expect(first).not.toBe(second);
    await expect(verifyPassword("pizza", first)).resolves.toBe(true);
    await expect(verifyPassword("pizza", second)).resolves.toBe(true);
  });

  it("stores scrypt$<saltB64>$<hashB64>", async () => {
    const stored = await hashPassword("pizza");
    expect(stored).toMatch(/^scrypt\$[A-Za-z0-9+/]+={0,2}\$[A-Za-z0-9+/]+={0,2}$/);
  });

  it.each<[string, (stored: string) => string]>([
    ["an extra part", (s) => `${s}$extra`],
    ["a wrong prefix", (s) => replacePart(s, 0, "bcrypt")],
    ["a non-base64 character in the salt", (s) => {
      const salt = s.split("$")[1];
      return replacePart(s, 1, `${salt.slice(0, 4)}!${salt.slice(4)}`);
    }],
    ["a non-base64 character in the hash", (s) => replacePart(s, 2, `${s.split("$")[2]} `)],
  ])("returns false for a stored value with %s", async (_name, corrupt) => {
    const stored = await hashPassword("pizza");
    await expect(verifyPassword("pizza", corrupt(stored))).resolves.toBe(false);
  });
});

describe("hashToken, verifyToken, and newToken", () => {
  it("hashes to the SHA-256 hex digest", () => {
    const digest = hashToken("abc");
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("accepts a token against its own hash and rejects another token", () => {
    const tokenHash = hashToken("token-a");
    expect(verifyToken("token-a", tokenHash)).toBe(true);
    expect(verifyToken("token-b", tokenHash)).toBe(false);
  });

  it.each<[string, (h: string) => string]>([
    ["is one byte short", (h) => h.slice(0, 62)],
    ["is not hex", (h) => `zz${h.slice(2)}`],
    ["has trailing non-hex text", (h) => `${h}zz`],
  ])("returns false when the hash %s", (_name, corrupt) => {
    const tokenHash = corrupt(hashToken("token-a"));
    expect(verifyToken("token-a", tokenHash)).toBe(false);
  });

  it("issues base64url tokens of at least 24 bytes, all distinct", () => {
    const tokens = Array.from({ length: 100 }, () => newToken());
    for (const token of tokens) {
      expect(token).not.toMatch(/[.=]/);
      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(Buffer.from(token, "base64url").length).toBeGreaterThanOrEqual(24);
    }
    expect(new Set(tokens).size).toBe(100);
  });
});

describe("timingSafeEqual use", () => {
  const verifiers = [
    {
      name: "verifyPassword",
      matching: async () => [await hashPassword("pizza"), "pizza"] as const,
      run: (secret: string, stored: string) => verifyPassword(secret, stored),
      // Encoded length 44 like a real key, but decodes to fewer bytes.
      shortDecoded: (stored: string) =>
        replacePart(stored, 2, `!!!!${stored.split("$")[2].slice(4)}`),
      wrongLength: (stored: string) =>
        replacePart(stored, 2, Buffer.alloc(16, 1).toString("base64")),
    },
    {
      name: "verifyToken",
      matching: async () => [hashToken("token-a"), "token-a"] as const,
      run: async (secret: string, stored: string) => verifyToken(secret, stored),
      // Encoded length 64 like a real digest, but decodes to no bytes.
      shortDecoded: (stored: string) => `zz${stored.slice(2)}`,
      wrongLength: (stored: string) => stored.slice(0, 62),
    },
  ];

  it.each(verifiers)(
    "$name compares equal-length buffers with timingSafeEqual and returns its result",
    async ({ matching, run }) => {
      const [stored, secret] = await matching();

      const result = await run(secret, stored).catch((err: unknown) => err);

      expect(timingSafeEqual).toHaveBeenCalledTimes(1);
      const [a, b] = vi.mocked(timingSafeEqual).mock.calls[0];
      expect(Buffer.isBuffer(a) && Buffer.isBuffer(b)).toBe(true);
      expect((a as Buffer).length).toBe((b as Buffer).length);
      expect(result).toBe(true);

      vi.mocked(timingSafeEqual).mockReturnValueOnce(false);
      await expect(run(secret, stored)).resolves.toBe(false);
    },
  );

  it.each(verifiers.flatMap((v) => [
    { ...v, case: "a short decoded value", corrupt: v.shortDecoded },
    { ...v, case: "a wrong decoded length", corrupt: v.wrongLength },
  ]))("$name returns false for $case without calling timingSafeEqual", async ({ matching, run, corrupt }) => {
    const [stored, secret] = await matching();
    vi.mocked(timingSafeEqual).mockImplementation(() => false);

    await expect(run(secret, corrupt(stored))).resolves.toBe(false);
    expect(timingSafeEqual).not.toHaveBeenCalled();
  });
});

describe("newRoomId and newPlayerId", () => {
  it.each<[string, () => string, number, RegExp]>([
    ["newRoomId", newRoomId, 10, ROOM_ID_PATTERN],
    ["newPlayerId", newPlayerId, 12, PLAYER_ID_PATTERN],
  ])("%s draws ids of the id alphabet", (_name, draw, length, pattern) => {
    for (let i = 0; i < 300; i++) {
      const id = draw();
      expect(id).not.toMatch(/[ilo01]/);
      expect(id).toHaveLength(length);
      expect(id).toMatch(pattern);
    }
  });

  const stubBytes = (bytes: number[]) => {
    let next = 0;
    vi.spyOn(globalThis.crypto, "getRandomValues").mockImplementation((array) => {
      const view = array as Uint8Array;
      for (let i = 0; i < view.length; i++) view[i] = bytes[next++ % bytes.length];
      return array;
    });
  };

  it("discards bytes that would bias the draw", () => {
    const biased = Array.from({ length: 256 - FIRST_BIASED_BYTE }, (_, i) => FIRST_BIASED_BYTE + i);
    const valid = Array.from({ length: 12 }, (_, i) => i);
    stubBytes([...biased, ...valid]);

    expect(newRoomId()).toBe(ALPHABET.slice(0, 10));
  });

  it("maps in-range bytes onto the alphabet", () => {
    stubBytes([0, 30, 31, 61, 62, 247, 100, 200, 5, 36, 150, 99]);

    expect(newPlayerId()).toBe("a9a9a9hrff5g");
  });
});
