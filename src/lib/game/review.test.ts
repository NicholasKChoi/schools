// @vitest-environment node
import { describe, expect, it } from "vitest";
import { GameError } from "./errors";
import { computeReveal } from "./match";
import { normalizeAnswer } from "./normalize";
import {
  phraseSeed,
  pickPhrase,
  REJECTED_PHRASES,
  SCHOOLED_PHRASES,
} from "./phrases";
import { applyReview, nextReview, roundDrinks } from "./review";
import type { ReviewOp } from "./schemas";
import type { RevealEntry, RoundReveal, RoundReview } from "./types";

const ROOM_ID = "k3m7pq2xya";
const OTHER_ROOM_ID = "w9z4hn6tbd";

/** Players in join order, each with an answer or null for no answer. */
function rawReveal(
  answers: [string, string | null][],
  roomId = ROOM_ID,
): RoundReveal {
  return computeReveal({
    roomId,
    roundIndex: 0,
    prompt: { text: "Name a city", answers: [] },
    players: answers.map(([playerId], i) => ({
      playerId,
      name: `Name ${playerId}`,
      nameKey: `name ${playerId}`,
      joinedAt: i,
      tokenHash: `hash-${playerId}`,
    })),
    answers: Object.fromEntries(
      answers.filter((pair): pair is [string, string] => pair[1] !== null),
    ),
  });
}

const review = (
  merges: number[][] = [],
  rejected: string[] = [],
  roundIndex = 0,
): RoundReview => ({ roundIndex, merges, rejected });

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

const clone = <T>(value: T): T => structuredClone(value);
const ids = (reveal: RoundReveal) => reveal.entries.map((e) => e.playerId);
const entry = (reveal: RoundReveal, playerId: string) =>
  reveal.entries.find((e) => e.playerId === playerId) as RevealEntry;
const schooledPhrase = (group: number, roomId = ROOM_ID) =>
  pickPhrase(phraseSeed(roomId, 0, group), SCHOOLED_PHRASES);
const rejectedPhrase = pickPhrase(phraseSeed(ROOM_ID, 0, "rejected"), REJECTED_PHRASES);

const unschooledEntry = (playerId: string, answer: string, group: number): RevealEntry => ({
  playerId,
  name: `Name ${playerId}`,
  answer,
  group,
  schooled: false,
});

/** Join order: a, b, c, d, e, g, h, i, k, m, n, q, r. Raw order: a d g k h m q r b c n e i. */
const ALL_KINDS: [string, string | null][] = [
  ["a", "Rome"],
  ["b", "Oslo"],
  ["c", "Paris"],
  ["d", "rome"],
  ["e", null],
  ["g", "Lima"],
  ["h", "Kyiv"],
  ["i", null],
  ["k", "Lima!"],
  ["m", "kyiv"],
  ["n", "Bern"],
  ["q", "Tokyo"],
  ["r", "tokyo"],
];

describe("applyReview without a review for the round", () => {
  // Raw entries out of computeReveal's layout, so any re-layout shows.
  const raw = deepFreeze<RoundReveal>({
    roundIndex: 3,
    entries: [
      unschooledEntry("u", "Oslo", 1),
      { playerId: "x", name: "X", answer: null, group: null, schooled: true, phrase: "p0" },
      { ...unschooledEntry("s", "Rome", 0), schooled: true, heading: "rome", phrase: "p1" },
      { ...unschooledEntry("t", "rome", 0), schooled: true, heading: "rome", phrase: "p1" },
    ],
  });
  const before = clone(raw);

  it.each<[string, RoundReview | null]>([
    ["a null review", null],
    ["a review of another round", review([[0, 1]], ["u"], 2)],
  ])("returns the raw reveal for %s", (_name, rev) => {
    expect(applyReview(raw, rev, ROOM_ID)).toStrictEqual(before);
  });
});

describe("applyReview", () => {
  it("never mutates or reorders a frozen raw reveal", () => {
    const raw = deepFreeze(rawReveal(ALL_KINDS));
    expect(() => applyReview(raw, review([[2, 3]], ["n", "m", "a"]), ROOM_ID)).not.toThrow();
  });

  it("gives rejected entries no group, the rejected flag, their answer and one rejected phrase", () => {
    const raw = rawReveal([
      ["a", "Paris"],
      ["b", "Paris"],
      ["c", "Rome"],
      ["d", "Rome"],
    ]);
    expect([entry(raw, "a").group, entry(raw, "c").group]).toEqual([0, 1]);
    expect(pickPhrase(phraseSeed(ROOM_ID, 0, 0), REJECTED_PHRASES)).not.toBe(
      pickPhrase(phraseSeed(ROOM_ID, 0, 1), REJECTED_PHRASES),
    );
    expect(REJECTED_PHRASES).toContain(rejectedPhrase);

    const out = applyReview(raw, review([], ["a", "c"]), ROOM_ID);
    for (const [playerId, answer] of [["a", "Paris"], ["c", "Rome"]]) {
      expect(entry(out, playerId)).toStrictEqual({
        playerId,
        name: `Name ${playerId}`,
        answer,
        group: null,
        schooled: true,
        rejected: true,
        phrase: rejectedPhrase,
      });
    }
  });

  it("leaves the other member of a pair unschooled when one is rejected", () => {
    const raw = rawReveal([["a", "Paris"], ["b", "paris"], ["c", "Rome"]]);
    expect(entry(raw, "b").schooled).toBe(true);
    const out = applyReview(raw, review([], ["a"]), ROOM_ID);
    expect(entry(out, "b")).toStrictEqual(unschooledEntry("b", "paris", 0));
  });

  it("keeps two of three members schooled with the raw heading and phrase when one is rejected", () => {
    const raw = rawReveal([["a", "The Cats"], ["b", "Cats"], ["c", "cat"]]);
    const rawB = entry(raw, "b");
    expect(rawB.heading).toBe("the cats");
    const out = applyReview(raw, review([], ["a"]), ROOM_ID);
    expect(out.entries.slice(0, 2)).toStrictEqual([rawB, entry(raw, "c")]);
  });

  it("unschools a merged pair when one is rejected and restores it on unreject", () => {
    const raw = rawReveal([["a", "Paris"], ["b", "Rome"], ["c", "Oslo"]]);
    let rev = nextReview(raw, null, { type: "merge", groups: [0, 1] });
    rev = nextReview(raw, rev, { type: "reject", playerId: "b" });
    const rejected = applyReview(raw, rev, ROOM_ID);
    expect(entry(rejected, "a")).toStrictEqual(unschooledEntry("a", "Paris", 0));

    rev = nextReview(raw, rev, { type: "unreject", playerId: "b" });
    const restored = applyReview(raw, rev, ROOM_ID);
    const section = {
      group: 0,
      schooled: true,
      heading: "paris",
      phrase: schooledPhrase(0),
      merged: true,
    };
    expect(restored.entries.slice(0, 2)).toStrictEqual([
      { ...unschooledEntry("a", "Paris", 0), ...section },
      { ...unschooledEntry("b", "Rome", 1), ...section },
    ]);
  });

  it("keeps a merged cluster merged, with the merged heading, when it loses a whole raw group to rejects", () => {
    const raw = rawReveal([["a", "The Cats"], ["b", "Cats"], ["c", "Rome"], ["d", "cat"]]);
    expect(entry(raw, "b").heading).toBe("the cats");
    const out = applyReview(raw, review([[0, 1]], ["a", "c"]), ROOM_ID);
    for (const playerId of ["b", "d"]) {
      expect(entry(out, playerId)).toMatchObject({ group: 0, schooled: true, heading: "cats", merged: true });
    }
  });

  it("schools a merge of two single answers as the smallest raw group", () => {
    const raw = rawReveal([["a", "Paris"], ["b", "Rome"], ["c", "Oslo"]]);
    expect(raw.entries.every((e) => !e.schooled)).toBe(true);
    const out = applyReview(raw, review([[1, 2]]), ROOM_ID);
    const section = {
      group: 1,
      schooled: true,
      heading: "rome",
      phrase: schooledPhrase(1),
      merged: true,
    };
    expect(out.entries.slice(0, 2)).toStrictEqual([
      { ...unschooledEntry("b", "Rome", 1), ...section },
      { ...unschooledEntry("c", "Oslo", 2), ...section },
    ]);
  });

  describe("heading", () => {
    it("keeps an unmerged group's raw heading absent when the stored reveal has none", () => {
      const raw = rawReveal([["a", "The Cats"], ["b", "Cats"], ["c", "Rome"]]);
      const stored: RoundReveal = {
        ...raw,
        entries: raw.entries.map(
          (e) => Object.fromEntries(Object.entries(e).filter(([key]) => key !== "heading")) as RevealEntry,
        ),
      };
      const storedOut = applyReview(stored, review([], ["c"]), ROOM_ID);
      expect(entry(storedOut, "b")).not.toHaveProperty("heading");
    });

    it.each<[string, [string, string][], number[], string[], string]>([
      [
        "the first non-rejected member's readable answer",
        [["a", "The Cats"], ["b", "Cats"], ["c", "Rome"]],
        [0, 1],
        ["a"],
        "cats",
      ],
      ["the answer when its readable form is empty", [["a", "?!"], ["b", "Rome"]], [0, 1], [], "?!"],
    ])("of a merged cluster is %s", (_name, answers, merge, rejected, heading) => {
      const raw = rawReveal(answers);
      const out = applyReview(raw, review([merge], rejected), ROOM_ID);
      expect(normalizeAnswer(heading)).not.toBe(heading);
      const kept = out.entries.filter((x) => !x.rejected);
      expect(kept).toHaveLength(2);
      for (const e of kept) expect(e.heading).toBe(heading);
    });
  });

  it("heads a merged cluster from its first non-rejected member in cluster order, not raw order", () => {
    const raw = rawReveal([["a", "Rome"], ["b", "Lima"], ["c", "lima"]]);
    expect(ids(raw)).toEqual(["b", "c", "a"]);
    const out = applyReview(raw, review([[0, 1]], ["c"]), ROOM_ID);
    for (const id of ["a", "b"]) expect(entry(out, id).heading).toBe("rome");
  });

  it("phrases a cluster by room, round and cluster number", () => {
    expect(schooledPhrase(2)).not.toBe(schooledPhrase(3));
    expect(schooledPhrase(2)).not.toBe(schooledPhrase(2, OTHER_ROOM_ID));
    const raw = rawReveal(ALL_KINDS);
    const out = applyReview(raw, review([[2, 3]]), ROOM_ID);
    expect(entry(out, "q").phrase).toBe(entry(raw, "q").phrase);
    for (const playerId of ["c", "g", "k"]) {
      expect(entry(out, playerId).phrase).toBe(schooledPhrase(2));
    }
    const otherRoom = applyReview(raw, review([[2, 3]]), OTHER_ROOM_ID);
    expect(entry(otherRoom, "c").phrase).toBe(schooledPhrase(2, OTHER_ROOM_ID));
  });

  it("marks merged only the members of a schooled cluster joining raw groups", () => {
    const raw = rawReveal(ALL_KINDS);
    const out = applyReview(raw, review([[2, 3], [5, 6]], ["n", "m"]), ROOM_ID);
    const merged = out.entries.filter((e) => e.merged).map((e) => e.playerId);
    expect(merged).toEqual(["c", "g", "k", "q", "r"]);
    // Covers a (unmerged schooled), h (unschooled), e (no answer) and n (rejected from a merged group).
    expect(out.entries.filter((e) => !e.merged).every((e) => !("merged" in e))).toBe(true);
  });

  it("lays out schooled clusters, unschooled entries, no-answer entries, then rejected entries", () => {
    const raw = rawReveal(ALL_KINDS);
    expect(ids(raw)).toEqual(["a", "d", "g", "k", "h", "m", "q", "r", "b", "c", "n", "e", "i"]);
    const out = applyReview(raw, review([[2, 3]], ["n", "m"]), ROOM_ID);
    expect(ids(out)).toEqual(["a", "d", "c", "g", "k", "q", "r", "b", "h", "e", "i", "m", "n"]);
    expect([entry(out, "e"), entry(out, "i")]).toStrictEqual([entry(raw, "e"), entry(raw, "i")]);
  });
});

/** Raw order a b c d f g h e; groups a b: 0, c: 1, d: 2, f: 3, g: 4, h: 5. */
const opsRaw = rawReveal([
  ["a", "Rome"],
  ["b", "rome"],
  ["c", "Oslo"],
  ["d", "Paris"],
  ["e", null],
  ["f", "Lima"],
  ["g", "Kyiv"],
  ["h", "Bern"],
]);

type OpRow = [string, RoundReview | null, ReviewOp, RoundReview | "unchanged" | "invalid"];

describe("nextReview", () => {
  it("numbers the fixture's groups as documented", () => {
    expect(ids(opsRaw)).toEqual(["a", "b", "c", "d", "f", "g", "h", "e"]);
    expect(opsRaw.entries.map((e) => e.group)).toEqual([0, 0, 1, 2, 3, 4, 5, null]);
  });

  it.each<OpRow>([
    ["merge", null, { type: "merge", groups: [2, 1] }, review([[1, 2]])],
    ["split", review([[0, 1], [3, 5]]), { type: "split", group: 5 }, review([[0, 1]])],
    ["reject", review([], ["f"]), { type: "reject", playerId: "c" }, review([], ["c", "f"])],
    ["unreject", review([], ["a", "c"]), { type: "unreject", playerId: "a" }, review([], ["c"])],
    ["merge of groups already in one cluster", review([[0, 1, 2]]), { type: "merge", groups: [2, 0] }, "unchanged"],
    ["merge collapsing to one unmerged group", review([[0, 2]]), { type: "merge", groups: [1, 1] }, "unchanged"],
    ["split of an unmerged group", review([[0, 1]]), { type: "split", group: 2 }, "unchanged"],
    ["reject of a rejected player", review([], ["c"]), { type: "reject", playerId: "c" }, "unchanged"],
    ["unreject of a player not rejected", review([], ["c"]), { type: "unreject", playerId: "a" }, "unchanged"],
    ["merge naming a group past the last", review(), { type: "merge", groups: [0, 6] }, "invalid"],
    ["split naming a group past the last", review([[0, 1]]), { type: "split", group: 6 }, "invalid"],
    ["reject of an unknown player", review(), { type: "reject", playerId: "zz" }, "invalid"],
    ["reject of a player with no answer", review(), { type: "reject", playerId: "e" }, "invalid"],
    ["unreject of an unknown player", review([], ["c"]), { type: "unreject", playerId: "zz" }, "invalid"],
  ])("%s, on frozen inputs", (_name, current, op, expected) => {
    const raw = deepFreeze(clone(opsRaw));
    const frozenCurrent = deepFreeze(clone(current));
    if (expected === "invalid") {
      let thrown: unknown;
      try {
        nextReview(raw, frozenCurrent, op);
      } catch (err) {
        thrown = err;
      }
      expect(thrown).toBeInstanceOf(GameError);
      expect((thrown as GameError).code).toBe("invalid_request");
    } else {
      const next = nextReview(raw, frozenCurrent, op);
      if (expected === "unchanged") expect(next).toBe(frozenCurrent);
      else expect(next).toEqual(expected);
    }
  });

  it.each<[string, RoundReview, ReviewOp, number[][]]>([
    ["extends a cluster", review([[0, 1]]), { type: "merge", groups: [2, 1] }, [[0, 1, 2]]],
    ["unions two clusters", review([[0, 4], [1, 3]]), { type: "merge", groups: [3, 4] }, [[0, 1, 3, 4]]],
    ["collapses duplicates", review([[0, 1]]), { type: "merge", groups: [5, 4, 5] }, [[0, 1], [4, 5]]],
    ["keeps clusters sorted by first element", review([[2, 5]]), { type: "merge", groups: [4, 0] }, [[0, 4], [2, 5]]],
    ["splits a whole cluster", review([[0, 1, 4], [3, 5]]), { type: "split", group: 4 }, [[3, 5]]],
  ])("merge arithmetic: %s", (_name, current, op, merges) => {
    expect(nextReview(opsRaw, current, op).merges).toEqual(merges);
  });

  it("gives the same review for the same edits in any order", () => {
    const run = (ops: ReviewOp[]) =>
      ops.reduce<RoundReview | null>((rev, op) => nextReview(opsRaw, rev, op), null);
    const first = run([
      { type: "reject", playerId: "c" },
      { type: "merge", groups: [3, 5] },
      { type: "reject", playerId: "f" },
      { type: "merge", groups: [0, 1] },
      { type: "merge", groups: [4, 1] },
    ]);
    const second = run([
      { type: "merge", groups: [4, 0] },
      { type: "reject", playerId: "f" },
      { type: "merge", groups: [5, 3] },
      { type: "reject", playerId: "c" },
      { type: "merge", groups: [1, 0] },
    ]);
    expect(first).toEqual(review([[0, 1, 4], [3, 5]], ["c", "f"]));
    expect(second).toEqual(first);
  });

  it("starts from an empty review when the current one is for another round", () => {
    const stale = review([[0, 1]], ["c"], 7);
    expect(nextReview(opsRaw, stale, { type: "reject", playerId: "f" })).toEqual(review([], ["f"]));
  });

  it("judges a rejected player's group and id on the raw reveal", () => {
    const current = review([], ["c"]);
    expect(nextReview(opsRaw, current, { type: "merge", groups: [1, 2] })).toEqual(
      review([[1, 2]], ["c"]),
    );
    expect(nextReview(opsRaw, current, { type: "reject", playerId: "c" })).toEqual(current);
  });
});

describe("roundDrinks", () => {
  it("gives one drink per schooled entry, rejected and no-answer included", () => {
    const raw = rawReveal(ALL_KINDS);
    const out = applyReview(raw, review([[2, 3]], ["n", "m"]), ROOM_ID);
    expect([entry(out, "h").schooled, entry(out, "b").schooled]).toEqual([false, false]);
    expect(roundDrinks(out)).toStrictEqual({
      a: 1, d: 1, c: 1, g: 1, k: 1, q: 1, r: 1, e: 1, i: 1, m: 1, n: 1,
    });
  });
});
