// @vitest-environment node
import { describe, expect, it } from "vitest";
import { answerKey, buildAnswerIndex, computeReveal } from "./match";
import { phraseSeed, pickPhrase, SCHOOLED_PHRASES } from "./phrases";
import type { AcceptedAnswer, MergeSuggestion, PlayerRecord, Prompt, RevealEntry } from "./types";

const ROOM_ID = "k3m7pq2xya";

const prompt = (...answers: string[]): Prompt => ({
  text: "Name a city",
  answers: answers.map((text) => ({ text })),
});

const promptOf = (...answers: AcceptedAnswer[]): Prompt => ({
  text: "Name a city",
  answers,
});

const player = (playerId: string, joinedAt = 0): PlayerRecord => ({
  playerId,
  name: `Name ${playerId}`,
  nameKey: `name ${playerId}`,
  joinedAt,
  tokenHash: `hash-${playerId}`,
});

const players = (...ids: string[]) => ids.map((id, i) => player(id, i));

type Row = [string, string | null, number | null, boolean];
const rows = (entries: RevealEntry[]): Row[] =>
  entries.map((e) => [e.playerId, e.answer, e.group, e.schooled]);

describe("buildAnswerIndex", () => {
  it.each<[string, string[], [string, number][]]>([
    ["equal entries keep the lower index", ["New York", "new york"], [["newyork", 0]]],
    ["an entry normalizing to empty is skipped", ["?!", "Boston"], [["boston", 1]]],
  ])("%s", (_name, answers, expected) => {
    expect([...buildAnswerIndex(prompt(...answers))]).toEqual(expected);
  });
});

describe("buildAnswerIndex aliases", () => {
  it.each<[string, AcceptedAnswer[], [string, number][]]>([
    [
      "name then aliases, in entry order",
      [{ text: "New York", aliases: ["NYC", "Gotham"] }, { text: "Ohio" }],
      [["newyork", 0], ["nyc", 0], ["gotham", 0], ["ohio", 1]],
    ],
    ["an alias normalizing to empty is skipped", [{ text: "Ohio", aliases: ["?!", "OH"] }], [["ohio", 0], ["oh", 0]]],
    [
      "a name under a later entry loses to an earlier alias",
      [{ text: "New York", aliases: ["NY"] }, ...Array.from({ length: 4 }, (_, i) => ({ text: `filler${i}` })), { text: "NY" }],
      [["newyork", 0], ["ny", 0], ["filler0", 1], ["filler1", 2], ["filler2", 3], ["filler3", 4]],
    ],
    [
      "an alias under a later entry loses to an earlier name",
      [{ text: "NY" }, { text: "New York", aliases: ["NY"] }],
      [["ny", 0], ["newyork", 1]],
    ],
  ])("%s", (_name, answers, expected) => {
    expect([...buildAnswerIndex(promptOf(...answers))]).toEqual(expected);
  });

  it.each<[string, AcceptedAnswer[]]>([
    ["entry 0 alias, entry 5 name", [{ text: "New York", aliases: ["NY"] }, ...Array.from({ length: 4 }, (_, i) => ({ text: `f${i}` })), { text: "NY" }]],
    ["entry 0 name, entry 5 alias", [{ text: "NY" }, ...Array.from({ length: 4 }, (_, i) => ({ text: `f${i}` })), { text: "New York", aliases: ["NY"] }]],
  ])("answerKey gives a form under two entries entry 0: %s", (_name, answers) => {
    expect(answerKey("ny", buildAnswerIndex(promptOf(...answers)))).toBe("a:0");
  });
});

describe("answerKey", () => {
  it.each<[string, string[], string, string]>([
    ["listed text", ["Tacos", "New York"], "new york!", "a:1"],
    ["duplicate listed text takes the lower index", ["Boston", "New York", "new york"], "NEW YORK", "a:1"],
    ["unlisted text", ["New York"], "Boston", "n:boston"],
    ["empty list", [], "New York", "n:newyork"],
    ["text normalizing to empty", ["New York"], "?!", "n:"],
    ["answer normalized once, not twice", ["Bus"], "Buses", "n:bus"],
    ["listed entries normalized once, not twice", ["Buses"], "Bus", "n:bu"],
  ])("%s", (_name, answers, text, expected) => {
    expect(answerKey(text, buildAnswerIndex(prompt(...answers)))).toBe(expected);
  });

  it.each<[string, string[], string, string]>([
    ["listed", ["New York"], "New York", "new-york"],
    ["unlisted", ["Boston"], "Pizza!", "pizza"],
  ])("gives equal %s texts the same key", (_name, answers, a, b) => {
    const index = buildAnswerIndex(prompt(...answers));
    expect(answerKey(a, index)).toBe(answerKey(b, index));
  });
});

describe("computeReveal", () => {
  it.each<[string, string[], string[], Record<string, string>, Row[]]>([
    [
      "listed match",
      ["New York"],
      ["p1", "p2"],
      { p1: "New York", p2: "new york" },
      [["p1", "New York", 0, true], ["p2", "new york", 0, true]],
    ],
    [
      "unlisted identical match",
      ["Boston"],
      ["p1", "p2"],
      { p1: "Pizza", p2: "Pizza" },
      [["p1", "Pizza", 0, true], ["p2", "Pizza", 0, true]],
    ],
    [
      "unlisted different answers",
      ["Boston"],
      ["p1", "p2"],
      { p1: "Pizza", p2: "Sushi" },
      [["p1", "Pizza", 0, false], ["p2", "Sushi", 1, false]],
    ],
    [
      "NYC against listed New York City",
      ["New York City"],
      ["p1", "p2"],
      { p1: "NYC", p2: "New York City" },
      [["p1", "NYC", 0, false], ["p2", "New York City", 1, false]],
    ],
    [
      "duplicate accepted entries",
      ["New York", "new york"],
      ["p1", "p2"],
      { p1: "new york", p2: "New York" },
      [["p1", "new york", 0, true], ["p2", "New York", 0, true]],
    ],
    [
      "a player without an answer",
      ["Boston"],
      ["p1", "p2"],
      { p1: "Pizza" },
      [["p1", "Pizza", 0, false], ["p2", null, null, true]],
    ],
    [
      "several players without answers",
      ["Boston"],
      ["p1", "p2", "p3", "p4"],
      { p2: "Pizza" },
      [["p2", "Pizza", 0, false], ["p1", null, null, true], ["p3", null, null, true], ["p4", null, null, true]],
    ],
    [
      "zero accepted answers",
      [],
      ["p1", "p2", "p3"],
      { p1: "New York", p2: "Boston", p3: "new york" },
      [["p1", "New York", 0, true], ["p3", "new york", 0, true], ["p2", "Boston", 1, false]],
    ],
    [
      "answers normalizing to empty",
      ["Boston"],
      ["p1", "p2", "p3"],
      { p1: "?!", p2: "Pizza", p3: "..." },
      [["p1", "?!", 0, true], ["p3", "...", 0, true], ["p2", "Pizza", 1, false]],
    ],
  ])("%s", (_name, accepted, ids, answers, expected) => {
    const reveal = computeReveal({
      roomId: ROOM_ID,
      roundIndex: 0,
      prompt: prompt(...accepted),
      players: players(...ids),
      answers,
    });
    expect(rows(reveal.entries)).toEqual(expected);
  });

  describe("aliases", () => {
    const aliased = promptOf({ text: "New York", aliases: ["NYC"] }, { text: "Ohio" });
    const reveal = (answers: Record<string, string>) =>
      rows(
        computeReveal({
          roomId: ROOM_ID,
          roundIndex: 0,
          prompt: aliased,
          players: players(...Object.keys(answers)),
          answers,
        }).entries,
      );

    it("groups an alias with its entry name and schools both", () => {
      expect(reveal({ p1: "New York", p2: "nyc" })).toEqual([
        ["p1", "New York", 0, true],
        ["p2", "nyc", 0, true],
      ]);
    });

    it("does not group an alias with an unrelated unlisted answer", () => {
      expect(reveal({ p1: "NYC", p2: "Boston" })).toEqual([
        ["p1", "NYC", 0, false],
        ["p2", "Boston", 1, false],
      ]);
    });

    it("groups prompts without aliases as before", () => {
      const plain = computeReveal({
        roomId: ROOM_ID,
        roundIndex: 0,
        prompt: prompt("New York", "Ohio"),
        players: players("p1", "p2"),
        answers: { p1: "NYC", p2: "nyc" },
      });
      expect(rows(plain.entries)).toEqual([
        ["p1", "NYC", 0, true],
        ["p2", "nyc", 0, true],
      ]);
    });
  });

  it("orders schooled groups, then unschooled, then no-answer, numbering by first appearance, the same on a second call", () => {
    const input = {
      roomId: ROOM_ID,
      roundIndex: 2,
      prompt: prompt("Pizza"),
      players: players("mia", "zoe", "lou", "ada", "eve", "bea"),
      answers: { mia: "Sushi", zoe: "Tacos", lou: "Pizza", eve: "pizza", bea: "sushi" },
    };
    const expected: Row[] = [
      ["mia", "Sushi", 0, true],
      ["bea", "sushi", 0, true],
      ["lou", "Pizza", 2, true],
      ["eve", "pizza", 2, true],
      ["zoe", "Tacos", 1, false],
      ["ada", null, null, true],
    ];
    expect(rows(computeReveal(input).entries)).toEqual(expected);
    expect(rows(computeReveal(input).entries)).toEqual(expected);
  });

  it("shows collapsed display text, groups it, and leaves the input unchanged", () => {
    const input = {
      roomId: ROOM_ID,
      roundIndex: 0,
      prompt: prompt(),
      players: players("p1", "p2"),
      answers: { p1: "  New \t  York  ", p2: "New York" },
    };
    const before = structuredClone(input);
    expect(rows(computeReveal(input).entries)).toEqual([
      ["p1", "New York", 0, true],
      ["p2", "New York", 0, true],
    ]);
    expect(input).toEqual(before);
  });

  it("ignores answers from ids not in the round", () => {
    const reveal = computeReveal({
      roomId: ROOM_ID,
      roundIndex: 0,
      prompt: prompt(),
      players: players("p1"),
      answers: { p1: "Pizza", ghost: "pizza" },
    });
    expect(rows(reveal.entries)).toEqual([["p1", "Pizza", 0, false]]);
  });

  it("returns the round index and only RevealEntry fields, leaking no key or accepted answer", () => {
    const reveal = computeReveal({
      roomId: ROOM_ID,
      roundIndex: 3,
      prompt: prompt("Mount Everest", "Lhotse", "K2"),
      players: players("p1", "p2", "p3"),
      answers: { p1: "Mount Everest", p2: "Kilimanjaro", p3: "kilimanjaro" },
    });
    const groupOnePhrase = pickPhrase(phraseSeed(ROOM_ID, 3, 1), SCHOOLED_PHRASES);
    const json = JSON.stringify(reveal);
    for (const leak of ["a:0", "n:kilimanjaro", "mounteverest", "Lhotse", "K2"]) {
      expect(json).not.toContain(leak);
    }
    expect(reveal).toEqual({
      roundIndex: 3,
      entries: [
        { playerId: "p2", name: "Name p2", answer: "Kilimanjaro", group: 1, schooled: true, heading: "kilimanjaro", phrase: groupOnePhrase },
        { playerId: "p3", name: "Name p3", answer: "kilimanjaro", group: 1, schooled: true, heading: "kilimanjaro", phrase: groupOnePhrase },
        { playerId: "p1", name: "Name p1", answer: "Mount Everest", group: 0, schooled: false },
      ],
    });
  });

  describe("heading", () => {
    const headings = (list: string[], ids: string[], answers: Record<string, string>) =>
      computeReveal({ roomId: ROOM_ID, roundIndex: 0, prompt: prompt(...list), players: players(...ids), answers }).entries.map(
        (e) => e.heading,
      );

    it("is the readable form of the first member's answer for a listed group, not the listed text or a key", () => {
      const result = headings(["Mac and Cheese"], ["p1", "p2", "p3"], {
        p1: "mac & cheese!!",
        p2: "MAC AND  CHEESE",
        p3: "Mac and cheese",
      });
      expect(result).toEqual(["mac and cheese", "mac and cheese", "mac and cheese"]);
    });

    it("is the first member's readable form for an unlisted group, not raw text, the strict value or an n: key", () => {
      const result = headings(["Boston"], ["p1", "p2"], { p1: "  The  Big   Apple! ", p2: "big apple" });
      expect(result).toEqual(["the big apple", "the big apple"]);
    });

    it("gives every member the first member's form when readable forms differ", () => {
      expect(headings([], ["p1", "p2"], { p1: "Taco", p2: "tacos" })).toEqual(["taco", "taco"]);
      expect(headings([], ["p1", "p2"], { p1: "tacos", p2: "Taco" })).toEqual(["tacos", "tacos"]);
    });

    it("falls back to the first member's display text when the readable form is empty", () => {
      expect(headings([], ["p1", "p2"], { p1: " ?!  ", p2: "!?" })).toEqual(["?!", "?!"]);
    });

    it("is present only on schooled answered entries", () => {
      const { entries } = computeReveal({
        roomId: ROOM_ID,
        roundIndex: 0,
        prompt: prompt(),
        players: players("p1", "p2", "p3", "p4", "p5", "p6"),
        answers: { p1: "Taco", p2: "Pizza", p3: "taco", p4: "pizza", p5: "Sushi" },
      });
      expect(entries.map((e) => e.playerId)).toEqual(["p1", "p3", "p2", "p4", "p5", "p6"]);
      expect(entries.map((e) => "heading" in e)).toEqual([true, true, true, true, false, false]);
      expect(entries.map((e) => e.heading)).toEqual(["taco", "taco", "pizza", "pizza", undefined, undefined]);
    });

    it("keeps accepted-answer text and keys out of the serialized reveal", () => {
      const listed = prompt("Mac and Cheese", "Boston", "Chicago");
      const reveal = computeReveal({
        roomId: ROOM_ID,
        roundIndex: 0,
        prompt: listed,
        players: players("p1", "p2"),
        answers: { p1: "Macs & Cheeses!", p2: "mac and cheeses" },
      });
      expect(answerKey("Macs & Cheeses!", buildAnswerIndex(listed))).toBe("a:0");
      expect(reveal.entries.map((e) => [e.schooled, e.group])).toEqual([
        [true, 0],
        [true, 0],
      ]);
      const json = JSON.stringify(reveal);
      for (const leak of ["Mac and Cheese", "mac and cheese\"", "macandchees", "Boston", "Chicago", "a:", "n:"]) {
        expect(json).not.toContain(leak);
      }
    });
  });

  describe("phrase", () => {
    const answers = { p1: "Taco", p2: "Pizza", p3: "taco", p4: "pizza", p5: "Sushi" };
    const compute = (roomId = ROOM_ID, roundIndex = 1) =>
      computeReveal({
        roomId,
        roundIndex,
        prompt: prompt(),
        players: players("p1", "p2", "p3", "p4", "p5", "p6", "p7"),
        answers,
      }).entries;

    it("is the list pick for the group on schooled members, the same for the group, and absent on an unschooled entry", () => {
      const entries = compute();
      expect(entries.map((e) => [e.playerId, e.group])).toEqual([
        ["p1", 0], ["p3", 0], ["p2", 1], ["p4", 1], ["p5", 2], ["p6", null], ["p7", null],
      ]);
      const tacos = pickPhrase(phraseSeed(ROOM_ID, 1, 0), SCHOOLED_PHRASES);
      const pizzas = pickPhrase(phraseSeed(ROOM_ID, 1, 1), SCHOOLED_PHRASES);
      const none = pickPhrase(phraseSeed(ROOM_ID, 1, "none"), SCHOOLED_PHRASES);
      expect(new Set([tacos, pizzas, none]).size).toBeGreaterThan(1);
      expect(entries.map((e) => e.phrase)).toEqual([tacos, tacos, pizzas, pizzas, undefined, none, none]);
      expect(entries.map((e) => "phrase" in e)).toEqual([true, true, true, true, false, true, true]);
    });

    it("is identical across calls", () => {
      expect(compute()).toEqual(compute());
    });

    it.each([
      ["room", (i: number) => compute(`k3m7pq2x${i}`, 1)],
      ["round", (i: number) => compute(ROOM_ID, i)],
    ])("differs between %ss for the group phrase and for the no-answer phrase", (_name, entriesFor) => {
      const runs = Array.from({ length: 20 }, (_, i) => entriesFor(i));
      expect(new Set(runs.map((entries) => entries[0].phrase)).size).toBeGreaterThan(1);
      expect(new Set(runs.map((entries) => entries[5].phrase)).size).toBeGreaterThan(1);
    });

    it("is never text derived from the group's answers", () => {
      const raws = ["Taco", "taco", "Pizza", "pizza", "Sushi", "New York City", "New  York   City!"];
      for (let round = 0; round < 12; round += 1) {
        const entries = computeReveal({
          roomId: ROOM_ID,
          roundIndex: round,
          prompt: prompt(),
          players: players("p1", "p2", "p3", "p4"),
          answers: { p1: raws[5], p2: raws[6], p3: raws[0], p4: raws[1] },
        }).entries;
        for (const { phrase } of entries) {
          expect(SCHOOLED_PHRASES).toContain(phrase);
          for (const raw of raws) expect(phrase?.toLowerCase()).not.toContain(raw.toLowerCase());
        }
      }
    });

    it("keeps accepted-answer text and keys out of the serialized reveal", () => {
      const listed = prompt("Mac and Cheese", "Lhotse", "K2");
      const reveal = computeReveal({
        roomId: ROOM_ID,
        roundIndex: 0,
        prompt: listed,
        players: players("p1", "p2", "p3"),
        answers: { p1: "macs & cheese!", p2: "MAC AND CHEESES", p3: "Kilimanjaro" },
      });
      expect(reveal.entries.map((e) => [e.schooled, e.phrase !== undefined])).toEqual([
        [true, true],
        [true, true],
        [false, false],
      ]);
      expect(answerKey("macs & cheese!", buildAnswerIndex(listed))).toBe("a:0");
      const json = JSON.stringify(reveal);
      for (const leak of ["Mac and Cheese", "Lhotse", "K2", "a:", "n:"]) {
        expect(json).not.toContain(leak);
      }
    });
  });

  describe("suggestions", () => {
    const reveal = (accepted: AcceptedAnswer[], answers: Record<string, string>) =>
      computeReveal({
        roomId: ROOM_ID,
        roundIndex: 0,
        prompt: promptOf(...accepted),
        players: players(...Object.keys(answers)),
        answers,
      });
    const pair = (a: number, b: number, answers: [string, string]): MergeSuggestion => ({ groups: [a, b], answers });
    const krillin: AcceptedAnswer = { text: "Krillin", aliases: ["Kuririn"] };

    it.each<[string, AcceptedAnswer[], Record<string, string>, MergeSuggestion[] | null]>([
      ["two close unlisted groups, with each group's heading text", [], { p1: "Krillion!", p2: "KRILLIN" }, [pair(0, 1, ["krillion", "krillin"])]],
      [
        "mutually close groups interleaved with unrelated ones, each pair once and sorted",
        [],
        { p1: "Batmon", p2: "Sushi", p3: "Batman", p4: "Krillin", p5: "Krillion", p6: "Batmen", p7: "batmon" },
        [
          pair(0, 2, ["batmon", "batman"]),
          pair(0, 5, ["batmon", "batmen"]),
          pair(2, 5, ["batman", "batmen"]),
          pair(3, 4, ["krillin", "krillion"]),
        ],
      ],
      ["an unlisted answer close to a listed name", [krillin], { p1: "krillion", p2: "Krillin" }, null],
      ["an unlisted answer close to a listed alias", [krillin], { p1: "Kuririn", p2: "kuririm" }, null],
      ["answers that normalize to the same text are one group", [], { p1: "Krillin", p2: "krillins!" }, null],
      ["no close pair", [], { p1: "Pizza", p2: "Sushi" }, null],
      ["a typed 4 pair that keys to 3", [], { p1: "blue", p2: "bleu" }, [pair(0, 1, ["blue", "bleu"])]],
      ["a typed 4 plural pair", [], { p1: "cats", p2: "bats" }, [pair(0, 1, ["cats", "bats"])]],
      ["typed 8 with 7-character keys at distance 2", [], { p1: "penguins", p2: "pinguens" }, [pair(0, 1, ["penguins", "pinguens"])]],
      ["a typed 3 pair", [], { p1: "cat", p2: "bat" }, null],
      ["another typed 3 pair", [], { p1: "red", p2: "rod" }, null],
      ["typed 3 against typed 4", [], { p1: "cat", p2: "cart" }, null],
      ["an article is not counted in the typed length", [], { p1: "the cat", p2: "cart" }, null],
      ["punctuation is not counted in the typed length", [], { p1: "Cat!", p2: "cart" }, null],
      ["a longer word shortened within the same band", [], { p1: "krillions", p2: "krillin" }, [pair(0, 1, ["krillions", "krillin"])]],
    ])("%s", (_name, accepted, answers, expected) => {
      const result = reveal(accepted, answers);

      if (expected === null) expect("suggestions" in result).toBe(false);
      else expect(result.suggestions).toEqual(expected);
    });

    it("leaves groups, schooled flags, headings, phrases and order as they are without a pair", () => {
      const result = reveal([], { p1: "krillion", p2: "Pizza", p3: "krillin", p4: "pizza" });
      expect(result.suggestions).toEqual([pair(0, 2, ["krillion", "krillin"])]);

      const pizza = pickPhrase(phraseSeed(ROOM_ID, 0, 1), SCHOOLED_PHRASES);
      expect(result.entries).toEqual([
        { playerId: "p2", name: "Name p2", answer: "Pizza", group: 1, schooled: true, heading: "pizza", phrase: pizza },
        { playerId: "p4", name: "Name p4", answer: "pizza", group: 1, schooled: true, heading: "pizza", phrase: pizza },
        { playerId: "p1", name: "Name p1", answer: "krillion", group: 0, schooled: false },
        { playerId: "p3", name: "Name p3", answer: "krillin", group: 2, schooled: false },
      ]);
    });
  });
});
