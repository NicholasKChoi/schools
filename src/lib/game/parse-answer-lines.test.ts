// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { AcceptedAnswer } from "./types";
import { MAX_ALIASES_PER_ENTRY } from "./limits";
import { formatAnswerLines, parseAnswerLines } from "./parse-answer-lines";

const overLimitAliases = Array.from({ length: MAX_ALIASES_PER_ENTRY + 1 }, (_, i) => String(i + 1));

const cases: [string, string, AcceptedAnswer[]][] = [
  ["empty string", "", []],
  ["design sample", "New York\n\n  California  ", [{ text: "New York" }, { text: "California" }]],
  ["whitespace-only lines skipped", "a\n   \n\t\nb", [{ text: "a" }, { text: "b" }]],
  ["edges trimmed", "  New York \t", [{ text: "New York" }]],
  ["inner whitespace collapsed", "New \t  York   City", [{ text: "New York City" }]],
  ["CRLF like LF", "New York\r\nCalifornia\r\n\r\nTexas", [{ text: "New York" }, { text: "California" }, { text: "Texas" }]],
  ["= kept as text", "New York City = NYC", [{ text: "New York City = NYC" }]],
  ["other separators kept as text", "Salt, pepper; spice / herb", [{ text: "Salt, pepper; spice / herb" }]],
  ["duplicates kept in order", "b\na\nb\na", [{ text: "b" }, { text: "a" }, { text: "b" }, { text: "a" }]],
  [
    "design sample with aliases",
    "New York | NYC | NY\nOhio",
    [{ text: "New York", aliases: ["NYC", "NY"] }, { text: "Ohio" }],
  ],
  ["empty first part: the first non-empty part is the name", " | NYC", [{ text: "NYC" }]],
  ["empty middle part dropped", "A | | B", [{ text: "A", aliases: ["B"] }]],
  ["trailing separator adds no alias", "A |", [{ text: "A" }]],
  ["line of only separators dropped", " | |\nB", [{ text: "B" }]],
  ["parts trimmed and collapsed", "  New   York  |  N   Y ", [{ text: "New York", aliases: ["N Y"] }]],
  ["CRLF with aliases", "A | B\r\nC | D", [{ text: "A", aliases: ["B"] }, { text: "C", aliases: ["D"] }]],
  ["alias equal to its name or another alias kept", "A | A | b | b", [{ text: "A", aliases: ["A", "b", "b"] }]],
  [
    "more aliases than the limit kept for the schema to reject",
    ["A", ...overLimitAliases].join(" | "),
    [{ text: "A", aliases: overLimitAliases }],
  ],
];

describe("parseAnswerLines", () => {
  it.each(cases)("%s", (_name, input, expected) => {
    expect(parseAnswerLines(input)).toEqual(expected);
  });

  it("omits the aliases key when an entry has none", () => {
    expect(Object.keys(parseAnswerLines("Ohio | ")[0])).toEqual(["text"]);
  });
});

describe("formatAnswerLines", () => {
  it("joins each entry with ' | ' and entries with a newline", () => {
    expect(
      formatAnswerLines([{ text: "New York", aliases: ["NYC", "NY"] }, { text: "Ohio" }, { text: "A", aliases: [] }]),
    ).toBe("New York | NYC | NY\nOhio\nA");
  });

  it.each(cases.filter(([, , expected]) => expected.length > 0))("is undone by parseAnswerLines: %s", (_name, input) => {
    const parsed = parseAnswerLines(input);
    expect(parseAnswerLines(formatAnswerLines(parsed))).toEqual(parsed);
  });
});
