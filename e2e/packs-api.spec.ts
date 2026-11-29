import { expect, test } from "@playwright/test";
import { PASSWORD_MAX_LEN } from "../src/lib/game/limits";

// The dev server inherits this process's environment, so the password it enforces is the one set here.
const configured = process.env.PACKS_PASSWORD?.trim() || undefined;

async function errorOf(res: { status(): number; json(): Promise<unknown>; headers(): Record<string, string> }) {
  const body = (await res.json()) as { error?: { code: string; message: string } };
  return { status: res.status(), code: body.error?.code, cacheControl: res.headers()["cache-control"] };
}

test.describe("POST /api/packs", () => {
  test.describe("request validation", () => {
    const bad: [string, string][] = [
      ["a body that is not JSON", "not json"],
      ["a missing password", JSON.stringify({})],
      ["a blank password", JSON.stringify({ password: "   " })],
      ["a password over the length limit", JSON.stringify({ password: "x".repeat(PASSWORD_MAX_LEN + 1) })],
    ];
    for (const [name, data] of bad) {
      test(`${name} is 400 invalid_request with no-store`, async ({ request }) => {
        const res = await request.post("/api/packs", { headers: { "content-type": "application/json" }, data });
        expect(await errorOf(res)).toEqual({ status: 400, code: "invalid_request", cacheControl: "no-store" });
      });
    }
  });

  test("a password of exactly the length limit passes validation", async ({ request }) => {
    const res = await request.post("/api/packs", { data: { password: "x".repeat(PASSWORD_MAX_LEN) } });
    expect(res.status()).not.toBe(400);
  });

  test("an unset or blank PACKS_PASSWORD is 503 packs_unavailable whatever password is sent", async ({ request }) => {
    test.skip(configured !== undefined, "PACKS_PASSWORD is set for this run");
    for (const password of ["anything", "   a   "]) {
      const res = await request.post("/api/packs", { data: { password } });
      expect(await errorOf(res)).toEqual({ status: 503, code: "packs_unavailable", cacheControl: "no-store" });
    }
  });

  test("a wrong password is 403 wrong_password, including one of a different byte length", async ({ request }) => {
    test.skip(configured === undefined, "PACKS_PASSWORD is not set for this run");
    // Same character count as the configured password, more bytes: must not crash the compare.
    const sameChars = "é".repeat(configured!.length);
    for (const password of [`${configured}x`, "x".repeat(configured!.length), sameChars]) {
      expect(password).not.toBe(configured);
      const res = await request.post("/api/packs", { data: { password } });
      expect(await errorOf(res)).toEqual({ status: 403, code: "wrong_password", cacheControl: "no-store" });
    }
  });

  test("the right password, padded with spaces, returns the shipped pack list with no-store", async ({ request }) => {
    test.skip(configured === undefined, "PACKS_PASSWORD is not set for this run");
    for (const password of [configured!, `  ${configured}  `, configured!]) {
      const res = await request.post("/api/packs", { data: { password } });
      expect(res.status()).toBe(200);
      expect(res.headers()["cache-control"]).toBe("no-store");
      const body = (await res.json()) as { packs: { id: string }[] };
      expect(body.packs.map((p) => p.id)).toEqual(["classics"]);
    }
  });
});
