import "server-only";

export const SCHOOLED_PHRASES: readonly string[] = [
  "Be a shark, not a minnow",
  "Great minds think alike",
  "Same brain cell, different bodies",
  "Flock together, win together",
  "Twinning is winning",
  "Synchronized and proud of it",
  "One hive mind, many snacks",
  "Swimming in the same direction",
  "Cut from the same cloth",
  "Mind meld complete",
  "Peas in a pod",
  "Everyone hit the same wave",
];

export const REJECTED_PHRASES: readonly string[] = [
  "Nice try, better luck next time",
  "The judge was not impressed",
  "Creative, but not quite",
  "So close and yet so far",
  "Back to the drawing board",
  "That one did not make the cut",
  "A bold choice that did not land",
  "Points for effort, none for accuracy",
];

/**
 * A JSON array keeps the three parts apart: a string room id cannot run into the round index,
 * and a group number (a JSON number) never equals the "none" or "rejected" marker (JSON strings).
 */
export function phraseSeed(
  roomId: string,
  roundIndex: number,
  group: number | "none" | "rejected",
): string {
  return JSON.stringify([roomId, roundIndex, group]);
}

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

function hashSeed(seed: string): number {
  let hash = FNV_OFFSET;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return hash;
}

export function pickPhrase(seed: string, list: readonly string[]): string {
  if (list.length === 0) throw new Error("pickPhrase: the list is empty");
  return list[hashSeed(seed) % list.length];
}
