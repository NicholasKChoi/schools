import type { AcceptedAnswer } from "./types";

/** One accepted answer per non-blank line, trimmed with inner whitespace collapsed; no other character separates entries. */
export function parseAnswerLines(text: string): AcceptedAnswer[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter((line) => line !== "")
    .map((line) => ({ text: line }));
}
