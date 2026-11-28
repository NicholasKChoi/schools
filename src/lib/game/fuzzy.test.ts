// @vitest-environment node
import { describe, expect, it } from "vitest";
import { editDistance, isClose, maxEdits } from "./fuzzy";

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
  it.each<[string, string, number]>([
    ["abc", "abcdefghij", 0],
    ["abcd", "abcdefghij", 1],
    ["abcdefg", "abcdefghij", 1],
    ["abcdefgh", "abcdefghij", 2],
    ["abcdefghij", "abcdefghijkl", 2],
  ])("%j and %j allow %i", (a, b, expected) => {
    expect(maxEdits(a, b)).toBe(expected);
    expect(maxEdits(b, a)).toBe(expected);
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
    expect(isClose(a, b)).toBe(expected);
    expect(isClose(b, a)).toBe(expected);
  });
});
