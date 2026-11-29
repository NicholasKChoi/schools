import { expect, test, type APIRequestContext } from "@playwright/test";
import { createRoom } from "./helpers";

// The dev server inherits this process's environment, so the password it enforces is the one set here.
const configured = process.env.PACKS_PASSWORD?.trim() || undefined;

type Entry = { text: string; aliases?: string[] };
type Pack = { id: string; name: string; theme: string; prompts: { text: string; answers: Entry[] }[] };

const CLASSICS_PROMPTS: [string, number][] = [
  ["Name a planet in our solar system", 8],
  ["Name a continent", 7],
  ["Name a US state", 50],
  ["Name a month of the year", 12],
  ["Name a color of the rainbow", 7],
  ["Name a zodiac sign", 12],
  ["Name one of the Seven Dwarfs", 7],
];

async function unlockedPacks(request: APIRequestContext): Promise<Pack[]> {
  const res = await request.post("/api/packs", { data: { password: configured } });
  expect(res.status()).toBe(200);
  return ((await res.json()) as { packs: Pack[] }).packs;
}

const forms = (entries: Entry[]) => entries.flatMap((e) => [e.text, ...(e.aliases ?? [])]).map((f) => f.toLowerCase());

test.describe("the Classics pack over POST /api/packs", () => {
  test.skip(configured === undefined, "PACKS_PASSWORD is not set for this run");

  test("the unlocked list holds exactly one pack, Classics, with a theme and the seven prompts in order", async ({ request }) => {
    const packs = await unlockedPacks(request);
    expect(packs.map((p) => p.id)).toEqual(["classics"]);
    expect(packs[0].name).toBe("Classics");
    expect(packs[0].theme.trim().length).toBeGreaterThan(0);
    expect(packs[0].prompts.map((p) => [p.text, p.answers.length])).toEqual(CLASSICS_PROMPTS);
  });

  test("a wrong password returns no pack content", async ({ request }) => {
    const res = await request.post("/api/packs", { data: { password: `${configured}x` } });
    expect(res.status()).toBe(403);
    expect(JSON.stringify(await res.json())).not.toContain("Mercury");
  });

  test("the boundary cases are entries or aliases as fixed", async ({ request }) => {
    const [pack] = await unlockedPacks(request);
    const byText = (text: string) => pack.prompts.find((p) => p.text === text)!.answers;
    const planets = byText("Name a planet in our solar system");
    const continents = byText("Name a continent");
    const states = byText("Name a US state");
    const rainbow = byText("Name a color of the rainbow");
    const zodiac = byText("Name a zodiac sign");

    expect(forms(planets)).not.toContain("pluto");
    expect(continents.map((e) => e.text.toLowerCase())).not.toContain("oceania");
    expect(forms(states)).not.toContain("district of columbia");
    expect(forms(states)).not.toContain("puerto rico");
    expect(forms(states)).not.toContain("dc");
    expect(rainbow.map((e) => e.text)).toContain("Indigo");
    expect(forms(zodiac)).not.toContain("ophiuchus");
  });

  test("the pack's prompts are accepted as a new room's prompts", async ({ request }) => {
    const [pack] = await unlockedPacks(request);
    const room = await createRoom(request, { prompts: pack.prompts });
    expect(room.roomId).toBeTruthy();
  });
});
