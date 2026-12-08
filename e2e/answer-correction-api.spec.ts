import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import type { RoomView } from "../src/lib/game/types";
import { PASSWORD, advanceFromLobby, bearer, createRoom, joinPlayer, startRound } from "./helpers";

type Entry = { text: string; aliases?: string[] };

/** A started round of one prompt with two API players; `host` and the players carry ready auth headers. */
async function startedRound(request: APIRequestContext, answers: Entry[]) {
  const { roomId, host, players } = await startRound(
    request,
    { prompts: [{ text: "Name a character", answers }] },
    ["Ann", "Ben"],
  );

  const send = (headers: { authorization: string } | undefined, text: string, roundIndex = 0) =>
    request.post(`/api/rooms/${roomId}/answer`, { headers, data: { roundIndex, text } });
  /** Sends `text` confirmed, so an answer that matches no entry is stored without the warning. */
  const store = (headers: { authorization: string }, text: string) =>
    request.post(`/api/rooms/${roomId}/answer`, { headers, data: { roundIndex: 0, text, confirmUnlisted: true } });
  const stateOf = async (headers: { authorization: string }) => {
    const res = await request.get(`/api/rooms/${roomId}/state`, { headers });
    expect(res.status()).toBe(200);
    return (await res.json()) as RoomView;
  };
  return { roomId, host, ann: players[0], ben: players[1], send, store, stateOf };
}

/** The status and error code of a response; a body without an error reports `none`. */
async function outcome(res: { status(): number; json(): Promise<unknown> }) {
  const body = (await res.json()) as { error?: { code: string } };
  return `${res.status()} ${body.error?.code ?? "none"}`;
}

test.describe("answer correction over the API", () => {
  test("a close answer returns only the entry name, stores nothing, and the entry name then stores", async ({ request }) => {
    const r = await startedRound(request, [{ text: "Krillin", aliases: ["Kuririn"] }, { text: "Goku", aliases: ["Kakarot"] }]);

    const first = await r.send(r.ann.headers, "krillion");
    expect(first.status()).toBe(200);
    expect(await first.json()).toEqual({ suggestion: "Krillin" });

    const before = (await r.stateOf(r.ann.headers)).round!;
    expect({ myAnswer: before.myAnswer, answered: before.answeredPlayerIds }).toEqual({ myAnswer: null, answered: [] });

    const again = await r.send(r.ann.headers, "krillion");
    expect(await again.json()).toEqual({ suggestion: "Krillin" });

    const stored = await r.send(r.ann.headers, "Krillin");
    expect(stored.status()).toBe(200);
    const storedBody = await stored.text();
    expect((JSON.parse(storedBody) as RoomView).round!.myAnswer).toBe("Krillin");
    for (const hidden of ["Kuririn", "Goku", "Kakarot"]) expect(storedBody).not.toContain(hidden);
    const after = (await r.stateOf(r.ann.headers)).round!;
    expect({ myAnswer: after.myAnswer, answered: after.answeredPlayerIds }).toEqual({
      myAnswer: "Krillin",
      answered: [r.ann.playerId],
    });
  });

  test("a suggestion does not close the round when it comes from the last expected player", async ({ request }) => {
    const r = await startedRound(request, [{ text: "Krillin", aliases: ["Kuririn"] }]);
    expect((await r.store(r.ann.headers, "Yamcha")).status()).toBe(200);

    expect(await (await r.send(r.ben.headers, "Kuririn")).json()).toEqual({ suggestion: "Krillin" });
    expect((await r.stateOf(r.host)).phase).toBe("answering");

    await r.send(r.ben.headers, "Krillin");
    expect((await r.stateOf(r.host)).phase).toBe("revealed");
  });

  test("an alias of one entry and the exact name of another is stored as typed", async ({ request }) => {
    const r = await startedRound(request, [{ text: "A", aliases: ["NY"] }, { text: "NY" }]);

    const res = await r.send(r.ann.headers, "ny");
    expect(res.status()).toBe(200);
    expect(((await res.json()) as RoomView).round!.myAnswer).toBe("ny");
  });

  test("an entry whose name has no letters is never offered, while another close entry still is", async ({ request }) => {
    const r = await startedRound(request, [{ text: "?!", aliases: ["Zed"] }, { text: "Zedd" }]);

    const alias = await r.send(r.ann.headers, "zed");
    expect(((await alias.json()) as RoomView).round!.myAnswer).toBe("zed");

    const close = await r.send(r.ben.headers, "zeddy");
    expect(await close.json()).toEqual({ suggestion: "Zedd" });
  });

  test("an answer matching no entry returns only the unlisted warning, stores nothing, and stores confirmed", async ({ request }) => {
    const r = await startedRound(request, [{ text: "Krillin", aliases: ["Kuririn"] }, { text: "Goku" }]);

    const warned = await r.send(r.ann.headers, "Yamcha");
    expect(warned.status()).toBe(200);
    expect(await warned.json()).toEqual({ unlisted: true });
    expect((await r.stateOf(r.ann.headers)).round!.myAnswer).toBeNull();

    const stored = await r.store(r.ann.headers, "Yamcha");
    expect(((await stored.json()) as RoomView).round!.myAnswer).toBe("Yamcha");
  });

  test("a prompt with no accepted answers stores any answer without the warning", async ({ request }) => {
    const r = await startedRound(request, []);

    const res = await r.send(r.ann.headers, "Yamcha");
    expect(((await res.json()) as RoomView).round!.myAnswer).toBe("Yamcha");
  });

  test("close text without valid credentials is 401 with no suggestion", async ({ request }) => {
    const r = await startedRound(request, [{ text: "Krillin" }]);

    for (const headers of [undefined, bearer(r.ann.playerId, "wrong-token")]) {
      const res = await r.send(headers, "krillion");
      expect(res.status()).toBe(401);
    }
  });

  test("the usual rejections win over a suggestion, and an answered player is offered one before already_answered", async ({ request }) => {
    const r = await startedRound(request, [{ text: "Krillin", aliases: ["Kuririn"] }]);

    expect({
      empty: await outcome(await r.send(r.ann.headers, "?!")),
      wrongRound: await outcome(await r.send(r.ann.headers, "krillion", 1)),
      host: await outcome(await r.send(r.host, "krillion")),
    }).toEqual({ empty: "400 answer_empty", wrongRound: "409 round_closed", host: "409 not_in_round" });

    expect((await r.store(r.ann.headers, "Yamcha")).status()).toBe(200);
    expect(await (await r.send(r.ann.headers, "krillion")).json()).toEqual({ suggestion: "Krillin" });
    expect(await outcome(await r.send(r.ann.headers, "Krillin"))).toBe("409 already_answered");
  });
});

test.describe("answer correction in the page", () => {
  async function pageRound(page: Page, request: APIRequestContext) {
    const { roomId, hostToken } = await createRoom(request, {
      prompts: [{ text: "Name a character", answers: [{ text: "Krillin", aliases: ["Kuririn"] }] }],
    });
    await page.goto(`/r/${roomId}`);
    await page.getByLabel("Room password").fill(PASSWORD);
    await page.getByLabel("Your name").fill("Avery");
    await page.getByRole("button", { name: "Dive in" }).click();
    await expect(page.getByText("Waiting for the host to start")).toBeVisible();
    await joinPlayer(request, roomId, "Blake");
    await advanceFromLobby(request, roomId, bearer("host", hostToken));
    const answer = page.getByLabel("Your answer", { exact: true });
    await expect(answer).toBeVisible();
    return answer;
  }

  test("editing the text removes the correction line and the edited text is checked again", async ({ page, request }) => {
    const answer = await pageRound(page, request);
    const line = page.getByText("krillion -> Krillin", { exact: true });

    await answer.fill("krillion");
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(line).toBeVisible();
    await expect(answer).toBeFocused();
    await expect(page.getByRole("button", { name: "Submit" })).toBeEnabled();

    await answer.fill("Krillion");
    await expect(line).toBeHidden();
    await answer.press("Enter");
    await expect(page.getByText("Krillion -> Krillin", { exact: true })).toBeVisible();
  });

  test("Enter on a shown correction stores the entry name", async ({ page, request }) => {
    const answer = await pageRound(page, request);

    await answer.fill("Kuririn");
    await answer.press("Enter");
    await expect(page.getByText("Kuririn -> Krillin")).toBeVisible();
    await answer.press("Enter");
    await expect(page.getByText("Locked in: Krillin. No take-backs.")).toBeVisible();
  });

  test("an answer matching no entry shows the warning, and the second Submit locks it in", async ({ page, request }) => {
    const answer = await pageRound(page, request);
    const warning = page.getByText("Not on the answer key. The host grades this one by hand. Submit again to hand it in.", { exact: true });

    await answer.fill("Yamcha");
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(warning).toBeVisible();
    await expect(answer).toHaveValue("Yamcha");

    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText("Locked in: Yamcha. No take-backs.")).toBeVisible();
  });
});
