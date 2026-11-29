// @vitest-environment node
import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import { MAX_PROMPTS } from "@/lib/game/limits";
import { normalizeAnswer } from "@/lib/game/normalize";
import { formatAnswerLines, parseAnswerLines } from "@/lib/game/parse-answer-lines";
import { CreateRoomRequestSchema } from "@/lib/game/schemas";
import type { Prompt } from "@/lib/game/types";
import { CLASSICS_PACK } from "./classics";
import { PROMPT_PACKS, getPack } from "./index";
import { POP_CULTURE_PACK } from "./pop-culture";
import { PACK_ID_PATTERN, PACK_MAX_ENTRIES, type PromptPack } from "./types";

const NAME_MAX_LEN = 30;
const THEME_MAX_LEN = 80;
const roomPromptRule = CreateRoomRequestSchema.shape.prompts.element;

type Rule =
  | "prompt-schema"
  | "entry-count"
  | "shared-form"
  | "empty-aliases"
  | "round-trip"
  | "prompt-count"
  | "duplicate-prompt"
  | "id-pattern"
  | "name-length"
  | "theme-length"
  | "theme-line"
  | "duplicate-id";

function checkPrompt(prompt: Prompt): Rule[] {
  const broken: Rule[] = [];
  if (!roomPromptRule.safeParse(prompt).success) broken.push("prompt-schema");
  if (prompt.answers.length < 1 || prompt.answers.length > PACK_MAX_ENTRIES) {
    broken.push("entry-count");
  }
  const forms = prompt.answers.flatMap((a) => [a.text, ...(a.aliases ?? [])]);
  if (new Set(forms.map(normalizeAnswer)).size !== forms.length) broken.push("shared-form");
  if (prompt.answers.some((a) => "aliases" in a && a.aliases?.length === 0)) {
    broken.push("empty-aliases");
  }
  if (!isDeepStrictEqual(parseAnswerLines(formatAnswerLines(prompt.answers)), prompt.answers)) {
    broken.push("round-trip");
  }
  return broken;
}

function checkPack(pack: PromptPack): Rule[] {
  const broken = new Set<Rule>(pack.prompts.flatMap(checkPrompt));
  if (pack.prompts.length !== MAX_PROMPTS) broken.add("prompt-count");
  if (new Set(pack.prompts.map((p) => normalizeAnswer(p.text))).size !== pack.prompts.length) {
    broken.add("duplicate-prompt");
  }
  if (!PACK_ID_PATTERN.test(pack.id)) broken.add("id-pattern");
  if (pack.name.length < 1 || pack.name.length > NAME_MAX_LEN) broken.add("name-length");
  if (pack.theme.length < 1 || pack.theme.length > THEME_MAX_LEN) broken.add("theme-length");
  if (/[\r\n]/.test(pack.theme)) broken.add("theme-line");
  return [...broken];
}

function checkPackList(packs: readonly PromptPack[]): Rule[] {
  return new Set(packs.map((p) => p.id)).size === packs.length ? [] : ["duplicate-id"];
}

const PROMPT_TEXTS = [
  "Name a planet",
  "Name a colour",
  "Name a fruit",
  "Name a sport",
  "Name an ocean",
  "Name a dog breed",
  "Name a capital city",
];

function validPack(id = "classics"): PromptPack {
  return {
    id,
    name: "Classics",
    theme: "Everyday categories everyone knows",
    prompts: PROMPT_TEXTS.map((text) => ({
      text,
      answers: [{ text: "Alpha" }, { text: "Beta", aliases: ["Bravo", "B"] }, { text: "Gamma" }],
    })),
  };
}

function withFirstAnswers(answers: Prompt["answers"]): PromptPack {
  const pack = validPack();
  return { ...pack, prompts: [{ ...pack.prompts[0], answers }, ...pack.prompts.slice(1)] };
}

const manyEntries = (n: number) => Array.from({ length: n }, (_, i) => ({ text: `Entry ${i + 1}` }));

describe("checkPack", () => {
  it("accepts a valid pack", () => {
    expect(checkPack(validPack())).toEqual([]);
  });

  it("accepts PACK_MAX_ENTRIES entries in one prompt", () => {
    expect(checkPack(withFirstAnswers(manyEntries(PACK_MAX_ENTRIES)))).toEqual([]);
  });

  it.each<[string, PromptPack, Rule[]]>([
    [
      "a blank prompt text",
      { ...validPack(), prompts: [{ text: "   ", answers: [{ text: "Alpha" }] }, ...validPack().prompts.slice(1)] },
      ["prompt-schema"],
    ],
    ["more than PACK_MAX_ENTRIES entries", withFirstAnswers(manyEntries(PACK_MAX_ENTRIES + 1)), ["entry-count"]],
    ["an empty entry list", withFirstAnswers([]), ["entry-count"]],
    [
      "a name and an alias sharing a key",
      withFirstAnswers([{ text: "Mars" }, { text: "Red planet", aliases: ["the Mars"] }]),
      ["shared-form"],
    ],
    [
      "two aliases of different entries sharing a key",
      withFirstAnswers([{ text: "Mars", aliases: ["Red Planet"] }, { text: "Ares", aliases: ["red planets"] }]),
      ["shared-form"],
    ],
    [
      "an entry with an empty aliases key",
      withFirstAnswers([{ text: "Mars", aliases: [] }, { text: "Venus" }]),
      ["empty-aliases", "round-trip"],
    ],
    ["an answer with a doubled inner space", withFirstAnswers([{ text: "New  York" }]), ["round-trip"]],
    ["fewer than MAX_PROMPTS prompts", { ...validPack(), prompts: validPack().prompts.slice(1) }, ["prompt-count"]],
    [
      "more than MAX_PROMPTS prompts",
      { ...validPack(), prompts: [...validPack().prompts, { text: "Name a river", answers: [{ text: "Nile" }] }] },
      ["prompt-count"],
    ],
    [
      "two prompts equal after normalizeAnswer",
      {
        ...validPack(),
        prompts: [
          validPack().prompts[0],
          { text: "name a  PLANET!", answers: [{ text: "Mars" }] },
          ...validPack().prompts.slice(2),
        ],
      },
      ["duplicate-prompt"],
    ],
    ["an uppercase id", validPack("Classics"), ["id-pattern"]],
    ["an id with a trailing hyphen", validPack("classics-"), ["id-pattern"]],
    ["an empty name", { ...validPack(), name: "" }, ["name-length"]],
    ["a name over 30 chars", { ...validPack(), name: "n".repeat(NAME_MAX_LEN + 1) }, ["name-length"]],
    ["an empty theme", { ...validPack(), theme: "" }, ["theme-length"]],
    ["a theme over 80 chars", { ...validPack(), theme: "t".repeat(THEME_MAX_LEN + 1) }, ["theme-length"]],
    ["a theme with a newline", { ...validPack(), theme: "Two\nlines" }, ["theme-line"]],
  ])("reports %s", (_name, pack, broken) => {
    expect(checkPack(pack)).toEqual(broken);
  });

  it("accepts a 30-char name and an 80-char theme", () => {
    const pack = { ...validPack(), name: "n".repeat(NAME_MAX_LEN), theme: "t".repeat(THEME_MAX_LEN) };
    expect(checkPack(pack)).toEqual([]);
  });
});

describe("checkPackList", () => {
  it.each<[string, PromptPack[], Rule[]]>([
    ["distinct ids", [validPack("classics"), validPack("pop-culture")], []],
    ["a duplicate id", [validPack("classics"), validPack("pop-culture"), validPack("classics")], ["duplicate-id"]],
  ])("reports %s", (_name, packs, broken) => {
    expect(checkPackList(packs)).toEqual(broken);
  });
});

describe("shipped packs", () => {
  it("each pass every rule, with unique ids", () => {
    expect(PROMPT_PACKS.length).toBeGreaterThanOrEqual(2);
    for (const pack of PROMPT_PACKS) expect(checkPack(pack), pack.id).toEqual([]);
    expect(checkPackList(PROMPT_PACKS)).toEqual([]);
  });
});

describe("Classics", () => {
  const SET_SIZES: [string, number][] = [
    ["Name a planet in our solar system", 8],
    ["Name a continent", 7],
    ["Name a US state", 50],
    ["Name a month of the year", 12],
    ["Name a color of the rainbow", 7],
    ["Name a zodiac sign", 12],
    ["Name one of the Seven Dwarfs", 7],
  ];

  it("is in PROMPT_PACKS and found by id", () => {
    expect(PROMPT_PACKS).toContain(CLASSICS_PACK);
    expect(getPack("classics")).toBe(CLASSICS_PACK);
  });

  it("has one prompt per row below, in order", () => {
    expect(CLASSICS_PACK.prompts.map((p) => p.text)).toEqual(SET_SIZES.map(([text]) => text));
  });

  it.each(SET_SIZES)("%s lists %i entries", (text, size) => {
    const prompt = CLASSICS_PACK.prompts.find((p) => p.text === text);
    expect(prompt?.answers).toHaveLength(size);
  });
});

describe("Pop culture", () => {
  const SET_SIZES: [string, number][] = [
    ["Name one of the Beatles", 4],
    ["Name a Spice Girl", 5],
    ["Name one of the six main characters on Friends", 6],
    ["Name one of the five Simpsons at home", 5],
    ["Name a Harry Potter book", 7],
    ["Name an actor who has played James Bond in the Eon films", 6],
    ["Name a Star Wars saga film", 9],
  ];

  it("is in PROMPT_PACKS after Classics and found by id", () => {
    expect(PROMPT_PACKS.map((p) => p.id)).toEqual(["classics", "pop-culture"]);
    expect(getPack("pop-culture")).toBe(POP_CULTURE_PACK);
  });

  it("has one prompt per row below, in order", () => {
    expect(POP_CULTURE_PACK.prompts.map((p) => p.text)).toEqual(SET_SIZES.map(([text]) => text));
  });

  it.each(SET_SIZES)("%s lists %i entries", (text, size) => {
    const prompt = POP_CULTURE_PACK.prompts.find((p) => p.text === text);
    expect(prompt?.answers).toHaveLength(size);
  });
});

describe("getPack", () => {
  const packs = [validPack("classics"), validPack("pop-culture")];

  it.each<[string, string, PromptPack | undefined]>([
    ["a known id", "pop-culture", packs[1]],
    ["an unknown id", "sports", undefined],
    ["a mixed-case form of a known id", "Pop-Culture", undefined],
  ])("returns the right result for %s", (_name, id, expected) => {
    expect(getPack(id, packs)).toBe(expected);
  });
});
