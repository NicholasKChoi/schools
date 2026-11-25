// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseAnswerLines } from "./parse-answer-lines";

describe("parseAnswerLines", () => {
  it.each<[string, string, string[]]>([
    ["empty string", "", []],
    ["design sample", "New York\n\n  California  ", ["New York", "California"]],
    ["whitespace-only lines skipped", "a\n   \n\t\nb", ["a", "b"]],
    ["edges trimmed", "  New York \t", ["New York"]],
    ["inner whitespace collapsed", "New \t  York   City", ["New York City"]],
    ["CRLF like LF", "New York\r\nCalifornia\r\n\r\nTexas", ["New York", "California", "Texas"]],
    ["= kept as text", "New York City = NYC", ["New York City = NYC"]],
    ["other separators kept as text", "Salt, pepper; spice | herb / root", ["Salt, pepper; spice | herb / root"]],
    ["duplicates kept in order", "b\na\nb\na", ["b", "a", "b", "a"]],
  ])("%s", (_name, input, expected) => {
    expect(parseAnswerLines(input)).toEqual(expected.map((text) => ({ text })));
  });
});
