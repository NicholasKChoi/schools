import { expect, test, type APIRequestContext } from "@playwright/test";
import type { RoomView, SubmitAnswerResult } from "../src/lib/game/types";
import { startRound } from "./helpers";

/** What a player is told when they submit `typed` against a prompt that lists `listed`. */
async function suggestionFor(request: APIRequestContext, listed: string, typed: string) {
  const { roomId, players } = await startRound(
    request,
    { prompts: [{ text: "Name a thing", answers: [{ text: listed }] }] },
    ["Ann", "Ben"],
  );
  const res = await request.post(`/api/rooms/${roomId}/answer`, {
    headers: players[0].headers,
    data: { roundIndex: 0, text: typed },
  });
  expect(res.status()).toBe(200);
  const body = (await res.json()) as SubmitAnswerResult;
  return "suggestion" in body ? body.suggestion : null;
}

/** The host's merge suggestions after two players submit `first` and `second` with no entry listed. */
async function mergeSuggestionsFor(request: APIRequestContext, first: string, second: string) {
  const { roomId, host, players } = await startRound(
    request,
    { prompts: [{ text: "Name a thing", answers: [] }] },
    ["Ann", "Ben"],
  );
  for (const [i, text] of [first, second].entries()) {
    const res = await request.post(`/api/rooms/${roomId}/answer`, {
      headers: players[i].headers,
      data: { roundIndex: 0, text, confirmUnlisted: true },
    });
    expect(res.status()).toBe(200);
  }
  const res = await request.get(`/api/rooms/${roomId}/state`, { headers: host });
  const view = (await res.json()) as RoomView;
  expect(view.phase).toBe("revealed");
  return (view.reveal!.suggestions ?? []).map((s) => s.answers.map((a) => a.toLowerCase()).sort());
}

test.describe("short answer typo suggestions over the API", () => {
  test.describe("a player submitting a typo", () => {
    const rows: [string, string, string, string | null][] = [
      ["a one-edit typo of an answer that loses a letter to singularize", "blue", "bleu", "blue"],
      ["the same typo in upper case", "blue", "BLEU", "blue"],
      ["an article-led typo counts its typed letters", "blue", "the bleu", "blue"],
      ["a trailing-s pair at 4 typed characters", "bats", "cats", "bats"],
      ["an 8-typed-character pair at key distance 2", "penguins", "pinguens", "penguins"],
      ["a 3-typed-character pair gets no allowance", "bat", "cat", null],
      ["a 3-typed-character pair with a different vowel gets no allowance", "red", "rod", null],
      ["a 3-character answer against a 4-character entry gets no allowance", "cart", "cat", null],
      ["an article is not counted in the typed length", "cart", "the cat", null],
      ["punctuation is not counted in the typed length", "cart", "Cat!", null],
      ["the longer plural-stripped pair keeps its existing result", "krillin", "krillions", "krillin"],
    ];
    for (const [name, listed, typed, expected] of rows) {
      test(`${name}: ${listed} <- ${typed}`, async ({ request }) => {
        expect(await suggestionFor(request, listed, typed)).toBe(expected);
      });
    }
  });

  test.describe("two unlisted answers at the reveal", () => {
    const rows: [string, string, string, string[][]][] = [
      ["a one-edit typo of an answer that loses a letter to singularize", "blue", "bleu", [["bleu", "blue"]]],
      ["a trailing-s pair at 4 typed characters", "cats", "bats", [["bats", "cats"]]],
      ["an 8-typed-character pair at key distance 2", "penguins", "pinguens", [["penguins", "pinguens"]]],
      ["a 3-typed-character pair gets no allowance", "cat", "bat", []],
      ["another 3-typed-character pair gets no allowance", "red", "rod", []],
      ["a 3-character answer against a 4-character answer gets no allowance", "cat", "cart", []],
    ];
    for (const [name, first, second, expected] of rows) {
      test(`${name}: ${first} / ${second}`, async ({ request }) => {
        expect(await mergeSuggestionsFor(request, first, second)).toEqual(expected);
      });
    }
  });
});
