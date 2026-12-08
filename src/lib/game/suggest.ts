import "server-only";
import { editDistance, isClose } from "./fuzzy";
import { buildAnswerIndex } from "./match";
import { normalizeAnswer } from "./normalize";
import type { Prompt } from "./types";

type Target = { text: string; name: string; aliases: string[] };

/** Entries a player can be corrected to, with normalized forms. An entry whose name normalizes to empty is left out, since that name could not be submitted. */
function suggestionTargets(prompt: Prompt): Target[] {
  return prompt.answers
    .map((answer) => ({
      text: answer.text,
      name: normalizeAnswer(answer.text),
      aliases: (answer.aliases ?? []).map(normalizeAnswer).filter((form) => form !== ""),
    }))
    .filter((target) => target.name !== "");
}

/**
 * The entry name a typed answer is corrected to before it is stored, or null to store it as typed.
 * A listed name is never corrected; an exact alias goes to the lowest-index entry listing it; otherwise
 * the closest form wins, ties going to the lower entry index.
 */
export function suggestEntry(prompt: Prompt, text: string): string | null {
  const typed = normalizeAnswer(text);
  const targets = suggestionTargets(prompt);
  if (targets.some((target) => target.name === typed)) return null;
  const aliasHit = targets.find((target) => target.aliases.includes(typed));
  if (aliasHit !== undefined) return aliasHit.text;
  let best: { text: string; distance: number } | null = null;
  for (const target of targets) {
    for (const form of [target.name, ...target.aliases]) {
      if (!isClose(typed, form)) continue;
      const distance = editDistance(typed, form);
      if (best === null || distance < best.distance) best = { text: target.text, distance };
    }
  }
  return best?.text ?? null;
}

/**
 * Whether a typed answer matches no entry name or alias of a prompt that lists entries, by the same
 * index the reveal groups answers with, so only the host's review can count it. A prompt that lists no
 * entry leaves every answer to the host, and no answer to it is unlisted.
 */
export function isUnlisted(prompt: Prompt, text: string): boolean {
  const index = buildAnswerIndex(prompt);
  return index.size > 0 && !index.has(normalizeAnswer(text));
}
