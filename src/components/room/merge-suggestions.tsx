"use client";

import { useState } from "react";
import type { MergeSuggestion } from "@/lib/game/types";
import { BUTTON_CLASS, type Review } from "./review-controls";

type MergeSuggestionsProps = {
  suggestions: MergeSuggestion[] | undefined;
  review: Review;
};

const pairKey = ({ groups: [a, b] }: MergeSuggestion) => `${a}:${b}`;

/**
 * The server's close pairs, for the host to merge or ignore. Ignored pairs live in this component's
 * state, so they reset when `HostReview` remounts for a new round and are lost on reload.
 */
export function MergeSuggestions({ suggestions, review }: MergeSuggestionsProps) {
  const [ignored, setIgnored] = useState<ReadonlySet<string>>(new Set());
  const shown = (suggestions ?? []).filter((s) => !ignored.has(pairKey(s)));
  if (shown.length === 0) return null;

  return (
    <section className="flex flex-col gap-2 rounded-lg border border-dashed border-zinc-400 p-2 dark:border-zinc-600">
      <p className="font-semibold">Same answer?</p>
      <ul className="flex flex-col gap-2">
        {shown.map((suggestion) => {
          const key = pairKey(suggestion);
          const [a, b] = suggestion.answers;
          const pair = `${a} and ${b}`;
          return (
            <li key={key} className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{a}</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium">{b}</span>
              <button
                type="button"
                className={BUTTON_CLASS}
                aria-label={`Merge ${pair}`}
                disabled={review.busy}
                onClick={() => review.send({ type: "merge", groups: [...suggestion.groups] })}
              >
                Merge
              </button>
              <button
                type="button"
                className={BUTTON_CLASS}
                aria-label={`Ignore ${pair}`}
                onClick={() => setIgnored(new Set([...ignored, key]))}
              >
                Ignore
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
