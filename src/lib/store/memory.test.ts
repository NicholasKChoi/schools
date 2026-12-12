// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { PlayerRecord, RoomDoc, RoundReveal } from "@/lib/game/types";
import { createMemoryRoomStore } from "./memory";
import { runRoomStoreContract } from "./room-store.contract";
import type { RoomStore } from "./types";

runRoomStoreContract(() => createMemoryRoomStore());

const T = 1_000_000;
const roomId = "k3m7pq2xya";
const prompts = [{ text: "A fruit", answers: [{ text: "apple" }] }];
const player: PlayerRecord = {
  playerId: "abcdefghjkmn",
  name: "Bob",
  nameKey: "bob",
  joinedAt: T,
  tokenHash: "token-hash",
};
const reveal: RoundReveal = {
  roundIndex: 0,
  entries: [
    {
      playerId: player.playerId,
      name: "Bob",
      answer: "apple",
      group: 0,
      schooled: false,
    },
  ],
};

function makeDoc(expiresAt: number): RoomDoc {
  return {
    roomId,
    version: 1,
    createdAt: T,
    expiresAt,
    passwordHash: "scrypt$c2FsdA==$aGFzaA==",
    hostTokenHash: "host-token-hash",
    timerSeconds: 60,
    promptCount: 1,
    phase: "lobby",
    round: null,
  };
}

function fakeClockStore() {
  const clock = { now: T };
  return { clock, store: createMemoryRoomStore(() => clock.now) };
}

async function expectRoomEmptyOnRecreate(store: RoomStore, expiresAt: number) {
  const doc = makeDoc(expiresAt);
  expect(await store.createRoom(doc, prompts)).toBe("ok");
  expect(await store.getRoom(roomId)).toEqual(doc);
  expect(await store.listPlayers(roomId)).toEqual([]);
  expect(await store.listAnswers(roomId, 0)).toEqual({});
  expect(await store.getReveal(roomId, 0)).toBeNull();
  expect(
    await store.submitAnswer(roomId, 0, player.playerId, "pear", expiresAt),
  ).toBe("ok");
}

describe("createMemoryRoomStore expiry", () => {
  it("keeps a room while now equals expiresAt and drops it one ms later", async () => {
    const { clock, store } = fakeClockStore();
    const doc = makeDoc(T + 1000);
    expect(await store.createRoom(doc, prompts)).toBe("ok");
    clock.now = T + 1000;
    expect(await store.getRoom(roomId)).toEqual(doc);
    clock.now = T + 1001;
    expect(await store.getRoom(roomId)).toBeNull();
  });

  it("drops every data kind of an expired room", async () => {
    const { clock, store } = fakeClockStore();
    const expiresAt = T + 1000;
    expect(await store.createRoom(makeDoc(expiresAt), prompts)).toBe("ok");
    expect(await store.addPlayer(roomId, player, 50, expiresAt, [])).toBe("ok");
    expect(
      await store.submitAnswer(roomId, 0, player.playerId, "apple", expiresAt),
    ).toBe("ok");
    await store.closeRound(roomId, 0, expiresAt);
    expect(await store.putReveal(roomId, reveal, expiresAt)).toEqual(reveal);
    expect(await store.submitAnswer(roomId, 0, "other", "x", expiresAt)).toBe(
      "round_closed",
    );
    expect(await store.listPlayers(roomId)).toEqual([player]);

    clock.now = expiresAt + 1;
    await expectRoomEmptyOnRecreate(store, clock.now + 1000);
  });

  it.each<[string, (store: RoomStore, clock: { now: number }) => Promise<void>]>([
    ["never created", async () => {}],
    [
      "expired",
      async (store, clock) => {
        expect(await store.createRoom(makeDoc(T + 1000), prompts)).toBe("ok");
        clock.now = T + 1001;
      },
    ],
  ])(
    "accepts writes to a room that was %s and stores nothing",
    async (_name, setup) => {
      const { clock, store } = fakeClockStore();
      await setup(store, clock);
      const expiresAt = clock.now + 1000;
      expect(await store.addPlayer(roomId, player, 50, expiresAt, [])).toBe("ok");
      expect(
        await store.submitAnswer(roomId, 0, player.playerId, "apple", expiresAt),
      ).toBe("ok");
      expect(await store.closeRound(roomId, 0, expiresAt)).toBeUndefined();
      expect(await store.putReveal(roomId, reveal, expiresAt)).toEqual(reveal);

      await expectRoomEmptyOnRecreate(store, expiresAt);
    },
  );

  it("ignores the expiresAt passed to addPlayer", async () => {
    const { store } = fakeClockStore();
    expect(await store.createRoom(makeDoc(T + 1000), prompts)).toBe("ok");
    expect(await store.addPlayer(roomId, player, 50, T - 1000, [])).toBe("ok");
    expect(await store.listPlayers(roomId)).toEqual([player]);
  });

  it("uses the real clock when no now is given", async () => {
    const store = createMemoryRoomStore();
    expect(await store.createRoom(makeDoc(Date.now() - 1000), prompts)).toBe(
      "ok",
    );
    expect(await store.getRoom(roomId)).toBeNull();
  });
});

describe("createMemoryRoomStore instances", () => {
  it("share nothing", async () => {
    const a = createMemoryRoomStore();
    const b = createMemoryRoomStore();
    // An id no other test uses, so an id registry shared by all stores fails only the last check.
    const doc = { ...makeDoc(Date.now() + 60_000), roomId: "sharedn7th" };
    expect(await a.createRoom(doc, prompts)).toBe("ok");
    expect(await b.getRoom(doc.roomId)).toBeNull();
    expect(await b.createRoom(doc, prompts)).toBe("ok");
  });
});
