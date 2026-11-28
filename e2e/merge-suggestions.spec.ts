import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import type { RoomView, SubmitAnswerResult } from "../src/lib/game/types";

const PASSWORD = "e2e-password";

type Answers = { text: string; aliases?: string[] }[];
type Player = { name: string; playerId: string; token: string; headers: { authorization: string } };

const bearer = (id: string, token: string) => ({ authorization: `Bearer ${id}.${token}` });

async function playRound(request: APIRequestContext, answers: Answers, typed: string[]) {
  const created = await request.post("/api/rooms", {
    data: { password: PASSWORD, timerSeconds: 60, prompts: [{ text: "Name a sea creature", answers }] },
  });
  expect(created.status()).toBe(201);
  const { roomId, hostToken } = (await created.json()) as { roomId: string; hostToken: string };
  const host = bearer("host", hostToken);
  const players: Player[] = [];
  for (const [i] of typed.entries()) {
    const name = `Player${i}`;
    const res = await request.post(`/api/rooms/${roomId}/join`, { data: { password: PASSWORD, name } });
    expect(res.status()).toBe(201);
    const { playerId, token } = (await res.json()) as { playerId: string; token: string };
    players.push({ name, playerId, token, headers: bearer(playerId, token) });
  }
  await request.post(`/api/rooms/${roomId}/advance`, {
    headers: host,
    data: { from: { phase: "lobby", roundIndex: null } },
  });
  const send = (p: Player, text: string) =>
    request.post(`/api/rooms/${roomId}/answer`, { headers: p.headers, data: { roundIndex: 0, text } });
  const corrections: Record<string, string> = {};
  for (const [i, p] of players.entries()) {
    const res = await send(p, typed[i]);
    expect(res.status()).toBe(200);
    const body = (await res.json()) as SubmitAnswerResult;
    if ("suggestion" in body) {
      corrections[p.name] = body.suggestion;
      const accepted = await send(p, body.suggestion);
      expect(accepted.status()).toBe(200);
      expect("suggestion" in ((await accepted.json()) as SubmitAnswerResult)).toBe(false);
    }
  }
  const stateOf = async (headers: { authorization: string }) => {
    const res = await request.get(`/api/rooms/${roomId}/state`, { headers });
    expect(res.status()).toBe(200);
    return (await res.json()) as RoomView;
  };
  return { roomId, hostToken, host, players, stateOf, corrections };
}

const merge = (request: APIRequestContext, roomId: string, host: { authorization: string }, groups: number[]) =>
  request.post(`/api/rooms/${roomId}/review`, {
    headers: host,
    data: { roundIndex: 0, op: { type: "merge", groups } },
  });

test.describe("merge suggestions through the state and review API", () => {
  test("the host's view lists a close unlisted pair, a player's view carries none, and groups stay apart", async ({
    request,
  }) => {
    const { host, players, stateOf } = await playRound(request, [], ["krillion", "krillin", "plankton"]);

    const hostView = await stateOf(host);
    expect(hostView.phase).toBe("revealed");
    const byName = Object.fromEntries(hostView.reveal!.entries.map((e) => [e.name, e]));
    const [a, b] = [byName.Player0.group as number, byName.Player1.group as number];
    expect(b).not.toBe(a);
    expect(hostView.reveal!.suggestions).toEqual([
      { groups: [Math.min(a, b), Math.max(a, b)], answers: expect.any(Array) },
    ]);
    const texts = hostView.reveal!.suggestions![0].answers.map((t) => t.toLowerCase());
    expect(texts).toHaveLength(2);
    expect(new Set(texts)).toEqual(new Set(["krillion", "krillin"]));

    for (const p of players) {
      const playerView = await stateOf(p.headers);
      expect(playerView.phase).toBe("revealed");
      expect("suggestions" in playerView.reveal!).toBe(false);
    }
  });

  test("no pair for unrelated answers, and none for an answer close to a listed form", async ({ request }) => {
    const unrelated = await playRound(request, [], ["krill", "plankton", "octopus"]);
    const unrelatedView = await unrelated.stateOf(unrelated.host);
    expect(unrelatedView.reveal!.entries.length).toBe(3);
    expect("suggestions" in unrelatedView.reveal!).toBe(false);

    const listed = await playRound(request, [{ text: "krillion" }], ["krillion", "krillin", "plankton"]);
    const listedView = await listed.stateOf(listed.host);
    expect(listed.corrections).toEqual({ Player1: "krillion" });
    expect(listedView.reveal!.entries.length).toBe(3);
    expect("suggestions" in listedView.reveal!).toBe(false);
    const byName = Object.fromEntries(listedView.reveal!.entries.map((e) => [e.name, e]));
    expect(byName.Player1.group).toBe(byName.Player0.group);
    expect(byName.Player2.group).not.toBe(byName.Player0.group);
  });

  test("the host's merge of the pair removes it from the next host view and groups the answers", async ({
    request,
  }) => {
    const { roomId, host, stateOf } = await playRound(request, [], ["krillion", "krillin", "plankton"]);
    const before = await stateOf(host);
    expect(before.reveal!.suggestions).toHaveLength(1);

    const res = await merge(request, roomId, host, before.reveal!.suggestions![0].groups);
    expect(res.status()).toBe(200);

    const after = await stateOf(host);
    expect("suggestions" in after.reveal!).toBe(false);
    const byName = Object.fromEntries(after.reveal!.entries.map((e) => [e.name, e]));
    expect(byName.Player1.group).toBe(byName.Player0.group);
    expect(byName.Player2.group).not.toBe(byName.Player0.group);
  });

  test("a pair among other groups stays after the host merges two different groups", async ({ request }) => {
    const { roomId, host, stateOf } = await playRound(
      request,
      [],
      ["octopus", "starfish", "krillion", "krillin"],
    );
    const before = await stateOf(host);
    const byName = Object.fromEntries(before.reveal!.entries.map((e) => [e.name, e]));
    const pair = before.reveal!.suggestions![0].groups;
    expect(before.reveal!.suggestions).toHaveLength(1);
    expect(new Set(pair)).toEqual(new Set([byName.Player2.group, byName.Player3.group]));

    const res = await merge(request, roomId, host, [byName.Player0.group as number, byName.Player1.group as number]);
    expect(res.status()).toBe(200);

    const after = await stateOf(host);
    expect(after.reveal!.suggestions).toEqual([{ groups: pair, answers: expect.any(Array) }]);
  });
});

test.describe("merge suggestions on the host's page", () => {
  async function openAs(page: Page, roomId: string, session: object) {
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [`schools:session:${roomId.toLowerCase()}`, JSON.stringify(session)],
    );
    await page.goto(`/r/${roomId}`);
  }

  test("Ignore hides the row without changing the groups, and Merge groups the answers and removes the row", async ({
    page,
    request,
  }) => {
    const { roomId, hostToken, host, stateOf } = await playRound(request, [], ["krillion", "krillin", "plankton"]);
    await openAs(page, roomId, { role: "host", token: hostToken });

    const mergeButton = page.getByRole("button", { name: /^Merge .*krill/i });
    const ignoreButton = page.getByRole("button", { name: /^Ignore .*krill/i });
    await expect(mergeButton).toBeVisible();
    await expect(ignoreButton).toBeVisible();
    await expect(mergeButton).toHaveAccessibleName(/krillion.*krillin|krillin.*krillion/i);

    await ignoreButton.click();
    await expect(mergeButton).toHaveCount(0);
    const afterIgnore = await stateOf(host);
    expect(afterIgnore.reveal!.suggestions).toHaveLength(1);

    await page.reload();
    await expect(mergeButton).toBeVisible();

    await mergeButton.click();
    await expect(mergeButton).toHaveCount(0);
    await expect(ignoreButton).toHaveCount(0);
    const merged = await stateOf(host);
    expect("suggestions" in merged.reveal!).toBe(false);
    const byName = Object.fromEntries(merged.reveal!.entries.map((e) => [e.name, e]));
    expect(byName.Player1.group).toBe(byName.Player0.group);
  });

  test("a player's page shows no suggestion row", async ({ page, request }) => {
    const { roomId, players, stateOf } = await playRound(request, [], ["krillion", "krillin", "plankton"]);
    const playerView = await stateOf(players[2].headers);
    expect(playerView.phase).toBe("revealed");
    const { playerId, token } = players[2];
    await openAs(page, roomId, { role: "player", playerId, token });

    await expect(page.getByText("krillion").first()).toBeVisible();
    await expect(page.getByText("Same answer?")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Merge/ })).toHaveCount(0);
  });
});
