import "server-only";
import { isClose, type ClosenessForm } from "./fuzzy";
import { normalizeAnswer, readableAnswer, typedAnswer } from "./normalize";
import { phraseSeed, pickPhrase, SCHOOLED_PHRASES } from "./phrases";
import type {
  MergeSuggestion,
  PlayerRecord,
  Prompt,
  RevealEntry,
  RoundReveal,
} from "./types";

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

/** One raw group, from its first member in join order. */
type GroupHead = {
  listed: boolean;
  normalized: string;
  typedLength: number;
  answer: string;
};

/** Every pair of unlisted groups whose normalized answers are close, each once with a < b, sorted. */
function closePairs(heads: readonly GroupHead[]): MergeSuggestion[] {
  const unlisted = heads
    .map((head, group) => ({ ...head, group }))
    .filter((head) => !head.listed);
  const answerOf = ({ answer }: GroupHead) => readableAnswer(answer) || answer;
  const formOf = ({ normalized, typedLength }: GroupHead): ClosenessForm => ({
    key: normalized,
    typedLength,
  });
  const pairs: MergeSuggestion[] = [];
  unlisted.forEach((a, i) => {
    for (const b of unlisted.slice(i + 1)) {
      if (isClose(formOf(a), formOf(b))) {
        pairs.push({ groups: [a.group, b.group], answers: [answerOf(a), answerOf(b)] });
      }
    }
  });
  return pairs;
}

export function computeReveal(input: RevealInput): RoundReveal {
  const index = buildAnswerIndex(input.prompt);
  const groupByKey = new Map<string, number>();
  const groupSizes: number[] = [];
  const heads: GroupHead[] = [];

  const grouped = input.players.map((player) => {
    const text = storedAnswer(input.answers, player.playerId);
    if (text === undefined) return { player, answer: null, group: null };
    const key = answerKey(text, index);
    const answer = displayText(text);
    let group = groupByKey.get(key);
    if (group === undefined) {
      group = groupByKey.size;
      groupByKey.set(key, group);
      groupSizes.push(0);
      const normalized = normalizeAnswer(text);
      heads.push({
        listed: index.has(normalized),
        normalized,
        typedLength: typedAnswer(text).length,
        answer,
      });
    }
    groupSizes[group] += 1;
    return { player, answer, group };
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

  const suggestions = closePairs(heads);
  return {
    roundIndex: input.roundIndex,
    entries: [...schooled, ...unschooled, ...unanswered],
    ...(suggestions.length > 0 && { suggestions }),
  };
}
