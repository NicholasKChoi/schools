import { expect, test, type APIRequestContext } from "@playwright/test";
import type { RoomView } from "../src/lib/game/types";
import { PASSWORD, bearer, createRoom, joinPlayer } from "./helpers";

async function lobbyWithRemovedBob(request: APIRequestContext) {
  const { roomId, hostToken } = await createRoom(request, { prompts: [{ text: "Name a character", answers: [{ text: "Goku" }] }] });
  const host = bearer("host", hostToken);
  await joinPlayer(request, roomId, "Ann");
  const bob = await joinPlayer(request, roomId, "Bob");
  const removed = await request.post(`/api/rooms/${roomId}/remove`, { headers: host, data: { playerId: bob.playerId } });
  expect(removed.status()).toBe(200);
  const join = (name: string) => request.post(`/api/rooms/${roomId}/join`, { data: { password: PASSWORD, name } });
  const state = async (headers: { authorization: string }) => request.get(`/api/rooms/${roomId}/state`, { headers });
  return { roomId, host, bob, join, state };
}

test.describe("a removed player's name over the API", () => {
  test("a removed player's name joins as a new player and the removed token stays removed", async ({ request }) => {
    const room = await lobbyWithRemovedBob(request);

    const joined = await room.join("  bOB ");
    expect(joined.status()).toBe(201);

    const view = (await (await room.state(room.host)).json()) as RoomView;
    expect(view.players.map((p) => p.name)).toEqual(["Ann", "bOB"]);

    const stale = await room.state(room.bob.headers);
    expect(stale.status()).toBe(403);
    expect(((await stale.json()) as { error: { code: string } }).error.code).toBe("player_removed");
  });

  test("the removed name goes to the first new join only", async ({ request }) => {
    const room = await lobbyWithRemovedBob(request);

    expect((await room.join("Bob")).status()).toBe(201);
    const second = await room.join("bob");
    expect(second.status()).toBe(409);
    expect(((await second.json()) as { error: { code: string } }).error.code).toBe("name_taken");
  });

  test("a name held by a player who was not removed is still taken", async ({ request }) => {
    const room = await lobbyWithRemovedBob(request);

    const res = await room.join("ann");
    expect(res.status()).toBe(409);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("name_taken");
  });
});
