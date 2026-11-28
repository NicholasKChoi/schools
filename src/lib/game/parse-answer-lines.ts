import type { AcceptedAnswer } from "./types";

const tidy = (part: string) => part.trim().replace(/\s+/g, " ");

/**
 * One accepted entry per line, trimmed with inner whitespace collapsed. `|` splits a line into the
 * entry name (first non-empty part) and its aliases; empty parts are dropped and a line with no part is skipped.
 */
export function parseAnswerLines(text: string): AcceptedAnswer[] {
  return text.split(/\r?\n/).flatMap((line) => {
    const [name, ...aliases] = line.split("|").map(tidy).filter((part) => part !== "");
    if (name === undefined) return [];
    return [aliases.length > 0 ? { text: name, aliases } : { text: name }];
  });
}

export function formatAnswerLines(answers: readonly AcceptedAnswer[]): string {
  return answers
    .map((answer) => [answer.text, ...(answer.aliases ?? [])].join(" | "))
    .join("\n");
}
