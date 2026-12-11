// @vitest-environment node
import { describe, expect, it } from "vitest";
import { editDistance, isClose, maxEdits, type ClosenessForm } from "./fuzzy";
import { normalizeAnswer, typedAnswer } from "./normalize";

const form = (key: string, typedLength = key.length): ClosenessForm => ({ key, typedLength });
const typedForm = (text: string): ClosenessForm => ({
  key: normalizeAnswer(text),
  typedLength: typedAnswer(text).length,
});

describe("editDistance", () => {
  it.each<[string, string, number]>([
    ["abc", "abc", 0],
    ["abc", "", 3],
    ["", "abc", 3],
    ["krillion", "krillin", 1],
    ["newyrok", "newyork", 1],
    ["ab", "ba", 1],
    ["cat", "bat", 1],
    ["ohio", "iowa", 4],
    ["kitten", "sitting", 3],
    ["ca", "abc", 3],
  ])("%j to %j is %i", (a, b, expected) => {
    expect(editDistance(a, b)).toBe(expected);
    expect(editDistance(b, a)).toBe(expected);
  });
});

describe("maxEdits", () => {
  it.each<[number, number, number]>([
    [3, 10, 0],
    [4, 10, 1],
    [7, 10, 1],
    [8, 10, 2],
    [10, 12, 2],
  ])("typed lengths %i and %i allow %i", (a, b, expected) => {
    expect(maxEdits(form("x", a), form("y", b))).toBe(expected);
    expect(maxEdits(form("y", b), form("x", a))).toBe(expected);
  });

  it("follows the typed length, not the key length", () => {
    expect(maxEdits(form("abc", 4), form("abcdefghij"))).toBe(1);
    expect(maxEdits(form("abcdefg", 8), form("abcdefghij"))).toBe(2);
  });
});

describe("isClose", () => {
  it.each<[string, string, string, boolean]>([
    ["one edit, shorter key 7", "krillion", "krillin", true],
    ["adjacent swap", "newyrok", "newyork", true],
    ["shorter key under 4", "cat", "bat", false],
    ["far apart", "ohio", "iowa", false],
    ["equal keys", "newyork", "newyork", false],
    ["shorter key 4 at distance 1", "ohio", "ohia", true],
    ["shorter key 7 at distance 1", "abcdefg", "abcdefx", true],
    ["shorter key 4 at distance 2", "abcd", "abxy", false],
    ["shorter key 7 at distance 2", "abcdefg", "abcdexy", false],
    ["shorter key 8 at distance 1", "abcdefgh", "abcdefgx", true],
    ["shorter key 8 at distance 2", "abcdefgh", "abcdefxy", true],
    ["shorter key 8 at distance 3", "abcdefgh", "abcdexyz", false],
    ["longer keys at distance 2", "abcdefghijkl", "abcdefghijxy", true],
    ["longer keys at distance 3", "abcdefghijkl", "abcdefghixyz", false],
    ["lengths differ, shorter key 3", "cat", "cats", false],
  ])("%s: %j / %j", (_name, a, b, expected) => {
    expect(isClose(form(a), form(b))).toBe(expected);
    expect(isClose(form(b), form(a))).toBe(expected);
  });

  it.each<[string, string, string, boolean]>([
    ["a typed 4 that keys to 3", "bleu", "blue", true],
    ["a typed 4 plural that keys to 3", "cats", "bats", true],
    ["typed 8 with 7-character keys at distance 2", "pinguens", "penguins", true],
    ["typed 3", "cat", "bat", false],
    ["typed 3 against typed 4", "cat", "cart", false],
    ["an article and punctuation are not counted", "the cat", "cart", false],
    ["a typed 3 with punctuation", "Cat!", "cart", false],
    ["a typed 4 with an article", "the bleu", "blue", true],
    ["a longer word still allows one edit", "krillions", "krillin", true],
  ])("by typed length: %s: %j / %j", (_name, a, b, expected) => {
    expect(isClose(typedForm(a), typedForm(b))).toBe(expected);
    expect(isClose(typedForm(b), typedForm(a))).toBe(expected);
  });
});
