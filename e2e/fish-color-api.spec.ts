import { expect, test, type APIRequestContext } from "@playwright/test";
import type { RoomView } from "../src/lib/game/types";
import { bearer, createRoom, joinPlayer, type AuthHeaders } from "./helpers";

const NAMES = ["Ann", "Ben", "Cy", "Di", "Ed", "Flo"];

async function lobbyRoom(request: APIRequestContext) {
  const { roomId, hostToken } = await createRoom(request, { prompts: [{ text: "Name a character", answers: [{ text: "Goku" }] }] });
  const host = bearer("host", hostToken);
  const stateOf = async (headers: AuthHeaders) => {
    const res = await request.get(`/api/rooms/${roomId}/state`, { headers });
    expect(res.status()).toBe(200);
    return (await res.json()) as RoomView;
  };
  const colorsByName = async () => Object.fromEntries((await stateOf(host)).players.map((p) => [p.name, p.color]));
  return { roomId, host, stateOf, colorsByName };
}

test.describe("fish color over the API", () => {
  test("joins in sequence get colors 0 to 4 and the sixth wraps to 0", async ({ request }) => {
    const room = await lobbyRoom(request);
    for (const name of NAMES) await joinPlayer(request, room.roomId, name);

    const { players } = await room.stateOf(room.host);
    expect(players.map((p) => p.name)).toEqual(NAMES);
    expect(players.map((p) => p.color)).toEqual([0, 1, 2, 3, 4, 0]);
  });

  test("a removed player's slot is not reused and the others keep their color", async ({ request }) => {
    const room = await lobbyRoom(request);
    await joinPlayer(request, room.roomId, "Ann");
    const ben = await joinPlayer(request, room.roomId, "Ben");
    await joinPlayer(request, room.roomId, "Cy");
    expect(await room.colorsByName()).toEqual({ Ann: 0, Ben: 1, Cy: 2 });

    const removed = await request.post(`/api/rooms/${room.roomId}/remove`, {
      headers: room.host,
      data: { playerId: ben.playerId },
    });
    expect(removed.status()).toBe(200);
    expect(await room.colorsByName()).toEqual({ Ann: 0, Cy: 2 });

    await joinPlayer(request, room.roomId, "Di");
    expect(await room.colorsByName()).toEqual({ Ann: 0, Cy: 2, Di: 3 });
  });
});
