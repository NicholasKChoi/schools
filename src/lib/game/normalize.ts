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

export function normalizeAnswer(text: string): string {
  const words = text
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(APOSTROPHES, "")
    .replace(NOT_LETTER_OR_NUMBER, " ")
    .split(" ")
    .filter((word) => word !== "");
  if (words.length > 1 && LEADING_ARTICLES.has(words[0])) words.shift();
  return words.map(singularize).join("");
}
