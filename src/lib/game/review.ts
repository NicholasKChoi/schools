import "server-only";
import { GameError } from "./errors";
import { readableAnswer } from "./normalize";
import {
  phraseSeed,
  pickPhrase,
  REJECTED_PHRASES,
  SCHOOLED_PHRASES,
} from "./phrases";
import type { ReviewOp } from "./schemas";
import type { RevealEntry, RoundReveal, RoundReview } from "./types";

function baseEntry(entry: RevealEntry): RevealEntry {
  const { playerId, name, answer, group, schooled } = entry;
  return { playerId, name, answer, group, schooled };
}

/** Raw group number to the number of its cluster (the cluster's smallest raw group). */
function clusterNumbers(merges: readonly number[][]): Map<number, number> {
  const numbers = new Map<number, number>();
  for (const cluster of merges) {
    const smallest = Math.min(...cluster);
    for (const group of cluster) numbers.set(group, smallest);
  }
  return numbers;
}

function reviewedCluster(
  members: RevealEntry[],
  clusterNumber: number,
  merged: boolean,
  phraseFor: (group: number) => string,
): RevealEntry[] {
  if (members.length < 2) {
    return members.map((m) => ({ ...baseEntry(m), group: clusterNumber, schooled: false }));
  }
  const first = members[0];
  const heading = merged
    ? readableAnswer(first.answer as string) || (first.answer as string)
    : first.heading;
  const phrase = phraseFor(clusterNumber);
  return members.map((m) => ({
    ...baseEntry(m),
    group: clusterNumber,
    schooled: true,
    ...(heading !== undefined && { heading }),
    phrase,
    ...(merged && { merged: true as const }),
  }));
}

/**
 * The stored raw reveal with the host's review applied. Not the final view for `suggestions`: with
 * no review for its round it returns the raw reveal, pairs included, and with one it does not copy them;
 * `buildRoomView` sets them.
 */
export function applyReview(
  raw: RoundReveal,
  review: RoundReview | null,
  roomId: string,
): RoundReveal {
  if (review === null || review.roundIndex !== raw.roundIndex) return raw;
  const { roundIndex } = raw;
  const rejectedIds = new Set(review.rejected);
  const clusterOf = clusterNumbers(review.merges);

  const members = new Map<number, RevealEntry[]>();
  const unanswered: RevealEntry[] = [];
  const rejected: RevealEntry[] = [];
  for (const entry of raw.entries) {
    if (entry.answer === null || entry.group === null) unanswered.push(entry);
    else if (rejectedIds.has(entry.playerId)) rejected.push(entry);
    else {
      const cluster = clusterOf.get(entry.group) ?? entry.group;
      members.set(cluster, [...(members.get(cluster) ?? []), entry]);
    }
  }

  const phraseFor = (group: number) =>
    pickPhrase(phraseSeed(roomId, roundIndex, group), SCHOOLED_PHRASES);
  const clusters = [...members.entries()]
    .sort(([a], [b]) => a - b)
    .map(([clusterNumber, list]) =>
      reviewedCluster(
        // The sort is stable, so members of one raw group stay in raw order.
        [...list].sort((a, b) => (a.group as number) - (b.group as number)),
        clusterNumber,
        clusterOf.has(clusterNumber),
        phraseFor,
      ),
    )
    .flat();

  const rejectedPhrase = pickPhrase(
    phraseSeed(roomId, roundIndex, "rejected"),
    REJECTED_PHRASES,
  );
  return {
    roundIndex,
    entries: [
      ...clusters.filter((e) => e.schooled),
      ...clusters.filter((e) => !e.schooled),
      ...unanswered,
      ...rejected.map((e) => ({
        ...baseEntry(e),
        group: null,
        schooled: true,
        rejected: true as const,
        phrase: rejectedPhrase,
      })),
    ],
  };
}

const invalid = (message: string) => new GameError("invalid_request", message);

function requireRawGroup(raw: RoundReveal, group: number): void {
  if (!raw.entries.some((e) => e.group === group)) {
    throw invalid("That answer group is not in this round.");
  }
}

function requireRawPlayer(raw: RoundReveal, playerId: string, answered: boolean): void {
  const entry = raw.entries.find((e) => e.playerId === playerId);
  if (entry === undefined || (answered && entry.answer === null)) {
    throw invalid("That player has no answer in this round.");
  }
}

function merge(raw: RoundReveal, review: RoundReview, groups: number[]): RoundReview {
  for (const group of groups) requireRawGroup(raw, group);
  const listed = new Set(groups);
  const touched = review.merges.filter((c) => c.some((g) => listed.has(g)));
  const union = new Set([...listed, ...touched.flat()]);
  const alreadyOne = touched.length === 1 && touched[0].length === union.size;
  if (union.size < 2 || alreadyOne) return review;
  const merges = [
    ...review.merges.filter((c) => !touched.includes(c)),
    [...union].sort((a, b) => a - b),
  ].sort((a, b) => a[0] - b[0]);
  return { ...review, merges };
}

function split(raw: RoundReveal, review: RoundReview, group: number): RoundReview {
  requireRawGroup(raw, group);
  const merges = review.merges.filter((c) => !c.includes(group));
  return merges.length === review.merges.length ? review : { ...review, merges };
}

function setRejected(
  raw: RoundReveal,
  review: RoundReview,
  playerId: string,
  rejected: boolean,
): RoundReview {
  requireRawPlayer(raw, playerId, rejected);
  if (review.rejected.includes(playerId) === rejected) return review;
  const ids = new Set(review.rejected);
  if (rejected) ids.add(playerId);
  else ids.delete(playerId);
  return {
    ...review,
    rejected: raw.entries.map((e) => e.playerId).filter((id) => ids.has(id)),
  };
}

/**
 * Applies one host edit. Returns `current` itself (or the fresh empty review when `current` is null
 * or for another round) when the edit changes nothing, so a caller can detect a no-op by identity.
 * Validity is judged on the raw reveal, whatever the review already rejects.
 */
export function nextReview(
  raw: RoundReveal,
  current: RoundReview | null,
  op: ReviewOp,
): RoundReview {
  const review =
    current !== null && current.roundIndex === raw.roundIndex
      ? current
      : { roundIndex: raw.roundIndex, merges: [], rejected: [] };
  switch (op.type) {
    case "merge":
      return merge(raw, review, op.groups);
    case "split":
      return split(raw, review, op.group);
    case "reject":
      return setRejected(raw, review, op.playerId, true);
    case "unreject":
      return setRejected(raw, review, op.playerId, false);
  }
}

/** One drink per schooled entry (rejected and no-answer entries are schooled); a player with none has no key. */
export function roundDrinks(reveal: RoundReveal): Record<string, number> {
  const drinks = new Map<string, number>();
  for (const entry of reveal.entries) {
    if (entry.schooled) drinks.set(entry.playerId, (drinks.get(entry.playerId) ?? 0) + 1);
  }
  return Object.fromEntries(drinks);
}
