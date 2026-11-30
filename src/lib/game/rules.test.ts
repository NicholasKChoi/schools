// @vitest-environment node
import { describe, expect, it } from "vitest";
import { fallbackFishColor, type FishColor } from "./fish-color";
import { ROUND_GRACE_MS } from "./limits";
import { applyReview } from "./review";
import {
  buildRoomView,
  endEarly,
  endGame,
  lockDrinks,
  markRevealed,
  removeFromRoom,
  shouldCloseRound,
  skipRound,
  startRound,
  type ViewInput,
} from "./rules";
import type {
  GamePhase,
  MergeSuggestion,
  PlayerRecord,
  Prompt,
  RoomDoc,
  RoomView,
  RoundReveal,
  RoundReview,
  RoundState,
  Viewer,
} from "./types";

const player = (
  playerId: string,
  name: string,
  joinedAt: number,
  color?: FishColor,
): PlayerRecord => ({
  playerId,
  name,
  nameKey: `namekey-secret-${playerId}`,
  joinedAt,
  tokenHash: `tokenhash-secret-${playerId}`,
  ...(color === undefined ? {} : { color }),
});

const ann = player("pa", "Ann", 7_770_001, 0);
const bob = player("pb", "Bob", 7_770_002, 1);
const cy = player("pc", "Cy", 7_770_002, 2);
const dee = player("pd", "Dee", 7_770_003, 3);
// Unsorted, with a joinedAt tie (Bob, Cy) that only the playerId breaks.
const unsortedPlayers = [dee, cy, ann, bob];

const round = (over: Partial<RoundState> = {}): RoundState => ({
  index: 1,
  prompt: "Name a fruit",
  startedAt: 5_000,
  deadline: 65_000,
  playerIds: ["pa", "pb", "pc"],
  ...over,
});

const doc = (over: Partial<RoomDoc> = {}): RoomDoc => ({
  roomId: "abcdefghjk",
  version: 7,
  createdAt: 1_000,
  expiresAt: 86_401_000,
  passwordHash: "scrypt$passwordhash-secret$x",
  hostTokenHash: "hosttokenhash-secret",
  timerSeconds: 60,
  promptCount: 2,
  phase: "answering",
  round: round(),
  ...over,
});

const lobbyDoc = doc({ phase: "lobby", round: null });
const prompt: Prompt = {
  text: "Name a colour",
  answers: [{ text: "accepted-secret-red" }, { text: "accepted-secret-blue" }],
};

describe("startRound", () => {
  it("starts round 0 from the lobby", () => {
    const before = doc({ phase: "lobby", round: null, timerSeconds: 45 });
    const input = structuredClone(before);
    const players = [bob, ann];

    const next = startRound(input, players, prompt, 0, 10_000);

    const serialized = JSON.stringify(next);
    for (const accepted of prompt.answers) {
      expect(serialized).not.toContain(accepted.text);
    }
    expect(next.version).toBe(7);
    expect(next).toEqual({
      ...before,
      phase: "answering",
      review: null,
      round: {
        index: 0,
        prompt: "Name a colour",
        startedAt: 10_000,
        deadline: 55_000,
        playerIds: ["pa", "pb"],
      },
    });
    expect(input).toEqual(before);
    expect(players).toEqual([bob, ann]);
  });

  it("starts the next round from a reveal, dropping the previous prompt", () => {
    const before = doc({
      phase: "revealed",
      promptCount: 3,
      round: round({ index: 0, prompt: "previous-prompt-secret" }),
    });

    const next = startRound(before, [ann, bob, cy], prompt, 1, 90_000);

    expect(JSON.stringify(next)).not.toContain("previous-prompt-secret");
    expect(next.phase).toBe("answering");
    expect(next.round).toEqual({
      index: 1,
      prompt: "Name a colour",
      startedAt: 90_000,
      deadline: 150_000,
      playerIds: ["pa", "pb", "pc"],
    });
  });

  it("clears the previous round's review and keeps the locked drinks", () => {
    const before = doc({
      phase: "revealed",
      promptCount: 3,
      round: round({ index: 0 }),
      review: { roundIndex: 0, merges: [[0, 1]], rejected: ["pa"] },
      drinks: { pa: 2, pb: 1 },
    });

    const next = startRound(before, [ann, bob], prompt, 1, 0);

    expect(next.review).toBeNull();
    expect(next.drinks).toEqual({ pa: 2, pb: 1 });
  });

  it("puts round players in join order, then playerId, whatever the input order", () => {
    const next = startRound(lobbyDoc, unsortedPlayers, prompt, 0, 0);
    expect(next.round?.playerIds).toEqual(["pa", "pb", "pc", "pd"]);
  });

  it.each<[string, RoomDoc, number]>([
    ["index 1 from the lobby", lobbyDoc, 1],
    ["a skipped index from a reveal", doc({ phase: "revealed", promptCount: 5, round: round({ index: 0 }) }), 2],
    ["a repeated index from a reveal", doc({ phase: "revealed", promptCount: 5, round: round({ index: 0 }) }), 0],
    ["index equal to promptCount", doc({ phase: "revealed", promptCount: 2, round: round({ index: 1 }) }), 2],
    ["the next index from answering", doc({ phase: "answering", promptCount: 5, round: round({ index: 0 }) }), 1],
    ["index 0 from ended", doc({ phase: "ended", promptCount: 2, round: round({ index: 1 }) }), 0],
  ])("throws for %s", (_name, from, index) => {
    expect(() => startRound(from, [ann, bob], prompt, index, 0)).toThrow(/^startRound:/);
  });
});

describe("markRevealed and endGame", () => {
  it.each<[string, (d: RoomDoc) => RoomDoc, RoomDoc, GamePhase]>([
    ["markRevealed from answering", markRevealed, doc({ phase: "answering" }), "revealed"],
    ["endGame from the last reveal", endGame, doc({ phase: "revealed", promptCount: 2, round: round({ index: 1 }) }), "ended"],
  ])("%s", (_name, transition, before, phase) => {
    const input = structuredClone(before);

    const next = transition(input);

    expect(next).toEqual({ ...before, phase });
    expect(input).toEqual(before);
  });

  it.each<[string, (d: RoomDoc) => RoomDoc, RoomDoc]>([
    ["markRevealed from lobby", markRevealed, lobbyDoc],
    ["markRevealed from revealed", markRevealed, doc({ phase: "revealed" })],
    ["markRevealed from ended", markRevealed, doc({ phase: "ended", round: round({ index: 1 }) })],
    ["endGame from a reveal that is not the last", endGame, doc({ phase: "revealed", promptCount: 2, round: round({ index: 0 }) })],
    ["endGame from lobby", endGame, lobbyDoc],
    ["endGame from answering on the last round", endGame, doc({ phase: "answering", promptCount: 2, round: round({ index: 1 }) })],
    ["endGame from ended", endGame, doc({ phase: "ended", promptCount: 2, round: round({ index: 1 }) })],
  ])("%s throws", (_name, transition, from) => {
    expect(() => transition(from)).toThrow(Error);
  });
});

describe("skipRound", () => {
  const answeringDoc = (over: Partial<RoomDoc> = {}) =>
    doc({ promptCount: 3, round: round({ index: 1, prompt: "skipped-prompt-secret" }), drinks: { pa: 2 }, ...over });

  it("starts the next round from answering with the prompt, the clock, and the players given", () => {
    const before = answeringDoc({ timerSeconds: 30 });
    const input = structuredClone(before);

    const next = skipRound(input, [dee, bob, ann], prompt, 90_000);

    expect(JSON.stringify(next)).not.toContain("skipped-prompt-secret");
    expect(next).toEqual({
      ...before,
      phase: "answering",
      review: null,
      round: { index: 2, prompt: "Name a colour", startedAt: 90_000, deadline: 120_000, playerIds: ["pa", "pb", "pd"] },
    });
    expect(input).toEqual(before);
  });

  it("ends the game with the round discarded on the last prompt, reading no prompt", () => {
    const before = answeringDoc({ promptCount: 2 });

    const next = skipRound(before, [ann, bob], null, 90_000);

    expect(next).toEqual({ ...before, phase: "ended", round: { ...before.round, discarded: true } });
  });

  it.each<[string, RoomDoc]>([
    ["lobby", lobbyDoc],
    ["revealed", answeringDoc({ phase: "revealed" })],
    ["ended", answeringDoc({ phase: "ended" })],
  ])("throws from %s", (_name, from) => {
    expect(() => skipRound(from, [ann, bob], prompt, 0)).toThrow(/^skipRound:/);
  });

  it("throws when a next round has no prompt", () => {
    expect(() => skipRound(answeringDoc(), [ann], null, 0)).toThrow(/needs its prompt/);
  });
});

describe("endEarly", () => {
  const review = { roundIndex: 1, merges: [[0, 1]], rejected: ["pa"] };

  it.each<[string, RoomDoc, RoundState]>([
    ["from answering discards the round", doc({ drinks: { pa: 1 }, review: null }), { ...round(), discarded: true }],
    ["from revealed keeps the round and the review", doc({ phase: "revealed", drinks: { pa: 1 }, review }), round()],
  ])("%s", (_name, before, endedRound) => {
    const input = structuredClone(before);

    const next = endEarly(input);

    expect(next).toEqual({ ...before, phase: "ended", round: endedRound });
    expect(input).toEqual(before);
  });

  it("leaves discarded absent from revealed, not undefined-valued", () => {
    const next = endEarly(doc({ phase: "revealed" }));
    expect(next.round !== null && Object.hasOwn(next.round, "discarded")).toBe(false);
  });

  it.each<[string, RoomDoc]>([
    ["lobby", lobbyDoc],
    ["ended", doc({ phase: "ended" })],
  ])("throws from %s", (_name, from) => {
    expect(() => endEarly(from)).toThrow(/^endEarly:/);
  });
});

describe("lockDrinks", () => {
  // Round 1: Ann and Bob schooled together, Cy gave no answer, Dee was rejected, Eve stood alone.
  const roundOne: RoundReveal = {
    roundIndex: 1,
    entries: [
      { playerId: "pa", name: "Ann", answer: "kiwi", group: 0, schooled: true },
      { playerId: "pb", name: "Bob", answer: "Kiwi", group: 0, schooled: true },
      { playerId: "pe", name: "Eve", answer: "fig", group: 2, schooled: false },
      { playerId: "pc", name: "Cy", answer: null, group: null, schooled: true },
      { playerId: "pd", name: "Dee", answer: "plum", group: null, schooled: true, rejected: true },
    ],
  };
  const revealedDoc = (over: Partial<RoomDoc> = {}) => doc({ phase: "revealed", ...over });

  it.each<[string, RoomDoc, Record<string, number>]>([
    [
      "adds one drink per schooled entry, no-answer and rejected included, on top of locked drinks",
      revealedDoc({ drinks: { pa: 2, pe: 3, pz: 4 } }),
      { pa: 3, pb: 1, pc: 1, pd: 1, pe: 3, pz: 4 },
    ],
    ["starts from none when the drinks field is absent", revealedDoc(), { pa: 1, pb: 1, pc: 1, pd: 1 }],
    [
      "skips every removed player",
      revealedDoc({ removedPlayerIds: ["pb", "pd"], drinks: { pa: 1 } }),
      { pa: 2, pc: 1 },
    ],
  ])("%s", (_name, before, drinks) => {
    const input = structuredClone(before);

    const next = lockDrinks(input, roundOne);

    expect(next).toEqual({ ...before, drinks });
    expect(input).toEqual(before);
  });

  it.each<[string, RoomDoc, RoundReveal]>([
    ["answering", doc({ phase: "answering" }), roundOne],
    ["ended", doc({ phase: "ended" }), roundOne],
    ["a reveal for another round", revealedDoc(), { ...roundOne, roundIndex: 0 }],
  ])("throws for %s", (_name, from, given) => {
    expect(() => lockDrinks(from, given)).toThrow(/^lockDrinks:/);
  });
});

describe("removeFromRoom", () => {
  it.each<[string, RoomDoc, string[], string[] | null]>([
    ["answering drops the player from the round", doc(), ["pb"], ["pa", "pc"]],
    ["answering keeps earlier removals", doc({ removedPlayerIds: ["pd"] }), ["pd", "pb"], ["pa", "pc"]],
    ["revealed leaves the round", doc({ phase: "revealed" }), ["pb"], ["pa", "pb", "pc"]],
    ["lobby has no round", doc({ phase: "lobby", round: null }), ["pb"], null],
  ])("%s", (_name, before, removed, roundIds) => {
    const input = structuredClone(before);

    const next = removeFromRoom(input, "pb");

    const expectedRound = before.round && roundIds && { ...before.round, playerIds: roundIds };
    expect(next).toEqual({ ...before, removedPlayerIds: removed, round: expectedRound });
    expect(input).toEqual(before);
  });
});

describe("shouldCloseRound", () => {
  const closeAt = round().deadline + ROUND_GRACE_MS;

  it.each<[string, RoomDoc, number, number, boolean]>([
    ["one answer short before the grace ends", doc(), 2, closeAt - 1, false],
    ["every round player answered before the deadline (the host is never counted)", doc(), 3, 0, true],
    ["deadline plus grace exactly, no answers", doc(), 0, closeAt, true],
    ["one ms before deadline plus grace, no answers", doc(), 0, closeAt - 1, false],
    ["lobby", lobbyDoc, 3, closeAt, false],
    ["revealed", doc({ phase: "revealed" }), 3, closeAt, false],
    ["ended", doc({ phase: "ended" }), 3, closeAt, false],
  ])("%s", (_name, d, answeredCount, now, expected) => {
    expect(shouldCloseRound(d, answeredCount, now)).toBe(expected);
  });
});

// Reveal order differs from round.playerIds order; Bob gave no answer.
const reveal: RoundReveal = {
  roundIndex: 1,
  entries: [
    { playerId: "pc", name: "Cy", answer: "apple", group: 0, schooled: true },
    { playerId: "pa", name: "Ann", answer: "Apple", group: 0, schooled: true },
    { playerId: "pb", name: "Bob", answer: null, group: null, schooled: false },
  ],
};

const hostViewer: Viewer = { role: "host" };
const viewerFor = (p: PlayerRecord): Viewer => ({
  role: "player",
  playerId: p.playerId,
  name: p.name,
});

/** `rawReveal` defaults to the given `reveal`, as it is when the doc has no review. */
const viewInput = (over: Partial<ViewInput> = {}): ViewInput => ({
  doc: doc(),
  players: unsortedPlayers,
  viewer: viewerFor(ann),
  answering: { answeredPlayerIds: ["pa", "pc"], myAnswer: "banana" },
  reveal: null,
  rawReveal: over.reveal ?? null,
  now: 123_456,
  ...over,
});

const phaseInput = (phase: GamePhase, viewer: Viewer): ViewInput => {
  if (phase === "lobby") {
    return viewInput({ doc: lobbyDoc, viewer, answering: null });
  }
  if (phase === "answering") {
    const myAnswer = viewer.role === "host" ? null : "banana";
    return viewInput({ viewer, answering: { answeredPlayerIds: ["pa", "pc"], myAnswer } });
  }
  return viewInput({ doc: doc({ phase }), viewer, answering: null, reveal });
};

describe("buildRoomView visibility", () => {
  // Stored data a careless spread of the doc or the round would leak into the view.
  const leakyDoc = (d: RoomDoc): RoomDoc =>
    ({
      ...d,
      prompts: [{ text: "later-prompt-secret", answers: [{ text: "accepted-secret-doc" }] }],
      round: d.round && { ...d.round, answers: [{ text: "accepted-secret-round" }] },
    }) as RoomDoc;

  const secrets = [
    "passwordhash-secret",
    "hosttokenhash-secret",
    "tokenhash-secret",
    "namekey-secret",
    "joinedAt",
    "777000",
    "accepted-secret",
    "later-prompt-secret",
    "startedAt",
  ];

  // The fixture reveal schools Cy and Ann, which only a revealed view adds as drinks.
  const playersIn = (phase: GamePhase) => {
    const drinks = phase === "revealed" ? 1 : 0;
    return [
      { playerId: "pa", name: "Ann", drinks, color: 0 },
      { playerId: "pb", name: "Bob", drinks: 0, color: 1 },
      { playerId: "pc", name: "Cy", drinks, color: 2 },
      { playerId: "pd", name: "Dee", drinks: 0, color: 3 },
    ];
  };
  const baseView = {
    roomId: "abcdefghjk",
    serverNow: 123_456,
    promptCount: 2,
    timerSeconds: 60,
  };
  const roundView = {
    index: 1,
    prompt: "Name a fruit",
    deadline: 65_000,
    playerIds: ["pa", "pb", "pc"],
    answeredPlayerIds: ["pa", "pc"],
  };

  it.each<[GamePhase, Viewer, Pick<RoomView, "round" | "reveal">]>([
    ["lobby", hostViewer, { round: null, reveal: null }],
    ["lobby", viewerFor(ann), { round: null, reveal: null }],
    ["answering", hostViewer, { round: { ...roundView, myAnswer: null }, reveal: null }],
    ["answering", viewerFor(ann), { round: { ...roundView, myAnswer: "banana" }, reveal: null }],
    ["revealed", hostViewer, { round: { ...roundView, myAnswer: null }, reveal }],
    ["revealed", viewerFor(ann), { round: { ...roundView, myAnswer: "Apple" }, reveal }],
    ["ended", hostViewer, { round: { ...roundView, myAnswer: null }, reveal }],
    ["ended", viewerFor(ann), { round: { ...roundView, myAnswer: "Apple" }, reveal }],
  ])("%s view for %o carries only the listed fields", (phase, viewer, expected) => {
    const input = phaseInput(phase, viewer);
    const view = buildRoomView({ ...input, doc: leakyDoc(input.doc) });

    const serialized = JSON.stringify(view);
    for (const secret of secrets) {
      expect(serialized).not.toContain(secret);
    }
    expect(view).toEqual({ ...baseView, players: playersIn(phase), viewer, phase, ...expected });
  });
});

describe("buildRoomView per phase", () => {
  it("gives a lobby no round and no reveal", () => {
    const view = buildRoomView(phaseInput("lobby", viewerFor(ann)));
    expect(view.round).toBeNull();
    expect(view.reveal).toBeNull();
  });

  it("takes answered ids and the player's own answer from the answering input", () => {
    const view = buildRoomView(
      viewInput({ answering: { answeredPlayerIds: ["pc"], myAnswer: "kiwi" } }),
    );
    expect(view.round?.answeredPlayerIds).toEqual(["pc"]);
    expect(view.round?.myAnswer).toBe("kiwi");
    expect(view.reveal).toBeNull();
  });

  it("gives the host no answer while answering even when the input carries one", () => {
    const view = buildRoomView(
      viewInput({ viewer: hostViewer, answering: { answeredPlayerIds: ["pa"], myAnswer: "kiwi" } }),
    );
    expect(view.round?.myAnswer).toBeNull();
  });

  it.each<["revealed" | "ended"]>([["revealed"], ["ended"]])(
    "%s takes answered ids from the reveal in round order, not reveal order",
    (phase) => {
      const revealOrder = reveal.entries.map((e) => e.playerId);
      expect(revealOrder).not.toEqual(round().playerIds);

      const view = buildRoomView(phaseInput(phase, viewerFor(ann)));

      expect(view.round?.answeredPlayerIds).toEqual(["pa", "pc"]);
      expect(view.reveal).toEqual(reveal);
    },
  );

  it.each<[string, Viewer, string | null]>([
    ["a player with an answer", viewerFor(ann), "Apple"],
    ["a player with no answer", viewerFor(bob), null],
    ["a player with no entry (joined mid-round)", viewerFor(dee), null],
    ["the host", hostViewer, null],
  ])("revealed myAnswer for %s", (_name, viewer, expected) => {
    const view = buildRoomView(phaseInput("revealed", viewer));
    expect(view.round?.myAnswer).toBe(expected);
  });

  it("lists players by join order, then playerId, with only playerId, name, drinks, and color", () => {
    const view = buildRoomView(viewInput());
    expect(view.players).toEqual([
      { playerId: "pa", name: "Ann", drinks: 0, color: 0 },
      { playerId: "pb", name: "Bob", drinks: 0, color: 1 },
      { playerId: "pc", name: "Cy", drinks: 0, color: 2 },
      { playerId: "pd", name: "Dee", drinks: 0, color: 3 },
    ]);
  });

  it("gives a record without a stored color the fallback color and keeps a stored one", () => {
    const stored = ((fallbackFishColor("pa") + 1) % 5) as FishColor;
    const view = buildRoomView(
      viewInput({ players: [{ ...ann, color: stored }, player("pc", "Cy", 7_770_002)] }),
    );
    expect(fallbackFishColor("pc")).not.toBe(0);
    expect(view.players.map((p) => p.color)).toEqual([stored, fallbackFishColor("pc")]);
  });

  it("leaves removed players out of players but keeps the round's ids", () => {
    const input = phaseInput("revealed", hostViewer);
    const view = buildRoomView({ ...input, doc: { ...input.doc, removedPlayerIds: ["pd", "pb"] } });
    expect(view.players).toEqual([
      { playerId: "pa", name: "Ann", drinks: 1, color: 0 },
      { playerId: "pc", name: "Cy", drinks: 1, color: 2 },
    ]);
    expect(view.round?.playerIds).toEqual(["pa", "pb", "pc"]);
  });

  const lockedDrinks = { pa: 2, pb: 5 };
  it.each<[string, ViewInput, number[]]>([
    ["the lobby shows locked drinks", viewInput({ doc: { ...lobbyDoc, drinks: lockedDrinks }, answering: null }), [2, 5, 0, 0]],
    ["answering shows locked drinks", viewInput({ doc: doc({ drinks: lockedDrinks }) }), [2, 5, 0, 0]],
    [
      "revealed adds this round's schooled entries to the locked drinks",
      viewInput({ doc: doc({ phase: "revealed", drinks: lockedDrinks }), answering: null, reveal }),
      [3, 5, 1, 0],
    ],
    [
      "ended shows locked drinks only, since the last advance locked the round",
      viewInput({ doc: doc({ phase: "ended", drinks: lockedDrinks }), answering: null, reveal }),
      [2, 5, 0, 0],
    ],
    ["an absent drinks field reads as 0 for every player", viewInput({ doc: doc({ phase: "ended" }), answering: null, reveal }), [0, 0, 0, 0]],
  ])("drinks: %s", (_name, input, drinks) => {
    const view = buildRoomView(input);
    expect(view.players.map((p) => [p.playerId, p.drinks])).toEqual(
      ["pa", "pb", "pc", "pd"].map((id, i) => [id, drinks[i]]),
    );
  });

  it("passes the reveal through as given, without applying the doc's review again", () => {
    const review = { roundIndex: 1, merges: [], rejected: ["pa"] };
    const given = structuredClone(reveal);

    const view = buildRoomView(
      viewInput({ doc: doc({ phase: "revealed", review }), answering: null, reveal: given }),
    );

    expect(view.reveal).toEqual(reveal);
    expect(view.players.find((p) => p.playerId === "pc")?.drinks).toBe(1);
  });

  it("stamps serverNow from the input clock", () => {
    const view = buildRoomView(viewInput({ now: 999_999 }));
    expect(view.serverNow).toBe(999_999);
  });

  const discardedDoc = doc({ phase: "ended", round: round({ discarded: true }) });

  it.each<[string, Viewer]>([
    ["the host", hostViewer],
    ["a round player", viewerFor(ann)],
  ])("ended with a discarded round keeps the round with no answers and no reveal for %s", (_name, viewer) => {
    const view = buildRoomView(viewInput({ doc: discardedDoc, viewer, answering: null }));

    expect(view.round).toEqual({
      index: 1,
      prompt: "Name a fruit",
      deadline: 65_000,
      playerIds: ["pa", "pb", "pc"],
      answeredPlayerIds: [],
      myAnswer: null,
    });
  });

  const answeringInput = { answeredPlayerIds: [], myAnswer: null };

  it.each<[string, ViewInput, RegExp]>([
    ["a reveal for a discarded round", viewInput({ doc: discardedDoc, answering: null, reveal }), /reveal given for a discarded round/],
    ["answering without answering input", viewInput({ answering: null }), /needs its answering input/],
    ["answering input in the lobby", viewInput({ doc: lobbyDoc, answering: answeringInput }), /answering input given/],
    ["answering input in revealed", viewInput({ doc: doc({ phase: "revealed" }), answering: answeringInput, reveal }), /answering input given/],
    ["no reveal in revealed", viewInput({ doc: doc({ phase: "revealed" }), answering: null }), /needs its reveal/],
    ["no reveal in ended", viewInput({ doc: doc({ phase: "ended" }), answering: null }), /needs its reveal/],
    ["a reveal in the lobby", viewInput({ doc: lobbyDoc, answering: null, reveal }), /reveal given/],
    ["a reveal in answering", viewInput({ reveal }), /reveal given/],
    ["a reveal for another round", viewInput({ doc: doc({ phase: "revealed" }), answering: null, reveal: { ...reveal, roundIndex: 0 } }), /reveal is for round 0/],
    ["answering with no round", viewInput({ doc: doc({ round: null }) }), /has no round/],
    ["revealed with no round", viewInput({ doc: doc({ phase: "revealed", round: null }), answering: null, reveal }), /has no round/],
  ])("throws for %s", (_name, input, message) => {
    expect(() => buildRoomView(input)).toThrow(message);
  });
});

describe("buildRoomView suggestions", () => {
  const pair = (a: number, b: number, answers: [string, string]): MergeSuggestion => ({ groups: [a, b], answers });
  const krillin = pair(0, 1, ["krillion", "krillin"]);
  const vegeta = pair(2, 3, ["vegeta", "vegetta"]);
  // Group 2 has two members, so rejecting one of them leaves the group in play.
  const raw: RoundReveal = {
    roundIndex: 1,
    entries: [
      { playerId: "pc", name: "Cy", answer: "Vegeta", group: 2, schooled: true, heading: "vegeta" },
      { playerId: "pd", name: "Dee", answer: "vegeta", group: 2, schooled: true, heading: "vegeta" },
      { playerId: "pa", name: "Ann", answer: "Krillion", group: 0, schooled: false },
      { playerId: "pb", name: "Bob", answer: "Krillin", group: 1, schooled: false },
      { playerId: "pe", name: "Eve", answer: "Vegetta", group: 3, schooled: false },
    ],
    suggestions: [krillin, vegeta],
  };
  const review = (over: Partial<RoundReview>): RoundReview => ({ roundIndex: 1, merges: [], rejected: [], ...over });
  const suggestionsInput = (over: Partial<ViewInput> & { review?: RoundReview }): ViewInput => {
    const { review: given = null, ...rest } = over;
    const d = doc({ phase: "revealed", review: given });
    const stored = structuredClone(raw);
    return viewInput({
      doc: d,
      viewer: hostViewer,
      answering: null,
      reveal: applyReview(stored, given, d.roomId),
      rawReveal: stored,
      ...rest,
    });
  };

  it.each<[string, ViewInput, MergeSuggestion[] | null]>([
    ["the host in revealed with no review gets every stored pair", suggestionsInput({}), [krillin, vegeta]],
    ["a player in revealed gets none, though the reveal given carries them", suggestionsInput({ viewer: viewerFor(ann) }), null],
    ["the host in ended gets none", suggestionsInput({ doc: doc({ phase: "ended" }) }), null],
    ["the host with no raw reveal gets none", suggestionsInput({ rawReveal: null }), null],
    ["a raw reveal stored without suggestions gives none", suggestionsInput({ rawReveal: { ...raw, suggestions: undefined } }), null],
    ["a merge of the pair's two groups drops it", suggestionsInput({ review: review({ merges: [[0, 1]] }) }), [vegeta]],
    ["a cluster of three that holds both groups drops the pair", suggestionsInput({ review: review({ merges: [[0, 2, 3]] }) }), [krillin]],
    ["every member of one group rejected drops the pair", suggestionsInput({ review: review({ rejected: ["pe"] }) }), [krillin]],
    ["every member of a two-member group rejected drops the pair", suggestionsInput({ review: review({ rejected: ["pc", "pd"] }) }), [krillin]],
    ["one member of each group not rejected keeps the pair", suggestionsInput({ review: review({ rejected: ["pc"] }) }), [krillin, vegeta]],
    [
      "a review for another round drops nothing",
      suggestionsInput({ review: review({ roundIndex: 0, merges: [[0, 1]], rejected: ["pe"] }) }),
      [krillin, vegeta],
    ],
    [
      "a merge that renumbers the reviewed groups keeps pairs that still join different raw groups",
      suggestionsInput({ review: review({ merges: [[1, 2]] }) }),
      [krillin, vegeta],
    ],
    ["no pair left gives no suggestions key", suggestionsInput({ review: review({ merges: [[0, 1], [2, 3]] }) }), null],
  ])("%s", (_name, input, expected) => {
    const view = buildRoomView(input);

    if (expected === null) expect(view.reveal !== null && "suggestions" in view.reveal).toBe(false);
    else expect(view.reveal?.suggestions).toEqual(expected);
  });

  it("renumbers the reviewed groups in the renumbering row, so only raw membership keeps the pair", () => {
    const reviewed = applyReview(raw, review({ merges: [[1, 2]] }), "abcdefghjk");
    expect(reviewed.entries.some((e) => e.group === 2)).toBe(false);
  });

  it("does not mutate the reveals it is given", () => {
    const givenRaw = structuredClone(raw);
    const given = structuredClone(raw);
    const before = structuredClone([givenRaw, given]);
    const input = suggestionsInput({ review: review({ merges: [[0, 1]] }), rawReveal: givenRaw, reveal: given });

    buildRoomView(input);
    buildRoomView({ ...input, viewer: viewerFor(ann) });

    expect([givenRaw, given]).toEqual(before);
  });
});
