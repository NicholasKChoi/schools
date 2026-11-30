import { useEffect } from "react";

async function releaseQuietly(sentinel: WakeLockSentinel): Promise<void> {
  try {
    await sentinel.release();
  } catch {
    // A failed release leaves nothing for the player to act on.
  }
}

/** Keeps the screen on while `active`; where the browser lacks or refuses the lock, nothing happens. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let cancelled = false;
    let pending = false;
    let held: WakeLockSentinel | null = null;

    async function acquire() {
      if (held !== null || pending) return;
      pending = true;
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) {
          await releaseQuietly(sentinel);
          return;
        }
        held = sentinel;
        // A browser drops the lock when the tab is hidden, and a released sentinel cannot be reused.
        sentinel.addEventListener("release", () => {
          if (held === sentinel) held = null;
        });
      } catch {
        // Refused (for example while hidden); the next visibilitychange retries.
      } finally {
        pending = false;
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") void acquire();
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    void acquire();
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (held !== null) void releaseQuietly(held);
      held = null;
    };
  }, [active]);
}
