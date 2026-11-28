// @vitest-environment node
import { describe, expect, it } from "vitest";
import { editDistance } from "./fuzzy";
import { normalizeAnswer } from "./normalize";
import { suggestEntry } from "./suggest";
import type { AcceptedAnswer } from "./types";

const krillin: AcceptedAnswer = { text: "Krillin", aliases: ["Kuririn"] };

describe("suggestEntry", () => {
  it("uses distances the tie-break rows depend on", () => {
    const d = (a: string, b: string) => editDistance(normalizeAnswer(a), normalizeAnswer(b));
    expect({
      smallerWins: [d("abcdefghij", "abcdefghxy"), d("abcdefghij", "abcdefghix")],
      tied: [d("abcdefghij", "abcdefghix"), d("abcdefghij", "abcdefghiy")],
      tiedNextToEmptyName: [d("krillion", "Krillin"), d("krillion", "Krillian")],
      emptyName: normalizeAnswer("?!"),
    }).toEqual({ smallerWins: [2, 1], tied: [1, 1], tiedNextToEmptyName: [1, 1], emptyName: "" });
  });

  it.each<[string, AcceptedAnswer[], string, string | null]>([
    ["a listed name", [krillin], "krillin", null],
    ["a listed name with a close neighbor entry", [{ text: "Krillian" }, krillin], " KRILLIN ", null],
    ["a name that is also an earlier entry's alias", [{ text: "New York", aliases: ["NY"] }, { text: "NY" }], "ny", null],
    ["an alias", [krillin], "Kuririn", "Krillin"],
    ["an alias two entries share goes to the lower index", [{ text: "Big Apple", aliases: ["NYC"] }, { text: "New York City", aliases: ["NYC"] }], "nyc", "Big Apple"],
    ["an exact alias over a close name of a lower-index entry", [{ text: "Krillian" }, { text: "Kuri", aliases: ["Krillin"] }], "krillin", "Kuri"],
    ["a close typo of a name", [krillin], "krillion", "Krillin"],
    ["a close typo of an alias gives the name", [krillin], "kuririm", "Krillin"],
    ["the smaller edit distance wins over the lower index", [{ text: "abcdefghxy" }, { text: "abcdefghix" }], "abcdefghij", "abcdefghix"],
    ["at equal distance the lower index wins", [{ text: "abcdefghix" }, { text: "abcdefghiy" }], "abcdefghij", "abcdefghix"],
    ["nothing close", [krillin], "Goku", null],
    ["a prompt with no entries", [], "krillion", null],
    ["an entry without an aliases key, by its name", [{ text: "Goku" }], "gokuu", "Goku"],
    ["an alias that normalizes to empty is skipped", [{ text: "Goku", aliases: ["?!"] }], "!!", null],
    ["an exact alias of an entry whose name normalizes to empty", [{ text: "?!", aliases: ["Kuririn"] }, { text: "Goku" }], "Kuririn", null],
    ["a close typo of an entry whose name normalizes to empty", [{ text: "?!", aliases: ["Kuririn"] }], "kuririm", null],
    ["a close entry next to an entry whose name normalizes to empty", [{ text: "?!", aliases: ["Krillin"] }, { text: "Krillian" }], "krillion", "Krillian"],
  ])("%s", (_name, answers, text, expected) => {
    expect(suggestEntry({ text: "A prompt", answers }, text)).toBe(expected);
  });
});
