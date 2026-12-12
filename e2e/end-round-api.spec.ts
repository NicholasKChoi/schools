import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import type { RoomView } from "../src/lib/game/types";
import { advanceFromLobby, bearer, createRoom, joinPlayer, startRound, type AuthHeaders } from "./helpers";

const PROMPTS = [
  { text: "Name a fruit", answers: [{ text: "apple" }] },
  { text: "Name a color", answers: [{ text: "red" }] },
];

type Posted = { status: number; code: string | null; body: unknown };

async function post(request: APIRequestContext, url: string, headers: AuthHeaders | undefined, data?: unknown): Promise<Posted> {
  const res = await request.post(url, { headers, data });
  const body = await res.json().catch(() => null);
  return { status: res.status(), code: (body as { error?: { code?: string } } | null)?.error?.code ?? null, body };
}

const stateOf = async (request: APIRequestContext, roomId: string, headers: AuthHeaders) => {
  const res = await request.get(`/api/rooms/${roomId}/state`, { headers });
  expect(res.status()).toBe(200);
  return (await res.json()) as RoomView;
};

test.describe("end-round over the API", () => {
  const badBodies: [string, unknown][] = [
    ["non-JSON text", "not json"],
    ["an empty body", undefined],
    ["a negative roundIndex", { roundIndex: -1 }],
    ["a fractional roundIndex", { roundIndex: 0.5 }],
    ["a string roundIndex", { roundIndex: "0" }],
    ["a missing roundIndex", {}],
  ];
  for (const [name, data] of badBodies) {
    test(`${name} is invalid_request`, async ({ request }) => {
      const { roomId, host } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
      const res = await post(request, `/api/rooms/${roomId}/end-round`, host, data);
      expect(res.status).toBe(400);
      expect(res.code).toBe("invalid_request");
    });
  }

  const credentials: [string, (otherHostToken: string) => AuthHeaders | undefined][] = [
    ["a missing header", () => undefined],
    ["another room's credentials", (token) => bearer("host", token)],
  ];
  for (const [name, headersFor] of credentials) {
    test(`${name} gets the code skip gives`, async ({ request }) => {
      const { roomId } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
      const other = await createRoom(request, { prompts: PROMPTS });
      const headers = headersFor(other.hostToken);
      const skip = await post(request, `/api/rooms/${roomId}/skip`, headers, { roundIndex: 5 });
      const ended = await post(request, `/api/rooms/${roomId}/end-round`, headers, { roundIndex: 0 });
      expect(skip.status).toBeGreaterThanOrEqual(400);
      expect(ended.code).toBe(skip.code);
      expect(ended.status).toBe(skip.status);
    });
  }

  test("a repeat at the same index returns 200 with the same reveal", async ({ request }) => {
    const { roomId, host, players } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
    await post(request, `/api/rooms/${roomId}/answer`, players[0].headers, { roundIndex: 0, text: "apple" });

    const first = await post(request, `/api/rooms/${roomId}/end-round`, host, { roundIndex: 0 });
    const second = await post(request, `/api/rooms/${roomId}/end-round`, host, { roundIndex: 0 });
    expect(first.status).toBe(200);
    expect((first.body as RoomView).phase).toBe("revealed");
    expect(second.status).toBe(200);
    const withoutClock = (v: unknown) => ({ ...(v as RoomView), serverNow: 0 });
    expect(withoutClock(second.body)).toEqual(withoutClock(first.body));
  });

  test("a fully answered round is revealed with every answer and no no-answer entry", async ({ request }) => {
    const { roomId, host, players } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
    for (const player of players) {
      await post(request, `/api/rooms/${roomId}/answer`, player.headers, { roundIndex: 0, text: "apple" });
    }
    const res = await post(request, `/api/rooms/${roomId}/end-round`, host, { roundIndex: 0 });
    expect(res.status).toBe(200);
    const view = res.body as RoomView;
    expect(view.reveal?.entries.map((e) => [e.name, e.answer])).toEqual([
      ["Avery", "apple"],
      ["Blake", "apple"],
    ]);
  });

  test("an answer stored before the end is in the reveal, and a later submit is round_closed", async ({ request }) => {
    const { roomId, host, players } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
    await post(request, `/api/rooms/${roomId}/answer`, players[0].headers, { roundIndex: 0, text: "apple" });
    const ended = await post(request, `/api/rooms/${roomId}/end-round`, host, { roundIndex: 0 });
    const entries = (ended.body as RoomView).reveal?.entries ?? [];
    expect(entries.map((e) => [e.name, e.answer, e.schooled])).toEqual([
      ["Avery", "apple", false],
      ["Blake", null, true],
    ]);

    const late = await post(request, `/api/rooms/${roomId}/answer`, players[1].headers, { roundIndex: 0, text: "apple" });
    expect(late.status).toBe(409);
    expect(late.code).toBe("round_closed");
  });

  test("the lobby, a later round, an earlier round, and an ended game are stale_state",async ({ request }) => {
    const { roomId, hostToken } = await createRoom(request, { prompts: PROMPTS });
    const host = bearer("host", hostToken);
    await joinPlayer(request, roomId, "Avery");
    await joinPlayer(request, roomId, "Blake");
    const endRound = (roundIndex: number) => post(request, `/api/rooms/${roomId}/end-round`, host, { roundIndex });

    const inLobby = await endRound(0);
    expect([inLobby.status, inLobby.code]).toEqual([409, "stale_state"]);

    await advanceFromLobby(request, roomId, host);
    const later = await endRound(1);
    expect([later.status, later.code]).toEqual([409, "stale_state"]);
    expect((await stateOf(request, roomId, host)).phase).toBe("answering");

    expect((await endRound(0)).status).toBe(200);
    const advanced = await post(request, `/api/rooms/${roomId}/advance`, host, {
      from: { phase: "revealed", roundIndex: 0 },
    });
    expect(advanced.status).toBe(200);
    const earlier = await endRound(0);
    expect([earlier.status, earlier.code]).toEqual([409, "stale_state"]);
    const view = await stateOf(request, roomId, host);
    expect([view.phase, view.round?.index]).toEqual(["answering", 1]);

    const finished = await post(request, `/api/rooms/${roomId}/end`, host, { from: { phase: "answering", roundIndex: 1 } });
    expect(finished.status).toBe(200);
    const afterEnd = await endRound(1);
    expect([afterEnd.status, afterEnd.code]).toEqual([409, "stale_state"]);
  });
});

async function openAsHost(page: Page, roomId: string, hostToken: string) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify({ role: "host", token: hostToken })],
  );
  await page.goto(`/r/${roomId}`);
}

test("the host's answering controls read Skip prompt, Pencils down, End game, even on the last prompt", async ({ page, request }) => {
  const { roomId, hostToken } = await startRound(request, { prompts: PROMPTS.slice(0, 1) }, ["Avery", "Blake"]);
  await openAsHost(page, roomId, hostToken);

  const names = ["Skip prompt", "Pencils down", "End game"];
  const buttons = page.getByRole("button").filter({ hasText: new RegExp(`^(${names.join("|")})$`) });
  await expect(buttons).toHaveText(names);
});

test("Pencils down and End game confirmations stay open together, each Never mind closes only its own, Escape refocuses the trigger", async ({
  page,
  request,
}) => {
  const { roomId, hostToken } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
  await openAsHost(page, roomId, hostToken);

  const pencils = page.getByRole("button", { name: "Pencils down", exact: true });
  await pencils.click();
  const yesPencils = page.getByRole("button", { name: "Yes, pencils down", exact: true });
  await expect(yesPencils).toBeVisible();
  await page.getByRole("button", { name: "End game", exact: true }).click();
  const yesEnd = page.getByRole("button", { name: "Yes, end it", exact: true });
  await expect(yesEnd).toBeVisible();
  await expect(yesPencils).toBeVisible();

  await page.getByRole("button", { name: "Never mind" }).last().click();
  await expect(yesEnd).toHaveCount(0);
  await expect(yesPencils).toBeVisible();

  await yesPencils.focus();
  await page.keyboard.press("Escape");
  await expect(yesPencils).toHaveCount(0);
  await expect(pencils).toBeFocused();
});
