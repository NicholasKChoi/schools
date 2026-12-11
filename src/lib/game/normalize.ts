import "server-only";

const COMBINING_MARKS = /\p{M}/gu;
const APOSTROPHES = /['’‘`]/g;
const NOT_LETTER_OR_NUMBER = /[^\p{L}\p{N}]/gu;
const LEADING_ARTICLES = new Set(["the", "a", "an"]);
const MIN_SINGULARIZE_LENGTH = 3;

function singularize(word: string): string {
  if (word.length < MIN_SINGULARIZE_LENGTH) return word;
  let out = word;
  if (out.endsWith("s") && !out.endsWith("ss")) out = out.slice(0, -1);
  if (out.endsWith("ie")) out = `${out.slice(0, -2)}y`;
  if (out.endsWith("e")) out = out.slice(0, -1);
  return out;
}

function words(text: string): string[] {
  return text
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(APOSTROPHES, "")
    .replace(NOT_LETTER_OR_NUMBER, " ")
    .split(" ")
    .filter((word) => word !== "");
}

function contentWords(text: string): string[] {
  const parts = words(text);
  if (parts.length > 1 && LEADING_ARTICLES.has(parts[0])) parts.shift();
  return parts;
}

export function normalizeAnswer(text: string): string {
  return contentWords(text).map(singularize).join("");
}

/** normalizeAnswer's form without the plural and trailing-e stripping: the answer as typed, which closeness measures its length on. */
export function typedAnswer(text: string): string {
  return contentWords(text).join("");
}

/** Display form of an answer: normalizeAnswer's folding with spaces kept and no singularizing or article stripping. Never a matching key. */
export function readableAnswer(text: string): string {
  return words(text).join(" ");
}
