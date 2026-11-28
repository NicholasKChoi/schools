"use client";

import { useEffect, useState, type ReactNode } from "react";
import { reviewRound } from "@/lib/client/api";
import { useMounted } from "@/lib/client/use-mounted";
import type { RoomStateHook } from "@/lib/client/use-room-state";
import type { ReviewOp } from "@/lib/game/schemas";
import type { RoomView, Session } from "@/lib/game/types";

const NOT_SAVED_MESSAGE = "The review edit was not saved. Try again.";

export const BUTTON_CLASS =
  "rounded-lg border border-zinc-400 px-3 py-1 text-sm font-semibold disabled:opacity-60 dark:border-zinc-600";

export type Review = {
  selected: ReadonlySet<number>;
  busy: boolean;
  toggle: (group: number) => void;
  send: (op: ReviewOp) => void;
};

type HostReviewProps = Pick<RoomStateHook, "applyView" | "refresh"> & {
  view: RoomView;
  roomId: string;
  session: Session;
  roundIndex: number;
  children: (review: Review) => ReactNode;
};

function selectableGroups(view: RoomView): Set<number> {
  const groups = new Set<number>();
  for (const entry of view.reveal?.entries ?? []) {
    if (entry.answer !== null && !entry.rejected && entry.group !== null) groups.add(entry.group);
  }
  return groups;
}

export function HostReview(props: HostReviewProps) {
  return <ReviewState key={props.roundIndex} {...props} />;
}

function ReviewState({
  view,
  roomId,
  session,
  roundIndex,
  applyView,
  refresh,
  children,
}: HostReviewProps) {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useMounted();

  const selectable = selectableGroups(view);
  if ([...selected].some((group) => !selectable.has(group))) {
    setSelected(new Set([...selected].filter((group) => selectable.has(group))));
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(new Set());
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  function toggle(group: number) {
    const next = new Set(selected);
    if (!next.delete(group)) next.add(group);
    setSelected(next);
  }

  async function send(op: ReviewOp) {
    setBusy(true);
    setError(null);
    const result = await reviewRound(roomId, session, { roundIndex, op });
    if (!mounted.current) {
      if (result.ok || result.error.code === "stale_state" || result.error.code === "invalid_request") {
        refresh();
      }
      return;
    }
    setBusy(false);
    if (result.ok) {
      setSelected(new Set());
      applyView(result.data);
      return;
    }
    const { code, message } = result.error;
    if (code === "stale_state") {
      setSelected(new Set());
      refresh();
    } else if (code === "invalid_request") {
      setSelected(new Set());
      setError(message);
      refresh();
    } else if (code === "network_error") {
      setError(NOT_SAVED_MESSAGE);
    } else {
      setError(message);
    }
  }

  return (
    <>
      {children({ selected, busy, toggle, send })}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          className={BUTTON_CLASS}
          disabled={busy || selected.size < 2}
          onClick={() => send({ type: "merge", groups: [...selected] })}
        >
          Merge
        </button>
        {error !== null && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    </>
  );
}

const PRESSED_CLASS =
  "aria-pressed:border-zinc-800 aria-pressed:bg-zinc-800 aria-pressed:text-white dark:aria-pressed:border-zinc-200 dark:aria-pressed:bg-zinc-200 dark:aria-pressed:text-zinc-900";

export function SelectToggle({ review, group, label }: { review: Review; group: number; label: string }) {
  const isSelected = review.selected.has(group);
  return (
    <button
      type="button"
      className={`${BUTTON_CLASS} ${PRESSED_CLASS}`}
      aria-pressed={isSelected}
      aria-label={label}
      disabled={review.busy}
      onClick={() => review.toggle(group)}
    >
      {isSelected ? "Selected" : "Select"}
    </button>
  );
}

export function ReviewButton({
  review,
  op,
  text,
  label,
}: {
  review: Review;
  op: ReviewOp;
  text: string;
  label: string;
}) {
  return (
    <button
      type="button"
      className={BUTTON_CLASS}
      aria-label={label}
      disabled={review.busy}
      onClick={() => review.send(op)}
    >
      {text}
    </button>
  );
}
