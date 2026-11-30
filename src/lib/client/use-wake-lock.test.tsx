import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWakeLock } from "./use-wake-lock";

class FakeSentinel extends EventTarget {
  release = vi.fn(async () => {
    this.dispatchEvent(new Event("release"));
  });
}

type Request = {
  type: string;
  sentinel: FakeSentinel;
  resolve: () => void;
  reject: (e: unknown) => void;
};

let requests: Request[];
let visibility: DocumentVisibilityState;
let unhandled: unknown[];

function installWakeLock(deferred = false) {
  const request = vi.fn((type: string) => {
    const sentinel = new FakeSentinel();
    return new Promise<FakeSentinel>((resolve, reject) => {
      const entry = { type, sentinel, resolve: () => resolve(sentinel), reject };
      requests.push(entry);
      if (!deferred) entry.resolve();
    });
  });
  Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request } });
  return request;
}

async function flush() {
  await act(async () => {});
}

async function setVisibility(v: DocumentVisibilityState) {
  visibility = v;
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
}

/** What a browser does to the held lock when the tab is hidden. */
async function browserReleases(entry: Request) {
  await act(async () => entry.sentinel.dispatchEvent(new Event("release")));
}

const onUnhandled = (e: unknown) => unhandled.push(e);

beforeEach(() => {
  requests = [];
  unhandled = [];
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => visibility,
  });
  process.on("unhandledRejection", onUnhandled);
});

afterEach(async () => {
  cleanup();
  await new Promise((r) => setTimeout(r, 0));
  process.off("unhandledRejection", onUnhandled);
  Reflect.deleteProperty(navigator, "wakeLock");
});

describe("requesting", () => {
  it("requests one screen lock while active and none while inactive", async () => {
    const request = installWakeLock();
    renderHook(() => useWakeLock(false));
    await flush();
    expect(request).not.toHaveBeenCalled();

    renderHook(() => useWakeLock(true));
    await flush();
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith("screen");
  });

  it("requests again once after the browser releases it and the tab is visible", async () => {
    const request = installWakeLock();
    renderHook(() => useWakeLock(true));
    await flush();
    await browserReleases(requests[0]);
    await setVisibility("hidden");
    expect(request).toHaveBeenCalledTimes(1);
    await setVisibility("visible");
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("makes no second request on visibilitychange while a lock is held", async () => {
    const request = installWakeLock();
    renderHook(() => useWakeLock(true));
    await flush();
    await setVisibility("visible");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("makes no second request on visibilitychange while a request is pending", async () => {
    const request = installWakeLock(true);
    renderHook(() => useWakeLock(true));
    await setVisibility("visible");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("retries on a later visibilitychange after a rejected request", async () => {
    const request = installWakeLock(true);
    renderHook(() => useWakeLock(true));
    await act(async () => requests[0].reject(new DOMException("hidden", "NotAllowedError")));
    expect(request).toHaveBeenCalledTimes(1);
    await setVisibility("visible");
    expect(request).toHaveBeenCalledTimes(2);
  });
});

describe("releasing", () => {
  it("releases the held sentinel when active turns false", async () => {
    installWakeLock();
    const { rerender } = renderHook((p: { on: boolean }) => useWakeLock(p.on), {
      initialProps: { on: true },
    });
    await flush();
    expect(requests[0].sentinel.release).not.toHaveBeenCalled();
    rerender({ on: false });
    await flush();
    expect(requests[0].sentinel.release).toHaveBeenCalledTimes(1);
    await setVisibility("visible");
    expect(requests).toHaveLength(1);
  });

  it("releases the held sentinel on unmount", async () => {
    installWakeLock();
    const { unmount } = renderHook(() => useWakeLock(true));
    await flush();
    expect(requests[0].sentinel.release).not.toHaveBeenCalled();
    unmount();
    await flush();
    expect(requests[0].sentinel.release).toHaveBeenCalledTimes(1);
    await setVisibility("visible");
    expect(requests).toHaveLength(1);
  });

  it("releases a sentinel that resolves after active turned false", async () => {
    installWakeLock(true);
    const { rerender } = renderHook((p: { on: boolean }) => useWakeLock(p.on), {
      initialProps: { on: true },
    });
    rerender({ on: false });
    await act(async () => requests[0].resolve());
    expect(requests[0].sentinel.release).toHaveBeenCalledTimes(1);
  });

  it("releases a sentinel that resolves after unmount", async () => {
    installWakeLock(true);
    const { unmount } = renderHook(() => useWakeLock(true));
    unmount();
    await act(async () => requests[0].resolve());
    expect(requests[0].sentinel.release).toHaveBeenCalledTimes(1);
  });
});

describe("degrading silently", () => {
  it("renders and unmounts without throwing when navigator.wakeLock is missing", () => {
    expect(() => {
      const { unmount } = renderHook(() => useWakeLock(true));
      unmount();
    }).not.toThrow();
  });

  it("swallows a rejected request", async () => {
    installWakeLock(true);
    renderHook(() => useWakeLock(true));
    await act(async () => requests[0].reject(new DOMException("refused", "NotAllowedError")));
    await new Promise((r) => setTimeout(r, 0));
    expect(unhandled).toEqual([]);
  });

  it("swallows a rejected release", async () => {
    installWakeLock();
    const { unmount } = renderHook(() => useWakeLock(true));
    await flush();
    requests[0].sentinel.release.mockRejectedValueOnce(new Error("release failed"));
    unmount();
    await new Promise((r) => setTimeout(r, 0));
    expect(requests[0].sentinel.release).toHaveBeenCalledTimes(1);
    expect(unhandled).toEqual([]);
  });
});
