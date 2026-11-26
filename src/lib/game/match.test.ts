// @vitest-environment node
import { describe, expect, it } from "vitest";
import { answerKey, buildAnswerIndex, computeReveal } from "./match";
import type { PlayerRecord, Prompt, RevealEntry } from "./types";

const prompt = (...answers: string[]): Prompt => ({
  text: "Name a city",
  answers: answers.map((text) => ({ text })),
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
      roundIndex: 0,
      prompt: prompt(...accepted),
      players: players(...ids),
      answers,
    });
    expect(rows(reveal.entries)).toEqual(expected);
  });

  it("orders schooled groups, then unschooled, then no-answer, numbering by first appearance, the same on a second call", () => {
    const input = {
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
      roundIndex: 0,
      prompt: prompt(),
      players: players("p1"),
      answers: { p1: "Pizza", ghost: "pizza" },
    });
    expect(rows(reveal.entries)).toEqual([["p1", "Pizza", 0, false]]);
  });

  it("returns the round index and only RevealEntry fields, leaking no key or accepted answer", () => {
    const reveal = computeReveal({
      roundIndex: 3,
      prompt: prompt("Mount Everest", "Lhotse", "K2"),
      players: players("p1", "p2", "p3"),
      answers: { p1: "Mount Everest", p2: "Kilimanjaro", p3: "kilimanjaro" },
    });
    const json = JSON.stringify(reveal);
    for (const leak of ["a:0", "n:kilimanjaro", "mounteverest", "Lhotse", "K2"]) {
      expect(json).not.toContain(leak);
    }
    expect(reveal).toEqual({
      roundIndex: 3,
      entries: [
        { playerId: "p2", name: "Name p2", answer: "Kilimanjaro", group: 1, schooled: true, heading: "kilimanjaro" },
        { playerId: "p3", name: "Name p3", answer: "kilimanjaro", group: 1, schooled: true, heading: "kilimanjaro" },
        { playerId: "p1", name: "Name p1", answer: "Mount Everest", group: 0, schooled: false },
      ],
    });
  });

  describe("heading", () => {
    const headings = (list: string[], ids: string[], answers: Record<string, string>) =>
      computeReveal({ roundIndex: 0, prompt: prompt(...list), players: players(...ids), answers }).entries.map(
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
});
