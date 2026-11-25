// @vitest-environment node
import { describe, expect, it } from "vitest";
import { normalizeAnswer } from "./normalize";

describe("normalizeAnswer", () => {
  it.each<[string, string[], string]>([
    ["leading article and plural", ["The Beatles", "beatles"], "beatl"],
    ["hyphen as a word break", ["Spider-Man", "spider man"], "spiderman"],
    ["accent folded", ["Pokémon"], "pokemon"],
    ["trailing ss kept", ["Glasses", "glass"], "glass"],
    ["ies to y", ["Cherries", "cherry"], "cherry"],
    ["es plural", ["Shoes", "shoe"], "sho"],
    ["apostrophe removed, not spaced", ["Macy's", "Macy"], "macy"],
    ["ampersand to and", ["Rock & Roll", "rock and roll"], "rockandroll"],
    ["punctuation only", ["?!"], ""],
  ])("design sample: %s", (_name, inputs, expected) => {
    for (const input of inputs) expect(normalizeAnswer(input)).toBe(expected);
  });

  it.each<[string, string, string]>([
    ["a lone article is kept", "The", "th"],
    ["an inner article is kept", "Beauty and the Beast", "beautyandthbeast"],
    ["a 2-character word ending in s is unchanged", "Us", "us"],
    ["length is measured before singularizing", "Yes", "y"],
    ["a compatibility character folds", "ＮＹＣ", "nyc"],
    ["a non-Latin word survives", "東京", "東京"],
    ["digits survive", "1984", "1984"],
  ])("%s", (_name, input, expected) => {
    expect(normalizeAnswer(input)).toBe(expected);
  });

  it.each<[string, string]>([
    ["virus", "viruses"],
    ["mouse", "mice"],
    ["NYC", "New York City"],
  ])("does not match %s and %s", (a, b) => {
    expect(normalizeAnswer(a)).not.toBe(normalizeAnswer(b));
  });

  it("returns the same value for repeated and interleaved calls", () => {
    const inputs = ["The Beatles", "Macy's", "Rock & Roll", "Pokémon", "Cherries"];
    const first = inputs.map(normalizeAnswer);
    const again = inputs.flatMap((input) => [
      normalizeAnswer(input),
      normalizeAnswer(input),
    ]);
    expect(again).toEqual(first.flatMap((value) => [value, value]));
  });
});
