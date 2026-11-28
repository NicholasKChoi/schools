import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import type { RoomView } from "../src/lib/game/types";

const PASSWORD = "e2e-password";

type Entry = { text: string; aliases?: string[] };

const bearer = (id: string, token: string) => ({ authorization: `Bearer ${id}.${token}` });

/** A started round of one prompt with two API players; `host` and the players carry ready auth headers. */
async function startedRound(request: APIRequestContext, answers: Entry[]) {
  const created = await request.post("/api/rooms", {
    data: { password: PASSWORD, timerSeconds: 60, prompts: [{ text: "Name a character", answers }] },
  });
  expect(created.status()).toBe(201);
  const { roomId, hostToken } = (await created.json()) as { roomId: string; hostToken: string };
  const host = bearer("host", hostToken);

  const players = [];
  for (const name of ["Ann", "Ben"]) {
    const res = await request.post(`/api/rooms/${roomId}/join`, { data: { password: PASSWORD, name } });
    expect(res.status()).toBe(201);
    const { playerId, token } = (await res.json()) as { playerId: string; token: string };
    players.push({ playerId, headers: bearer(playerId, token) });
  }
  const started = await request.post(`/api/rooms/${roomId}/advance`, {
    headers: host,
    data: { from: { phase: "lobby", roundIndex: null } },
  });
  expect(started.status()).toBe(200);

  const send = (headers: { authorization: string } | undefined, text: string, roundIndex = 0) =>
    request.post(`/api/rooms/${roomId}/answer`, { headers, data: { roundIndex, text } });
  const stateOf = async (headers: { authorization: string }) => {
    const res = await request.get(`/api/rooms/${roomId}/state`, { headers });
    expect(res.status()).toBe(200);
    return (await res.json()) as RoomView;
  };
  return { roomId, host, ann: players[0], ben: players[1], send, stateOf };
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
    expect((await r.send(r.ann.headers, "Yamcha")).status()).toBe(200);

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

    expect((await r.send(r.ann.headers, "Yamcha")).status()).toBe(200);
    expect(await (await r.send(r.ann.headers, "krillion")).json()).toEqual({ suggestion: "Krillin" });
    expect(await outcome(await r.send(r.ann.headers, "Krillin"))).toBe("409 already_answered");
  });
});

test.describe("answer correction in the page", () => {
  async function pageRound(page: Page, request: APIRequestContext) {
    const created = await request.post("/api/rooms", {
      data: {
        password: PASSWORD,
        timerSeconds: 60,
        prompts: [{ text: "Name a character", answers: [{ text: "Krillin", aliases: ["Kuririn"] }] }],
      },
    });
    const { roomId, hostToken } = (await created.json()) as { roomId: string; hostToken: string };
    await page.goto(`/r/${roomId}`);
    await page.getByLabel("Room password").fill(PASSWORD);
    await page.getByLabel("Your name").fill("Avery");
    await page.getByRole("button", { name: "Join" }).click();
    await expect(page.getByText("Waiting for the host to start")).toBeVisible();
    await request.post(`/api/rooms/${roomId}/join`, { data: { password: PASSWORD, name: "Blake" } });
    await request.post(`/api/rooms/${roomId}/advance`, {
      headers: bearer("host", hostToken),
      data: { from: { phase: "lobby", roundIndex: null } },
    });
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
    await expect(page.getByText("Your answer: Krillin")).toBeVisible();
  });
});
