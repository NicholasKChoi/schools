import { expect, type APIRequestContext, type Page } from "@playwright/test";
import type { CreateRoomRequest } from "../src/lib/game/schemas";
import type { CreateRoomResponse, JoinRoomResponse } from "../src/lib/game/types";

export const PASSWORD = "e2e-password";
export const VIEWPORT_WIDTH = 375;

export type AuthHeaders = { authorization: string };
export type RoundPlayer = { name: string; playerId: string; token: string; headers: AuthHeaders };

export const bearer = (id: string, token: string): AuthHeaders => ({ authorization: `Bearer ${id}.${token}` });

export type RoomBody = Pick<CreateRoomRequest, "prompts"> & Partial<CreateRoomRequest>;

export const roomBody = (body: RoomBody): CreateRoomRequest => ({ password: PASSWORD, timerSeconds: 60, ...body });

export async function createRoom(request: APIRequestContext, body: RoomBody): Promise<CreateRoomResponse> {
  const created = await request.post("/api/rooms", { data: roomBody(body) });
  expect(created.status()).toBe(201);
  return (await created.json()) as CreateRoomResponse;
}

export async function joinPlayer(request: APIRequestContext, roomId: string, name: string): Promise<RoundPlayer> {
  const res = await request.post(`/api/rooms/${roomId}/join`, { data: { password: PASSWORD, name } });
  expect(res.status()).toBe(201);
  const { playerId, token } = (await res.json()) as JoinRoomResponse;
  return { name, playerId, token, headers: bearer(playerId, token) };
}

export async function advanceFromLobby(request: APIRequestContext, roomId: string, host: AuthHeaders) {
  const started = await request.post(`/api/rooms/${roomId}/advance`, {
    headers: host,
    data: { from: { phase: "lobby", roundIndex: null } },
  });
  expect(started.status()).toBe(200);
}

/** Creates a room, joins one API player per name in order, and advances out of the lobby. */
export async function startRound(request: APIRequestContext, body: RoomBody, names: string[]) {
  const { roomId, hostToken } = await createRoom(request, body);
  const host = bearer("host", hostToken);
  const players: RoundPlayer[] = [];
  for (const name of names) players.push(await joinPlayer(request, roomId, name));
  await advanceFromLobby(request, roomId, host);
  return { roomId, hostToken, host, players };
}

export async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(clientWidth).toBe(VIEWPORT_WIDTH);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

export async function expectFitsBothThemes(page: Page) {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expectNoHorizontalOverflow(page);
  }
  await page.emulateMedia({ colorScheme: "light" });
}

export async function expectStillUnderReducedMotion(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const running = await page.evaluate(() =>
    document.getAnimations().filter((animation) => animation.playState === "running").length,
  );
  expect(running).toBe(0);
}
