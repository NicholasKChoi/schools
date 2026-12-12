import { beforeEach, describe, expect, it } from "vitest";
import { ROOM_TTL_SECONDS } from "@/lib/game/limits";
import type {
  PlayerRecord,
  Prompt,
  RoomDoc,
  RoundReveal,
} from "@/lib/game/types";
import type { RoomStore } from "./types";

const newRoomId = () => `room-${crypto.randomUUID()}`;
const liveExpiresAt = () => Date.now() + ROOM_TTL_SECONDS * 1000;
const pastExpiresAt = () => Date.now() - 1000;

function makeDoc(roomId: string, overrides: Partial<RoomDoc> = {}): RoomDoc {
  return {
    roomId,
    version: 1,
    createdAt: Date.now(),
    expiresAt: liveExpiresAt(),
    passwordHash: "scrypt$c2FsdA==$aGFzaA==",
    hostTokenHash: "host-token-hash",
    timerSeconds: 60,
    promptCount: 2,
    phase: "lobby",
    round: null,
    ...overrides,
  };
}

function nextDoc(doc: RoomDoc, overrides: Partial<RoomDoc> = {}): RoomDoc {
  return { ...doc, version: doc.version + 1, ...overrides };
}

function makePrompts(label: string): Prompt[] {
  return [
    { text: `${label} prompt 0`, answers: [{ text: `${label} answer` }] },
    { text: `${label} prompt 1`, answers: [] },
  ];
}

function makePlayer(
  playerId: string,
  overrides: Partial<PlayerRecord> = {},
): PlayerRecord {
  return {
    playerId,
    name: playerId,
    nameKey: playerId,
    joinedAt: 1000,
    tokenHash: `token-hash-${playerId}`,
    ...overrides,
  };
}

function makeReveal(roundIndex: number, answer: string): RoundReveal {
  return {
    roundIndex,
    entries: [
      { playerId: "p1", name: "P1", answer, group: 0, schooled: false },
      { playerId: "p2", name: "P2", answer: null, group: null, schooled: false },
    ],
  };
}

export function runRoomStoreContract(makeStore: () => RoomStore): void {
  describe("RoomStore contract", () => {
    let store: RoomStore;

    beforeEach(() => {
      store = makeStore();
    });

    async function createdRoom(overrides: Partial<RoomDoc> = {}) {
      const doc = makeDoc(newRoomId(), overrides);
      const prompts = makePrompts("first");
      expect(await store.createRoom(doc, prompts)).toBe("ok");
      return { roomId: doc.roomId, doc, prompts };
    }

    const add = (
      roomId: string,
      p: PlayerRecord,
      maxPlayers = 50,
      removedIds: string[] = [],
    ) => store.addPlayer(roomId, p, maxPlayers, liveExpiresAt(), removedIds);
    const submit = (roomId: string, round: number, playerId: string, text: string) =>
      store.submitAnswer(roomId, round, playerId, text, liveExpiresAt());
    const put = (roomId: string, reveal: RoundReveal) =>
      store.putReveal(roomId, reveal, liveExpiresAt());

    describe("createRoom", () => {
      it("stores a new room's doc and prompts", async () => {
        const { roomId, doc, prompts } = await createdRoom();
        expect(await store.getRoom(roomId)).toEqual(doc);
        expect(await store.getPrompt(roomId, 0)).toEqual(prompts[0]);
        expect(await store.getPrompt(roomId, 1)).toEqual(prompts[1]);
      });

      it("returns id_taken for a live id and keeps the first room", async () => {
        const { roomId, doc, prompts } = await createdRoom();
        const second = makeDoc(roomId, { timerSeconds: 30, promptCount: 1 });
        expect(await store.createRoom(second, makePrompts("second"))).toBe(
          "id_taken",
        );
        expect(await store.getRoom(roomId)).toEqual(doc);
        expect(await store.getPrompt(roomId, 0)).toEqual(prompts[0]);
      });

      it("lets exactly one of two concurrent creates of one id win", async () => {
        const roomId = newRoomId();
        const results = await Promise.all([
          store.createRoom(makeDoc(roomId), makePrompts("a")),
          store.createRoom(makeDoc(roomId), makePrompts("b")),
        ]);
        expect(results.sort()).toEqual(["id_taken", "ok"]);
      });

      it("returns null for an unknown room or prompt index", async () => {
        const { roomId } = await createdRoom();
        expect(await store.getRoom(newRoomId())).toBeNull();
        expect(await store.getPrompt(newRoomId(), 0)).toBeNull();
        expect(await store.getPrompt(roomId, 2)).toBeNull();
      });
    });

    describe("swapRoom", () => {
      it("writes next when the version matches", async () => {
        const { roomId, doc } = await createdRoom();
        const next = nextDoc(doc, { phase: "ended" });
        expect(await store.swapRoom(roomId, 1, next)).toBe(true);
        expect(await store.getRoom(roomId)).toEqual(next);
      });

      it.each([
        ["behind", 0],
        ["ahead", 2],
      ])(
        "returns false and writes nothing when expectedVersion is %s",
        async (_name, expectedVersion) => {
          const { roomId, doc } = await createdRoom();
          const next = makeDoc(roomId, {
            version: expectedVersion + 1,
            phase: "ended",
          });
          expect(await store.swapRoom(roomId, expectedVersion, next)).toBe(
            false,
          );
          expect(await store.getRoom(roomId)).toEqual(doc);
        },
      );

      it("returns false for a room that was never created and does not create it", async () => {
        const roomId = newRoomId();
        expect(
          await store.swapRoom(roomId, 1, makeDoc(roomId, { version: 2 })),
        ).toBe(false);
        expect(await store.getRoom(roomId)).toBeNull();
      });

      it.each([
        ["equal to expectedVersion", 1],
        ["expectedVersion + 2", 3],
      ])(
        "throws and writes nothing when next.version is %s",
        async (_name, version) => {
          const { roomId, doc } = await createdRoom();
          const next = nextDoc(doc, { version, phase: "ended" });
          await expect(store.swapRoom(roomId, 1, next)).rejects.toThrow(Error);
          expect(await store.getRoom(roomId)).toEqual(doc);
        },
      );

      it("lets exactly one of two concurrent swaps from one version win", async () => {
        const { roomId, doc } = await createdRoom();
        const a = nextDoc(doc, { timerSeconds: 30 });
        const b = nextDoc(doc, { timerSeconds: 90 });
        const results = await Promise.all([
          store.swapRoom(roomId, 1, a),
          store.swapRoom(roomId, 1, b),
        ]);
        expect(results.filter(Boolean)).toHaveLength(1);
        expect(await store.getRoom(roomId)).toEqual(results[0] ? a : b);
      });

      it("accepts a chain of swaps each from the version the previous wrote", async () => {
        const { roomId, doc } = await createdRoom();
        let current = doc;
        for (const timerSeconds of [30, 45, 90]) {
          const next = nextDoc(current, { timerSeconds });
          expect(await store.swapRoom(roomId, current.version, next)).toBe(true);
          current = next;
        }
        expect(await store.getRoom(roomId)).toEqual(current);
      });

      it("keeps the room's expiry when next.expiresAt differs", async () => {
        const { roomId, doc } = await createdRoom();
        const next = nextDoc(doc, { expiresAt: pastExpiresAt() });
        expect(await store.swapRoom(roomId, 1, next)).toBe(true);
        expect(await store.getRoom(roomId)).toEqual(next);
      });
    });

    describe("addPlayer", () => {
      it("lists no players before the first join or for an unknown room", async () => {
        const { roomId } = await createdRoom();
        expect(await store.listPlayers(roomId)).toEqual([]);
        expect(await store.listPlayers(newRoomId())).toEqual([]);
      });

      it("lists players by joinedAt, not insertion order", async () => {
        const { roomId } = await createdRoom();
        const late = makePlayer("late", { joinedAt: 300 });
        const early = makePlayer("early", { joinedAt: 100 });
        const middle = makePlayer("middle", { joinedAt: 200 });
        for (const p of [late, early, middle]) expect(await add(roomId, p)).toBe("ok");
        expect(await store.listPlayers(roomId)).toEqual([early, middle, late]);
      });

      it("lists players with an equal joinedAt by playerId", async () => {
        const { roomId } = await createdRoom();
        const b = makePlayer("bbb", { joinedAt: 100 });
        const a = makePlayer("aaa", { joinedAt: 100 });
        for (const p of [b, a]) expect(await add(roomId, p)).toBe("ok");
        expect(await store.listPlayers(roomId)).toEqual([a, b]);
      });

      it("returns room_full once maxPlayers players have joined", async () => {
        const { roomId } = await createdRoom();
        for (const id of ["p1", "p2", "p3"]) {
          expect(await add(roomId, makePlayer(id), 3)).toBe("ok");
        }
        expect(await store.listPlayers(roomId)).toHaveLength(3);
        expect(await add(roomId, makePlayer("p4"), 3)).toBe("room_full");
        expect(await store.listPlayers(roomId)).toHaveLength(3);
      });

      it.each([
        ["the same name", "bob"],
        ["a different-case name", "BOB"],
      ])("returns name_taken for a used nameKey with %s", async (_name, name) => {
        const { roomId } = await createdRoom();
        const first = makePlayer("p1", { name: "bob", nameKey: "bob" });
        expect(await add(roomId, first)).toBe("ok");
        expect(await add(roomId, makePlayer("p2", { name, nameKey: "bob" }))).toBe(
          "name_taken",
        );
        expect(await store.listPlayers(roomId)).toEqual([first]);
      });

      it("returns id_taken for a used playerId and leaves the new nameKey free", async () => {
        const { roomId } = await createdRoom();
        const first = makePlayer("p1", { nameKey: "ann" });
        expect(await add(roomId, first)).toBe("ok");
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }))).toBe(
          "id_taken",
        );
        expect(await add(roomId, makePlayer("p2", { nameKey: "bob" }))).toBe("ok");
      });

      it("returns room_full before name_taken", async () => {
        const { roomId } = await createdRoom();
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }), 1)).toBe(
          "ok",
        );
        expect(await add(roomId, makePlayer("p2", { nameKey: "bob" }), 1)).toBe(
          "room_full",
        );
      });

      it("returns name_taken before id_taken", async () => {
        const { roomId } = await createdRoom();
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }))).toBe("ok");
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }))).toBe(
          "name_taken",
        );
      });

      it("lets a new player take the nameKey of a removed player", async () => {
        const { roomId } = await createdRoom();
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }))).toBe("ok");
        expect(await add(roomId, makePlayer("p2", { nameKey: "bob" }))).toBe("name_taken");
        expect(await add(roomId, makePlayer("p2", { nameKey: "bob" }), 50, ["p1"])).toBe("ok");
      });

      it("returns name_taken when the holder is not in the removed list but another id is", async () => {
        const { roomId } = await createdRoom();
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }))).toBe("ok");
        expect(await add(roomId, makePlayer("p2", { nameKey: "ann" }))).toBe("ok");
        expect(await add(roomId, makePlayer("p3", { nameKey: "bob" }), 50, ["p2"])).toBe(
          "name_taken",
        );
      });

      it("gives the nameKey to the new player, and keeps the removed record listed", async () => {
        const { roomId } = await createdRoom();
        const old = makePlayer("p1", { nameKey: "bob", joinedAt: 100 });
        const next = makePlayer("p2", { nameKey: "bob", joinedAt: 200 });
        expect(await add(roomId, old)).toBe("ok");
        expect(await add(roomId, next, 50, ["p1"])).toBe("ok");
        expect(await add(roomId, makePlayer("p3", { nameKey: "bob" }), 50, ["p1"])).toBe(
          "name_taken",
        );
        expect(await store.listPlayers(roomId)).toEqual([old, next]);
      });

      it("counts a removed record toward maxPlayers", async () => {
        const { roomId } = await createdRoom();
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }), 1)).toBe("ok");
        expect(await add(roomId, makePlayer("p2", { nameKey: "bob" }), 1, ["p1"])).toBe(
          "room_full",
        );
      });

      it("returns id_taken for a removed holder's own id, after the removed name check", async () => {
        const { roomId } = await createdRoom();
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }))).toBe("ok");
        expect(await add(roomId, makePlayer("p1", { nameKey: "bob" }), 50, ["p1"])).toBe(
          "id_taken",
        );
      });

      it("lets exactly one of two concurrent joins with one nameKey win", async () => {
        const { roomId } = await createdRoom();
        const results = await Promise.all([
          add(roomId, makePlayer("p1", { nameKey: "bob" })),
          add(roomId, makePlayer("p2", { nameKey: "bob" })),
        ]);
        expect(results.sort()).toEqual(["name_taken", "ok"]);
      });

      it("admits exactly maxPlayers of three concurrent joins", async () => {
        const { roomId } = await createdRoom();
        const results = await Promise.all(
          ["p1", "p2", "p3"].map((id) => add(roomId, makePlayer(id), 2)),
        );
        expect(results.sort()).toEqual(["ok", "ok", "room_full"]);
      });
    });

    describe("answers", () => {
      it("stores the first answer", async () => {
        const { roomId } = await createdRoom();
        expect(await submit(roomId, 0, "p1", "cat")).toBe("ok");
        expect(await store.listAnswers(roomId, 0)).toEqual({ p1: "cat" });
        expect(await store.listAnsweredIds(roomId, 0)).toEqual(["p1"]);
      });

      it("keeps the first answer of a player for a round", async () => {
        const { roomId } = await createdRoom();
        expect(await submit(roomId, 0, "p1", "cat")).toBe("ok");
        expect(await submit(roomId, 0, "p1", "dog")).toBe("already_answered");
        expect(await store.listAnswers(roomId, 0)).toEqual({ p1: "cat" });
      });

      it("lets exactly one of two concurrent submits by one player win", async () => {
        const { roomId } = await createdRoom();
        const results = await Promise.all([
          submit(roomId, 0, "p1", "cat"),
          submit(roomId, 0, "p1", "dog"),
        ]);
        expect([...results].sort()).toEqual(["already_answered", "ok"]);
        const winner = results[0] === "ok" ? "cat" : "dog";
        expect(await store.listAnswers(roomId, 0)).toEqual({ p1: winner });
      });

      it("keeps answers of different rounds and players apart", async () => {
        const { roomId } = await createdRoom();
        expect(await submit(roomId, 0, "p1", "cat")).toBe("ok");
        expect(await submit(roomId, 0, "p2", "dog")).toBe("ok");
        expect(await submit(roomId, 1, "p1", "eel")).toBe("ok");
        expect(await store.listAnswers(roomId, 0)).toEqual({ p1: "cat", p2: "dog" });
        expect(await store.listAnswers(roomId, 1)).toEqual({ p1: "eel" });
      });

      it("refuses answers after closeRound and keeps earlier ones", async () => {
        const { roomId } = await createdRoom();
        expect(await submit(roomId, 0, "p1", "cat")).toBe("ok");
        await store.closeRound(roomId, 0, liveExpiresAt());
        expect(await submit(roomId, 0, "p2", "dog")).toBe("round_closed");
        expect(await store.listAnswers(roomId, 0)).toEqual({ p1: "cat" });
      });

      it("allows closeRound twice", async () => {
        const { roomId } = await createdRoom();
        await store.closeRound(roomId, 0, liveExpiresAt());
        await expect(
          store.closeRound(roomId, 0, liveExpiresAt()),
        ).resolves.toBeUndefined();
      });

      it("returns empty answers for a round with none", async () => {
        const { roomId } = await createdRoom();
        expect(await store.listAnsweredIds(roomId, 0)).toEqual([]);
        expect(await store.listAnswers(roomId, 0)).toEqual({});
      });

      it("closes only the round named", async () => {
        const { roomId } = await createdRoom();
        await store.closeRound(roomId, 0, liveExpiresAt());
        expect(await submit(roomId, 1, "p1", "cat")).toBe("ok");
      });
    });

    describe("reveals", () => {
      it("stores the first reveal", async () => {
        const { roomId } = await createdRoom();
        const reveal = makeReveal(0, "cat");
        expect(await store.getReveal(roomId, 0)).toBeNull();
        expect(await put(roomId, reveal)).toEqual(reveal);
        expect(await store.getReveal(roomId, 0)).toEqual(reveal);
      });

      it("keeps the first reveal of a round", async () => {
        const { roomId } = await createdRoom();
        const first = makeReveal(0, "cat");
        expect(await put(roomId, first)).toEqual(first);
        expect(await put(roomId, makeReveal(0, "dog"))).toEqual(first);
        expect(await store.getReveal(roomId, 0)).toEqual(first);
      });

      it("returns one stored reveal to two concurrent writers", async () => {
        const { roomId } = await createdRoom();
        const [a, b] = await Promise.all([
          put(roomId, makeReveal(0, "cat")),
          put(roomId, makeReveal(0, "dog")),
        ]);
        expect(a).toEqual(b);
        expect(await store.getReveal(roomId, 0)).toEqual(a);
      });

      it("keeps reveals of different rounds apart", async () => {
        const { roomId } = await createdRoom();
        const r0 = makeReveal(0, "cat");
        const r1 = makeReveal(1, "dog");
        expect(await put(roomId, r0)).toEqual(r0);
        expect(await put(roomId, r1)).toEqual(r1);
        expect(await store.getReveal(roomId, 0)).toEqual(r0);
        expect(await store.getReveal(roomId, 1)).toEqual(r1);
      });
    });

    describe("copies", () => {
      type Row = (
        store: RoomStore,
        roomId: string,
        doc: RoomDoc,
      ) => Promise<{ actual: unknown; expected: unknown }>;

      it.each<[string, Row]>([
        [
          "a doc getRoom returned",
          async (s, roomId, doc) => {
            const expected = structuredClone(doc);
            (await s.getRoom(roomId))!.phase = "ended";
            return { actual: await s.getRoom(roomId), expected };
          },
        ],
        [
          "the doc passed to createRoom",
          async (s, roomId, doc) => {
            const expected = structuredClone(doc);
            doc.phase = "ended";
            return { actual: await s.getRoom(roomId), expected };
          },
        ],
        [
          "the doc passed to swapRoom",
          async (s, roomId, doc) => {
            const next = nextDoc(doc);
            expect(await s.swapRoom(roomId, 1, next)).toBe(true);
            const expected = structuredClone(next);
            next.phase = "ended";
            return { actual: await s.getRoom(roomId), expected };
          },
        ],
        [
          "a prompt getPrompt returned",
          async (s, roomId) => {
            (await s.getPrompt(roomId, 0))!.answers.push({ text: "x" });
            return {
              actual: await s.getPrompt(roomId, 0),
              expected: makePrompts("first")[0],
            };
          },
        ],
        [
          "a player listPlayers returned",
          async (s, roomId) => {
            const player = makePlayer("p1");
            expect(await s.addPlayer(roomId, player, 50, liveExpiresAt(), [])).toBe("ok");
            (await s.listPlayers(roomId))[0].name = "changed";
            return { actual: await s.listPlayers(roomId), expected: [makePlayer("p1")] };
          },
        ],
        [
          "the player passed to addPlayer",
          async (s, roomId) => {
            const player = makePlayer("p1");
            expect(await s.addPlayer(roomId, player, 50, liveExpiresAt(), [])).toBe("ok");
            player.name = "changed";
            return { actual: await s.listPlayers(roomId), expected: [makePlayer("p1")] };
          },
        ],
        [
          "an answers record listAnswers returned",
          async (s, roomId) => {
            expect(await s.submitAnswer(roomId, 0, "p1", "cat", liveExpiresAt())).toBe("ok");
            (await s.listAnswers(roomId, 0)).p1 = "dog";
            return { actual: await s.listAnswers(roomId, 0), expected: { p1: "cat" } };
          },
        ],
        [
          "a reveal putReveal returned",
          async (s, roomId) => {
            const returned = await s.putReveal(roomId, makeReveal(0, "cat"), liveExpiresAt());
            returned.entries[0].answer = "dog";
            return { actual: await s.getReveal(roomId, 0), expected: makeReveal(0, "cat") };
          },
        ],
        [
          "a reveal getReveal returned",
          async (s, roomId) => {
            await s.putReveal(roomId, makeReveal(0, "cat"), liveExpiresAt());
            (await s.getReveal(roomId, 0))!.entries[0].answer = "dog";
            return { actual: await s.getReveal(roomId, 0), expected: makeReveal(0, "cat") };
          },
        ],
        [
          "the reveal passed to putReveal",
          async (s, roomId) => {
            const reveal = makeReveal(0, "cat");
            await s.putReveal(roomId, reveal, liveExpiresAt());
            reveal.entries[0].answer = "dog";
            return { actual: await s.getReveal(roomId, 0), expected: makeReveal(0, "cat") };
          },
        ],
      ])("mutating %s does not change the store", async (_name, row) => {
        const { roomId, doc } = await createdRoom();
        const { actual, expected } = await row(store, roomId, doc);
        expect(actual).toEqual(expected);
      });

      it("mutating the prompts passed to createRoom does not change the store", async () => {
        const doc = makeDoc(newRoomId());
        const prompts = makePrompts("first");
        expect(await store.createRoom(doc, prompts)).toBe("ok");
        prompts[0].text = "changed";
        expect(await store.getPrompt(doc.roomId, 0)).toEqual(makePrompts("first")[0]);
      });
    });

    describe("expiry", () => {
      it("treats a room created with a past expiresAt as gone", async () => {
        const roomId = newRoomId();
        expect(
          await store.createRoom(
            makeDoc(roomId, { expiresAt: pastExpiresAt() }),
            makePrompts("old"),
          ),
        ).toBe("ok");
        expect(await store.getRoom(roomId)).toBeNull();
      });

      it("lets a past-expiry room id be created again with no old data", async () => {
        const roomId = newRoomId();
        const expired = makeDoc(roomId, { expiresAt: pastExpiresAt() });
        expect(await store.createRoom(expired, makePrompts("old"))).toBe("ok");
        await store.addPlayer(roomId, makePlayer("p1"), 50, pastExpiresAt(), []);
        const prompts = makePrompts("new");
        expect(await store.createRoom(makeDoc(roomId), prompts)).toBe("ok");
        expect(await store.listPlayers(roomId)).toEqual([]);
        expect(await store.getPrompt(roomId, 0)).toEqual(prompts[0]);
      });
    });
  });
}
