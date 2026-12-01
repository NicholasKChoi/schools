import { expect, test, type Locator } from "@playwright/test";
import { createRoom } from "./helpers";

const PROMPTS = [{ text: "Name a fruit", answers: [{ text: "apple" }] }];

async function expectEveryButtonNamedByItsText(buttons: Locator) {
  const count = await buttons.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const text = (await buttons.nth(i).innerText()).trim();
    expect(text).not.toBe("");
    await expect(buttons.nth(i)).toHaveAccessibleName(text);
  }
}

test("every button in the join form is named by its visible text, idle and after a wrong password", async ({
  page,
  request,
}) => {
  const { roomId } = await createRoom(request, { prompts: PROMPTS });
  await page.goto(`/r/${roomId}`);
  const form = page.locator("form").filter({ has: page.getByLabel("Room password") });

  await expect(page.getByLabel("Room password")).toBeVisible();
  await expectEveryButtonNamedByItsText(form.getByRole("button"));

  await page.getByLabel("Room password").fill("not-the-password");
  await page.getByLabel("Your name").fill("Avery");
  await page.getByRole("button", { name: "Dive in", exact: true }).click();
  await expect(page.getByText("Wrong password. The host knows it.")).toBeVisible();

  await expectEveryButtonNamedByItsText(form.getByRole("button"));
});
