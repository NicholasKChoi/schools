import { expect, test, type Page } from "@playwright/test";
import type { RoomView } from "../src/lib/game/types";
import {
  PASSWORD,
  bearer,
  createRoom,
  expectFitsBothThemes,
  expectStillUnderReducedMotion,
  joinPlayer,
} from "./helpers";

const PROMPTS = [{ text: "Name a fruit", answers: [{ text: "apple" }] }];

async function submitJoin(page: Page, password: string, name: string) {
  await page.getByLabel("Room password").fill(password);
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Dive in" }).click();
}

test("the not-found screen shows its heading and a way home, and fits both themes", async ({ page }) => {
  await page.goto("/r/short");

  await expect(
    page.getByRole("heading", { name: "No such room. Check the link, or the person who sent it." }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to the home page" })).toHaveAttribute("href", "/");
  await expectFitsBothThemes(page);
});

test("the join form shows the wrong_password message and fits both themes", async ({ page, request }) => {
  const { roomId } = await createRoom(request, { prompts: PROMPTS });
  await page.goto(`/r/${roomId}`);

  await expect(page.getByRole("button", { name: "Dive in" })).toHaveText("Dive in");
  await submitJoin(page, "not-the-password", "Avery");

  await expect(page.getByText("Wrong password. The host knows it.")).toBeVisible();
  await expectFitsBothThemes(page);
});

test("the join form shows the name_taken message and fits both themes", async ({ page, request }) => {
  const { roomId } = await createRoom(request, { prompts: PROMPTS });
  await joinPlayer(request, roomId, "Avery");
  await page.goto(`/r/${roomId}`);

  await submitJoin(page, PASSWORD, "avery");

  await expect(page.getByText("Someone here already has that name. Pick another.")).toBeVisible();
  await expectFitsBothThemes(page);
});

test("the removed notice shows with the join form and fits both themes", async ({ page, request }) => {
  const { roomId, hostToken } = await createRoom(request, { prompts: PROMPTS });
  await page.goto(`/r/${roomId}`);
  await submitJoin(page, PASSWORD, "Blake");
  await expect(page.getByRole("list", { name: "Players" }).getByText("Blake")).toBeVisible();

  const host = bearer("host", hostToken);
  const state = await request.get(`/api/rooms/${roomId}/state`, { headers: host });
  const { players } = (await state.json()) as RoomView;
  const blake = players.find((p) => p.name === "Blake");
  const removed = await request.post(`/api/rooms/${roomId}/remove`, {
    headers: host,
    data: { playerId: blake!.playerId },
  });
  expect(removed.status()).toBe(200);

  await expect(
    page.getByText("The host removed you from this room. Hall pass revoked. You can join again with a new name."),
  ).toBeVisible({ timeout: 10_000 });
  await expect(page.getByLabel("Room password")).toBeVisible();
  await expectFitsBothThemes(page);
});

test("the loading line shows while the room state is held, and is still under reduced motion", async ({
  page,
  request,
}) => {
  const { roomId, hostToken } = await createRoom(request, { prompts: PROMPTS });
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify({ role: "host", token: hostToken })],
  );
  await page.route(`**/api/rooms/${roomId}/state`, () => new Promise<void>(() => {}));
  await page.goto(`/r/${roomId}`);

  const status = page.getByRole("status");
  await expect(status).toHaveText("Finding the tank…");
  await expectStillUnderReducedMotion(page);
});
