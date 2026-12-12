// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  ANSWER_MAX_LEN,
  MAX_ACCEPTED_PER_PROMPT,
  MAX_ALIASES_PER_ENTRY,
  MAX_PLAYERS,
  MAX_PROMPTS,
  NAME_MAX_LEN,
  PASSWORD_MAX_LEN,
  PROMPT_MAX_LEN,
  SAVED_PACK_NAME_MAX_LEN,
  TIMER_OPTIONS,
} from "./limits";
import {
  AdvanceRequestSchema,
  CreateRoomRequestSchema,
  EndRequestSchema,
  EndRoundRequestSchema,
  JoinRoomRequestSchema,
  PromptListSchema,
  RemovePlayerRequestSchema,
  ReviewRequestSchema,
  SavedPackSchema,
  SavedPacksFileSchema,
  SkipRequestSchema,
  SubmitAnswerRequestSchema,
  normalizeName,
  normalizePackName,
} from "./schemas";

const prompt = { text: "Name a fruit", answers: [{ text: "apple" }] };
const create = (over: Record<string, unknown> = {}) => ({
  password: "pizza",
  timerSeconds: 60,
  prompts: [prompt],
  ...over,
});
const withPrompt = (over: Record<string, unknown>) =>
  create({ prompts: [{ ...prompt, ...over }] });
const answers = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ text: `a${i}` }));
const aliasList = (n: number) => Array.from({ length: n }, (_, i) => `alias${i}`);
const prompts = (n: number) => Array.from({ length: n }, () => prompt);

describe("CreateRoomRequestSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["password at the limit", create({ password: "p".repeat(PASSWORD_MAX_LEN) }), true],
    ["password one past the limit", create({ password: "p".repeat(PASSWORD_MAX_LEN + 1) }), false],
    ["empty password", create({ password: "" }), false],
    ["whitespace-only password", create({ password: "   " }), false],
    ["padded password at the limit", create({ password: ` ${"p".repeat(PASSWORD_MAX_LEN)} ` }), true],
    ["prompt text at the limit", withPrompt({ text: "t".repeat(PROMPT_MAX_LEN) }), true],
    ["prompt text one past the limit", withPrompt({ text: "t".repeat(PROMPT_MAX_LEN + 1) }), false],
    ["whitespace-only prompt text", withPrompt({ text: "  \t " }), false],
    ["padded prompt text at the limit", withPrompt({ text: ` ${"t".repeat(PROMPT_MAX_LEN)} ` }), true],
    ["answer text at the limit", withPrompt({ answers: [{ text: "x".repeat(ANSWER_MAX_LEN) }] }), true],
    ["answer text one past the limit", withPrompt({ answers: [{ text: "x".repeat(ANSWER_MAX_LEN + 1) }] }), false],
    ["whitespace-only answer text", withPrompt({ answers: [{ text: "   " }] }), false],
    ["padded answer text at the limit", withPrompt({ answers: [{ text: ` ${"x".repeat(ANSWER_MAX_LEN)} ` }] }), true],
    ["accepted answers at the limit", withPrompt({ answers: answers(MAX_ACCEPTED_PER_PROMPT) }), true],
    ["accepted answers one past the limit", withPrompt({ answers: answers(MAX_ACCEPTED_PER_PROMPT + 1) }), false],
    ["entry with an empty aliases list", withPrompt({ answers: [{ text: "New York", aliases: [] }] }), true],
    ["aliases at the limit", withPrompt({ answers: [{ text: "A", aliases: aliasList(MAX_ALIASES_PER_ENTRY) }] }), true],
    ["aliases one past the limit", withPrompt({ answers: [{ text: "A", aliases: aliasList(MAX_ALIASES_PER_ENTRY + 1) }] }), false],
    ["alias text at the limit", withPrompt({ answers: [{ text: "A", aliases: ["x".repeat(ANSWER_MAX_LEN)] }] }), true],
    ["alias text one past the limit", withPrompt({ answers: [{ text: "A", aliases: ["x".repeat(ANSWER_MAX_LEN + 1)] }] }), false],
    ["empty alias", withPrompt({ answers: [{ text: "A", aliases: [""] }] }), false],
    ["whitespace-only alias", withPrompt({ answers: [{ text: "A", aliases: ["  "] }] }), false],
    ["| in an answer name", withPrompt({ answers: [{ text: "A|B" }] }), false],
    ["| in an alias", withPrompt({ answers: [{ text: "A", aliases: ["B|C"] }] }), false],
    ["zero accepted answers", withPrompt({ answers: [] }), true],
    ["prompts at the limit", create({ prompts: prompts(MAX_PROMPTS) }), true],
    ["prompts one past the limit", create({ prompts: prompts(MAX_PROMPTS + 1) }), false],
    ["no prompts", create({ prompts: [] }), false],
    ["timer outside the options", create({ timerSeconds: 61 }), false],
    ["timer as a string", create({ timerSeconds: "60" }), false],
  ])("%s", (_name, input, accepted) => {
    expect(CreateRoomRequestSchema.safeParse(input).success).toBe(accepted);
  });

  it.each(TIMER_OPTIONS)("accepts timer option %i", (timerSeconds) => {
    expect(CreateRoomRequestSchema.safeParse(create({ timerSeconds })).success).toBe(true);
  });

  it("parses padded values to their trimmed strings", () => {
    const parsed = CreateRoomRequestSchema.parse({
      password: ` ${"p".repeat(PASSWORD_MAX_LEN)} `,
      timerSeconds: 30,
      prompts: [{ text: ` ${"t".repeat(PROMPT_MAX_LEN)} `, answers: [{ text: ` ${"x".repeat(ANSWER_MAX_LEN)} ` }] }],
    });
    expect(parsed.password).toBe("p".repeat(PASSWORD_MAX_LEN));
    expect(parsed.prompts[0].text).toBe("t".repeat(PROMPT_MAX_LEN));
    expect(parsed.prompts[0].answers[0].text).toBe("x".repeat(ANSWER_MAX_LEN));
  });

  it("carries aliases through the parse, trimmed", () => {
    const parsed = CreateRoomRequestSchema.parse(
      withPrompt({ answers: [{ text: "New York", aliases: [" NYC ", "NY"] }, { text: "Ohio" }] }),
    );
    expect(parsed.prompts[0].answers).toEqual([
      { text: "New York", aliases: ["NYC", "NY"] },
      { text: "Ohio" },
    ]);
  });

  it.each<[string, Record<string, unknown>, (string | number)[]]>([
    ["a | in a name", { text: "A|B" }, ["prompts", 0, "answers", 1, "text"]],
    ["a | in an alias", { text: "A", aliases: ["ok", "B|C"] }, ["prompts", 0, "answers", 1, "aliases", 1]],
    ["too many aliases", { text: "A", aliases: aliasList(MAX_ALIASES_PER_ENTRY + 1) }, ["prompts", 0, "answers", 1, "aliases"]],
  ])("puts the issue for %s on that entry's path", (_name, entry, path) => {
    const result = CreateRoomRequestSchema.safeParse(
      withPrompt({ answers: [{ text: "first" }, entry] }),
    );
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path)).toEqual([path]);
  });

  it("strips an unknown key without rejecting", () => {
    const parsed = CreateRoomRequestSchema.parse(create({ hostName: "Ann" }));
    expect(parsed).not.toHaveProperty("hostName");
    expect(parsed.password).toBe("pizza");
  });
});

describe("limits", () => {
  it("match the design values", () => {
    expect([MAX_PROMPTS, MAX_ACCEPTED_PER_PROMPT, MAX_ALIASES_PER_ENTRY]).toEqual([7, 250, 5]);
  });
});

describe("JoinRoomRequestSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["empty strings", { password: "", name: "" }, true],
    ["over-long strings", { password: "p".repeat(500), name: "n".repeat(500) }, true],
    ["non-string name", { password: "x", name: 42 }, false],
    ["non-string password", { password: null, name: "x" }, false],
    ["missing name", { password: "x" }, false],
  ])("%s", (_name, input, accepted) => {
    expect(JoinRoomRequestSchema.safeParse(input).success).toBe(accepted);
  });

  it("does not trim", () => {
    expect(JoinRoomRequestSchema.parse({ password: " a ", name: " b " })).toEqual({
      password: " a ",
      name: " b ",
    });
  });
});

describe("SubmitAnswerRequestSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["round 0", { roundIndex: 0, text: "x" }, true],
    ["negative round", { roundIndex: -1, text: "x" }, false],
    ["fractional round", { roundIndex: 1.5, text: "x" }, false],
    ["whitespace-only text", { roundIndex: 0, text: "  " }, false],
    ["text at the limit", { roundIndex: 0, text: "x".repeat(ANSWER_MAX_LEN) }, true],
    ["text one past the limit", { roundIndex: 0, text: "x".repeat(ANSWER_MAX_LEN + 1) }, false],
    ["padded text at the limit", { roundIndex: 0, text: ` ${"x".repeat(ANSWER_MAX_LEN)} ` }, true],
    ["confirmUnlisted true", { roundIndex: 0, text: "x", confirmUnlisted: true }, true],
    ["confirmUnlisted false", { roundIndex: 0, text: "x", confirmUnlisted: false }, true],
    ["confirmUnlisted not a boolean", { roundIndex: 0, text: "x", confirmUnlisted: "yes" }, false],
  ])("%s", (_name, input, accepted) => {
    expect(SubmitAnswerRequestSchema.safeParse(input).success).toBe(accepted);
  });

  it("parses the text trimmed", () => {
    expect(SubmitAnswerRequestSchema.parse({ roundIndex: 2, text: "  hi " })).toEqual({
      roundIndex: 2,
      text: "hi",
    });
  });
});

describe("AdvanceRequestSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["lobby with null", { from: { phase: "lobby", roundIndex: null } }, true],
    ["revealed with 0", { from: { phase: "revealed", roundIndex: 0 } }, true],
    ["revealed with 7", { from: { phase: "revealed", roundIndex: 7 } }, true],
    ["answering", { from: { phase: "answering", roundIndex: 0 } }, false],
    ["ended", { from: { phase: "ended", roundIndex: null } }, false],
    ["lobby with a number", { from: { phase: "lobby", roundIndex: 0 } }, false],
    ["revealed with null", { from: { phase: "revealed", roundIndex: null } }, false],
    ["revealed with a negative", { from: { phase: "revealed", roundIndex: -1 } }, false],
    ["revealed with a fraction", { from: { phase: "revealed", roundIndex: 0.5 } }, false],
  ])("%s", (_name, input, accepted) => {
    expect(AdvanceRequestSchema.safeParse(input).success).toBe(accepted);
  });
});

describe("RemovePlayerRequestSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["a 12-character player id", { playerId: "abcdefghjkmn" }, true],
    ["11 characters", { playerId: "abcdefghjkm" }, false],
    ["13 characters", { playerId: "abcdefghjkmnp" }, false],
    ["an upper-case id", { playerId: "ABCDEFGHJKMN" }, false],
    ["a letter outside the id alphabet", { playerId: "abcdefghjkml" }, false],
    ["a number", { playerId: 123456789012 }, false],
    ["no player id", {}, false],
  ])("%s", (_name, input, accepted) => {
    expect(RemovePlayerRequestSchema.safeParse(input).success).toBe(accepted);
  });
});

describe("ReviewRequestSchema", () => {
  const groups = (n: number) => Array.from({ length: n }, (_, i) => i);
  const req = (op: unknown, roundIndex: unknown = 0) => ({ roundIndex, op });
  it.each<[string, unknown, boolean]>([
    ["merge of two groups", req({ type: "merge", groups: [0, 3] }), true],
    ["merge at the player limit", req({ type: "merge", groups: groups(MAX_PLAYERS) }), true],
    ["split", req({ type: "split", group: 2 }), true],
    ["reject", req({ type: "reject", playerId: "abcdefghjkmn" }), true],
    ["unreject", req({ type: "unreject", playerId: "abcdefghjkmn" }), true],
    ["no round index", { op: { type: "split", group: 0 } }, false],
    ["a negative round index", req({ type: "split", group: 0 }, -1), false],
    ["a fractional round index", req({ type: "split", group: 0 }, 0.5), false],
    ["merge of one group", req({ type: "merge", groups: [1] }), false],
    ["merge one past the player limit", req({ type: "merge", groups: groups(MAX_PLAYERS + 1) }), false],
    ["a negative group", req({ type: "split", group: -1 }), false],
    ["a fractional group", req({ type: "merge", groups: [0, 1.5] }), false],
    ["an unknown op type", req({ type: "rename", group: 0 }), false],
    ["a player id outside the pattern", req({ type: "reject", playerId: "ABCDEFGHJKMN" }), false],
    ["an unreject player id outside the pattern", req({ type: "unreject", playerId: "abc" }), false],
  ])("%s", (_name, input, accepted) => {
    expect(ReviewRequestSchema.safeParse(input).success).toBe(accepted);
  });
});

describe("SkipRequestSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["round 0", { roundIndex: 0 }, true],
    ["no round index", {}, false],
    ["a negative round index", { roundIndex: -1 }, false],
    ["a fractional round index", { roundIndex: 0.5 }, false],
    ["a null round index", { roundIndex: null }, false],
  ])("%s", (_name, input, accepted) => {
    expect(SkipRequestSchema.safeParse(input).success).toBe(accepted);
  });
});

describe("EndRoundRequestSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["round 0", { roundIndex: 0 }, true],
    ["round 4", { roundIndex: 4 }, true],
    ["no round index", {}, false],
    ["a negative round index", { roundIndex: -1 }, false],
    ["a fractional round index", { roundIndex: 0.5 }, false],
    ["a string round index", { roundIndex: "0" }, false],
  ])("%s", (_name, input, accepted) => {
    expect(EndRoundRequestSchema.safeParse(input).success).toBe(accepted);
  });
});

describe("EndRequestSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["answering with 0", { from: { phase: "answering", roundIndex: 0 } }, true],
    ["revealed with 3", { from: { phase: "revealed", roundIndex: 3 } }, true],
    ["lobby", { from: { phase: "lobby", roundIndex: null } }, false],
    ["lobby with a number", { from: { phase: "lobby", roundIndex: 0 } }, false],
    ["ended", { from: { phase: "ended", roundIndex: 1 } }, false],
    ["answering with null", { from: { phase: "answering", roundIndex: null } }, false],
    ["revealed with a negative", { from: { phase: "revealed", roundIndex: -1 } }, false],
    ["answering with a fraction", { from: { phase: "answering", roundIndex: 0.5 } }, false],
    ["no from", { roundIndex: 0 }, false],
  ])("%s", (_name, input, accepted) => {
    expect(EndRequestSchema.safeParse(input).success).toBe(accepted);
  });
});

describe("normalizeName", () => {
  it.each<[string, string, { name: string; nameKey: string } | null]>([
    ["collapses and trims", "  Bob   Smith ", { name: "Bob Smith", nameKey: "bob smith" }],
    ["all whitespace", "   ", null],
    ["empty", "", null],
    ["at the limit", "n".repeat(NAME_MAX_LEN), { name: "n".repeat(NAME_MAX_LEN), nameKey: "n".repeat(NAME_MAX_LEN) }],
    ["one past the limit", "n".repeat(NAME_MAX_LEN + 1), null],
    [
      "long only before collapsing",
      `${"a".repeat(9)}${" ".repeat(8)}${"b".repeat(10)}`,
      { name: `${"a".repeat(9)} ${"b".repeat(10)}`, nameKey: `${"a".repeat(9)} ${"b".repeat(10)}` },
    ],
    ["tab and newline runs collapse", "a\t\n b", { name: "a b", nameKey: "a b" }],
    ["NFKC then lowercase", "ＢＯＢ", { name: "ＢＯＢ", nameKey: "bob" }],
    ["NFKC ligature", "ﬁsh", { name: "ﬁsh", nameKey: "fish" }],
  ])("%s", (_name, raw, expected) => {
    expect(normalizeName(raw)).toEqual(expected);
  });

  it("the collapse case is long enough raw and short enough collapsed", () => {
    const raw = `${"a".repeat(9)}${" ".repeat(8)}${"b".repeat(10)}`;
    expect(raw.length).toBeGreaterThan(NAME_MAX_LEN);
    expect(raw.replace(/\s+/g, " ").length).toBeLessThanOrEqual(NAME_MAX_LEN);
  });

  it("the NFKC case differs from a plain lowercase", () => {
    expect("ＢＯＢ".toLowerCase()).not.toBe("bob");
  });
});

describe("PromptListSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["no prompts", [], false],
    ["one prompt", prompts(1), true],
    ["prompts at the limit", prompts(MAX_PROMPTS), true],
    ["prompts one past the limit", prompts(MAX_PROMPTS + 1), false],
  ])("%s", (_name, input, accepted) => {
    expect(PromptListSchema.safeParse(input).success).toBe(accepted);
  });

  it("puts a | in an alias at the path CreateRoomRequestSchema reports under prompts", () => {
    const entry = { text: "A", aliases: ["B|C"] };
    const list = PromptListSchema.safeParse([{ ...prompt, answers: [entry] }]);
    const create = CreateRoomRequestSchema.safeParse(
      withPrompt({ answers: [entry] }),
    );
    expect(list.error?.issues.map((i) => i.path)).toEqual([[0, "answers", 0, "aliases", 0]]);
    expect(create.error?.issues.map((i) => i.path)).toEqual([
      ["prompts", 0, "answers", 0, "aliases", 0],
    ]);
  });
});

describe("normalizePackName", () => {
  const fits = (n: number) => "n".repeat(n);

  it.each<[string, string, { name: string; nameKey: string } | null]>([
    ["collapses and lowercases", "  Friday   CREW ", { name: "Friday CREW", nameKey: "friday crew" }],
    ["at the limit", fits(SAVED_PACK_NAME_MAX_LEN), { name: fits(SAVED_PACK_NAME_MAX_LEN), nameKey: fits(SAVED_PACK_NAME_MAX_LEN) }],
    ["one past the limit", fits(SAVED_PACK_NAME_MAX_LEN + 1), null],
    ["blank", "  \t ", null],
    ["empty", "", null],
  ])("%s", (_name, raw, expected) => {
    expect(normalizePackName(raw)).toEqual(expected);
  });

  it("accepts a name over NAME_MAX_LEN that normalizeName rejects", () => {
    const raw = fits(NAME_MAX_LEN + 1);
    expect(raw.length).toBeLessThanOrEqual(SAVED_PACK_NAME_MAX_LEN);
    expect(normalizeName(raw)).toBeNull();
    expect(normalizePackName(raw)).toEqual({ name: raw, nameKey: raw });
  });

  it.each([
    "  Bob   Smith ",
    "MiXeD cAsE",
    "a\t\n b",
    "ＢＯＢ",
    "ﬁsh",
  ])("folds %j like normalizeName", (raw) => {
    const expected = normalizeName(raw);
    expect(expected).not.toBeNull();
    expect(normalizePackName(raw)).toEqual(expected);
  });
});

describe("SavedPackSchema", () => {
  const pack = { id: "abc", name: "Friday", savedAt: 5, prompts: [prompt] };

  it.each<[string, Record<string, unknown>, boolean]>([
    ["a valid pack", {}, true],
    ["a padded name that fits once trimmed", { name: `  ${"n".repeat(SAVED_PACK_NAME_MAX_LEN)} ` }, true],
    ["a name at the limit", { name: "n".repeat(SAVED_PACK_NAME_MAX_LEN) }, true],
    ["a blank name", { name: "   " }, false],
    ["a name one past the limit", { name: "n".repeat(SAVED_PACK_NAME_MAX_LEN + 1) }, false],
    ["savedAt zero", { savedAt: 0 }, true],
    ["a negative savedAt", { savedAt: -1 }, false],
    ["a fractional savedAt", { savedAt: 1.5 }, false],
    ["an empty id", { id: "" }, false],
    ["an id of 64 characters", { id: "i".repeat(64) }, true],
    ["an id of 65 characters", { id: "i".repeat(65) }, false],
    ["an empty prompt list", { prompts: [] }, false],
    ["an invalid prompt", { prompts: [{ text: "", answers: [] }] }, false],
  ])("%s", (_name, over, accepted) => {
    expect(SavedPackSchema.safeParse({ ...pack, ...over }).success).toBe(accepted);
  });
});

describe("SavedPacksFileSchema", () => {
  it.each<[string, unknown, boolean]>([
    ["v 1 with packs", { v: 1, packs: [1, "x"] }, true],
    ["v 2", { v: 2, packs: [] }, false],
    ["packs not an array", { v: 1, packs: {} }, false],
  ])("%s", (_name, input, accepted) => {
    expect(SavedPacksFileSchema.safeParse(input).success).toBe(accepted);
  });
});
