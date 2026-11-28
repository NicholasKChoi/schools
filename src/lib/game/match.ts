import "server-only";
import { normalizeAnswer, readableAnswer } from "./normalize";
import { phraseSeed, pickPhrase, SCHOOLED_PHRASES } from "./phrases";
import type { PlayerRecord, Prompt, RevealEntry, RoundReveal } from "./types";

/** Normalized entry name or alias to the lowest entry index that lists it. */
export type AnswerIndex = ReadonlyMap<string, number>;

export type RevealInput = {
  roomId: string;
  roundIndex: number;
  prompt: Prompt;
  /** The round's players in join order. */
  players: readonly PlayerRecord[];
  /** Player id to the stored answer text. */
  answers: Readonly<Record<string, string>>;
};

export function buildAnswerIndex(prompt: Prompt): AnswerIndex {
  const index = new Map<string, number>();
  prompt.answers.forEach((answer, i) => {
    for (const form of [answer.text, ...(answer.aliases ?? [])]) {
      const normalized = normalizeAnswer(form);
      if (normalized !== "" && !index.has(normalized)) index.set(normalized, i);
    }
  });
  return index;
}

export function answerKey(text: string, index: AnswerIndex): string {
  const normalized = normalizeAnswer(text);
  const listed = index.get(normalized);
  return listed === undefined ? `n:${normalized}` : `a:${listed}`;
}

function displayText(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

function storedAnswer(
  answers: RevealInput["answers"],
  playerId: string,
): string | undefined {
  return Object.prototype.hasOwnProperty.call(answers, playerId)
    ? answers[playerId]
    : undefined;
}

export function computeReveal(input: RevealInput): RoundReveal {
  const index = buildAnswerIndex(input.prompt);
  const groupByKey = new Map<string, number>();
  const groupSizes: number[] = [];

  const grouped = input.players.map((player) => {
    const text = storedAnswer(input.answers, player.playerId);
    if (text === undefined) return { player, answer: null, group: null };
    const key = answerKey(text, index);
    let group = groupByKey.get(key);
    if (group === undefined) {
      group = groupByKey.size;
      groupByKey.set(key, group);
      groupSizes.push(0);
    }
    groupSizes[group] += 1;
    return { player, answer: displayText(text), group };
  });

  const entries: RevealEntry[] = grouped.map(({ player, answer, group }) => ({
    playerId: player.playerId,
    name: player.name,
    answer,
    group,
    schooled: group === null || groupSizes[group] > 1,
  }));

  // The sort is stable, so members of a group stay in join order.
  const schooled = entries
    .filter((entry) => entry.schooled && entry.answer !== null)
    .sort((a, b) => (a.group ?? 0) - (b.group ?? 0));
  const unschooled = entries.filter(
    (entry) => !entry.schooled && entry.answer !== null,
  );
  const headings = new Map<number, string>();
  const phrases = new Map<number, string>();
  for (const entry of schooled) {
    const group = entry.group as number;
    let heading = headings.get(group);
    if (heading === undefined) {
      const first = entry.answer as string;
      heading = readableAnswer(first) || first;
      headings.set(group, heading);
    }
    entry.heading = heading;
    let phrase = phrases.get(group);
    if (phrase === undefined) {
      phrase = pickPhrase(
        phraseSeed(input.roomId, input.roundIndex, group),
        SCHOOLED_PHRASES,
      );
      phrases.set(group, phrase);
    }
    entry.phrase = phrase;
  }
  const unanswered = entries.filter((entry) => entry.answer === null);
  const noAnswerPhrase = pickPhrase(
    phraseSeed(input.roomId, input.roundIndex, "none"),
    SCHOOLED_PHRASES,
  );
  for (const entry of unanswered) entry.phrase = noAnswerPhrase;

  return {
    roundIndex: input.roundIndex,
    entries: [...schooled, ...unschooled, ...unanswered],
  };
}
