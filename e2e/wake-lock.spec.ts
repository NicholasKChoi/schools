import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, advanceFromLobby, bearer, createRoom, joinPlayer } from "./helpers";

type WakeLog = {
  requests: string[];
  released: number;
  sentinels: { fireRelease(): void }[];
};

declare global {
  interface Window {
    __wake: WakeLog;
  }
}

/** Replaces navigator.wakeLock with a recorder; fireRelease mimics the browser dropping the lock on a hidden tab. */
async function installFakeWakeLock(page: Page) {
  await page.addInitScript(() => {
    const log: WakeLog = { requests: [], released: 0, sentinels: [] };
    window.__wake = log;
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        async request(type: string) {
          log.requests.push(type);
          const target = new EventTarget();
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            log.released += 1;
            target.dispatchEvent(new Event("release"));
          };
          log.sentinels.push({ fireRelease: finish });
          return Object.assign(target, { release: async () => finish() });
        },
      },
    });
  });
}

const requestCount = (page: Page) => page.evaluate(() => window.__wake.requests.length);
const releasedCount = (page: Page) => page.evaluate(() => window.__wake.released);

test("the screen lock is requested when the round starts, re-requested after a hide, and released when the round ends", async ({
  page,
  request,
}) => {
  await installFakeWakeLock(page);
  const { roomId, hostToken } = await createRoom(request, {
    prompts: [{ text: "Name a fruit", answers: [{ text: "apple" }] }],
  });
  const host = bearer("host", hostToken);

  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill("Avery");
  await page.getByRole("button", { name: "Dive in" }).click();
  await expect(page.getByText("Waiting for the host to start")).toBeVisible();
  expect(await requestCount(page)).toBe(0);

  await joinPlayer(request, roomId, "Blake");
  await advanceFromLobby(request, roomId, host);
  await expect(page.getByLabel("Your answer", { exact: true })).toBeVisible();
  await expect.poll(() => requestCount(page)).toBe(1);
  expect(await page.evaluate(() => window.__wake.requests[0])).toBe("screen");
  expect(await releasedCount(page)).toBe(0);

  // A visibilitychange while the lock is still held asks for nothing more.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(await requestCount(page)).toBe(1);

  await page.evaluate(() => window.__wake.sentinels[0].fireRelease());
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => requestCount(page)).toBe(2);

  const ended = await request.post(`/api/rooms/${roomId}/end`, {
    headers: host,
    data: { from: { phase: "answering", roundIndex: 0 } },
  });
  expect(ended.status()).toBe(200);
  await expect.poll(() => releasedCount(page)).toBe(2);
});
