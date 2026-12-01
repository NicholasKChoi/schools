import { expect, test, type Page } from "@playwright/test";
import { MIN_PLAYERS_TO_START } from "../src/lib/game/limits";
import { PASSWORD, createRoom, joinPlayer, startRound } from "./helpers";

const PROMPTS = [{ text: "Name a fruit", answers: [{ text: "apple" }] }];

async function openAsHost(page: Page, roomId: string, hostToken: string) {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify({ role: "host", token: hostToken })],
  );
  await page.goto(`/r/${roomId}`);
}

test("the create form's prompt placeholders cycle by card index", async ({ page }) => {
  await page.goto("/");
  const placeholders: (string | null)[] = [];
  for (let n = 1; n <= 4; n++) {
    if (n > 1) await page.getByRole("button", { name: "Add prompt" }).click();
    placeholders.push(await page.getByLabel(`Prompt ${n} text`, { exact: true }).getAttribute("placeholder"));
  }
  expect(placeholders).toEqual(["Name a US state", "Name a pizza topping", "Name a sea creature", "Name a US state"]);
});

test("the create button reads Filling the tank while submitting, with the loader outside its name", async ({
  page,
}) => {
  await page.route("**/api/rooms", () => new Promise<void>(() => {}));
  await page.goto("/");
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Prompt 1 text", { exact: true }).fill("Name a fruit");
  const create = page.getByRole("button", { name: "Create room" });
  await expect(create).toHaveText("Create room");

  await create.press("Enter");

  const submitting = page.getByRole("button", { name: "Filling the tank…", exact: true });
  await expect(submitting).toBeDisabled();
});

test("a pending draft shows the acceptable-answers line", async ({ page }) => {
  await page.route("**/api/drafts", () => new Promise<void>(() => {}));
  await page.goto("/");
  await page.getByLabel("Prompt 1 text", { exact: true }).fill("Name a fruit");
  await page.getByRole("button", { name: /^Draft prompt 1 answers$/ }).click();

  await expect(page.getByText("Making a list of acceptable answers…")).toBeVisible();
  await expect(page.getByText("Drafting…")).toHaveCount(0);
});

test("the join button's accessible name follows its visible text from Dive in to Diving in", async ({ page, request }) => {
  const { roomId } = await createRoom(request, { prompts: PROMPTS });
  await page.route(`**/api/rooms/${roomId}/join`, () => new Promise<void>(() => {}));
  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill("Avery");
  await page.getByRole("button", { name: "Dive in", exact: true }).click();

  const diving = page.getByRole("button", { name: "Diving in…", exact: true });
  await expect(diving).toHaveText("Diving in…");
  await expect(diving).toBeDisabled();
});

test("a wrong password focuses the password field and a taken name focuses the name field", async ({
  page,
  request,
}) => {
  const { roomId } = await createRoom(request, { prompts: PROMPTS });
  await joinPlayer(request, roomId, "Avery");
  await page.goto(`/r/${roomId}`);
  await page.getByLabel("Room password").fill("nope");
  await page.getByLabel("Your name").fill("Blake");
  await page.getByRole("button", { name: "Dive in" }).click();
  await expect(page.getByText("Wrong password. The host knows it.")).toBeVisible();
  await expect(page.getByLabel("Room password")).toBeFocused();

  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill("avery");
  await page.getByRole("button", { name: "Dive in" }).click();
  await expect(page.getByText("Someone here already has that name. Pick another.")).toBeVisible();
  await expect(page.getByLabel("Your name")).toBeFocused();
});

test("the removed notice goes away once the player joins again", async ({ page, request }) => {
  const { roomId, hostToken } = await createRoom(request, { prompts: PROMPTS });
  const avery = await joinPlayer(request, roomId, "Avery");
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`schools:session:${roomId.toLowerCase()}`, JSON.stringify({ role: "player", playerId: avery.playerId, token: avery.token })],
  );
  await page.goto(`/r/${roomId}`);
  await expect(page.getByRole("list", { name: "Players" }).getByText("Avery")).toBeVisible();

  const removed = await request.post(`/api/rooms/${roomId}/remove`, {
    headers: { authorization: `Bearer host.${hostToken}` },
    data: { playerId: avery.playerId },
  });
  expect(removed.status()).toBe(200);

  const notice = page.getByText("Hall pass revoked.");
  await expect(notice).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText("You can join again with a new name.")).toBeVisible();

  await page.getByLabel("Room password").fill(PASSWORD);
  await page.getByLabel("Your name").fill("Avery Again");
  await page.getByRole("button", { name: "Dive in" }).click();
  await expect(page.getByRole("list", { name: "Players" }).getByText("Avery Again")).toBeVisible();
  await expect(notice).toHaveCount(0);
});

test("the host sees the too-few-players line until enough players join", async ({ page, request }) => {
  expect(MIN_PLAYERS_TO_START).toBeGreaterThan(1);
  const { roomId, hostToken } = await createRoom(request, { prompts: PROMPTS });
  await openAsHost(page, roomId, hostToken);

  const line = page.getByText(
    `Waiting for at least ${MIN_PLAYERS_TO_START} players to join. A school of one is just a fish.`,
  );
  await expect(line).toBeVisible({ timeout: 10_000 });

  for (let n = 1; n <= MIN_PLAYERS_TO_START; n++) await joinPlayer(request, roomId, `Player ${n}`);

  await expect(line).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByRole("button", { name: "Start game" })).toBeEnabled();
});

test("the open End game and Remove confirmations use the new labels", async ({ page, request }) => {
  const { roomId, hostToken } = await startRound(request, { prompts: PROMPTS }, ["Avery", "Blake"]);
  await openAsHost(page, roomId, hostToken);

  await page.getByRole("button", { name: "End game", exact: true }).click();
  await expect(page.getByRole("button", { name: "Yes, end it", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Never mind", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Never mind", exact: true }).click();

  await page.getByRole("button", { name: "Remove Blake", exact: true }).click();
  const confirm = page.getByRole("button", { name: "Confirm remove Blake" });
  await expect(confirm).toHaveText("Remove them");
  await expect(page.getByRole("button", { name: "Never mind", exact: true })).toBeVisible();
});

test("the reconnect line shows when the room state cannot be reached", async ({ page, request }) => {
  const { roomId, hostToken } = await createRoom(request, { prompts: PROMPTS });
  await page.route(`**/api/rooms/${roomId}/state`, (route) => route.abort());
  await openAsHost(page, roomId, hostToken);

  await expect(page.getByRole("status")).toHaveText("Lost you for a second. Looking.", { timeout: 15_000 });
});

test("the page description and How to play carry no drinking", async ({ page }) => {
  await page.goto("/");

  const description = await page.locator('meta[name="description"]').getAttribute("content");
  expect(description).toBe(
    "A party game: everyone answers the same prompt, and anyone who names the same thing as someone else got schooled.",
  );
  const howTo = (await page.locator("body").textContent()) ?? "";
  expect(howTo).toContain("Match someone and you joined a school. You got schooled.");
  expect(howTo).toContain("No answer counts as schooled too.");
  expect(howTo.toLowerCase()).not.toContain("drink");
});
