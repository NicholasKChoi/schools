import { expect, test, type APIRequestContext } from "@playwright/test";
import { createRoom } from "./helpers";

// The dev server inherits this process's environment, so the password it enforces is the one set here.
const configured = process.env.PACKS_PASSWORD?.trim() || undefined;

type Entry = { text: string; aliases?: string[] };
type Pack = { id: string; name: string; theme: string; prompts: { text: string; answers: Entry[] }[] };

const POP_CULTURE_PROMPTS: [string, number][] = [
  ["Name one of the Beatles", 4],
  ["Name a Spice Girl", 5],
  ["Name one of the six main characters on Friends", 6],
  ["Name one of the five Simpsons at home", 5],
  ["Name a Harry Potter book", 7],
  ["Name an actor who has played James Bond in the Eon films", 6],
  ["Name a Star Wars saga film", 9],
];

async function popCulture(request: APIRequestContext): Promise<Pack> {
  const res = await request.post("/api/packs", { data: { password: configured } });
  expect(res.status()).toBe(200);
  const pack = ((await res.json()) as { packs: Pack[] }).packs.find((p) => p.id === "pop-culture");
  expect(pack).toBeDefined();
  return pack!;
}

const forms = (entries: Entry[]) => entries.flatMap((e) => [e.text, ...(e.aliases ?? [])]).map((f) => f.toLowerCase());
const texts = (entries: Entry[]) => entries.map((e) => e.text.toLowerCase());

test.describe("the Pop culture pack over POST /api/packs", () => {
  test.skip(configured === undefined, "PACKS_PASSWORD is not set for this run");

  test("has the name, a theme about movies, TV, and music, and the seven prompts in order with their set sizes", async ({ request }) => {
    const pack = await popCulture(request);
    expect(pack.name).toBe("Pop culture");
    expect(pack.theme).toMatch(/movies/i);
    expect(pack.theme).toMatch(/tv/i);
    expect(pack.theme).toMatch(/music/i);
    expect(pack.theme).not.toContain("\n");
    expect(pack.prompts.map((p) => [p.text, p.answers.length])).toEqual(POP_CULTURE_PROMPTS);
  });

  test("a wrong password returns no pack content", async ({ request }) => {
    const res = await request.post("/api/packs", { data: { password: `${configured}x` } });
    expect(res.status()).toBe(403);
    const body = JSON.stringify(await res.json());
    expect(body).not.toContain("Beatles");
    expect(body).not.toContain("pop-culture");
  });

  test("the boundary cases are entries or aliases as fixed", async ({ request }) => {
    const pack = await popCulture(request);
    const byText = (text: string) => pack.prompts.find((p) => p.text === text)!.answers;
    const beatles = byText("Name one of the Beatles");
    const spice = byText("Name a Spice Girl");
    const friends = byText("Name one of the six main characters on Friends");
    const simpsons = byText("Name one of the five Simpsons at home");
    const books = byText("Name a Harry Potter book");
    const bonds = byText("Name an actor who has played James Bond in the Eon films");
    const films = byText("Name a Star Wars saga film");

    expect(forms(beatles)).not.toContain("pete best");
    expect(forms(beatles)).not.toContain("stuart sutcliffe");

    // A Spice nickname is another name for its member, never an entry of its own.
    for (const nickname of ["posh spice", "scary spice", "baby spice", "sporty spice", "ginger spice"]) {
      expect(texts(spice)).not.toContain(nickname);
      expect(forms(spice)).toContain(nickname);
    }

    expect(forms(friends)).not.toContain("gunther");
    expect(forms(friends)).not.toContain("janice");

    expect(forms(simpsons)).not.toContain("grandpa");

    expect(forms(books).some((f) => f.includes("cursed child"))).toBe(false);
    expect(forms(books).some((f) => f.includes("fantastic beasts"))).toBe(false);

    expect(forms(bonds)).not.toContain("barry nelson");
    expect(forms(bonds)).not.toContain("david niven");
    expect(texts(bonds)).toContain("george lazenby");

    expect(forms(films)).not.toContain("rogue one");
    expect(forms(films)).not.toContain("solo");
    expect(forms(films)).not.toContain("solo: a star wars story");
  });

  test("the pack's prompts are accepted as a new room's prompts", async ({ request }) => {
    const pack = await popCulture(request);
    const room = await createRoom(request, { prompts: pack.prompts });
    expect(room.roomId).toBeTruthy();
  });
});
