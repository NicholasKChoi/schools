// @vitest-environment node
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DRAFT_MAX_TOKENS, DRAFT_TIMEOUT_MS } from "@/lib/game/limits";
import { DraftOutputSchema } from "@/lib/game/schemas";

type RequestOptions = { signal?: AbortSignal; maxRetries?: number; timeout?: number };
type CreateFn = (params: Record<string, unknown>, options?: RequestOptions) => Promise<unknown>;

const { create, Anthropic } = vi.hoisted(() => {
  const create = vi.fn<CreateFn>();
  const Anthropic = vi.fn(function (this: { messages: unknown }) {
    this.messages = { create };
  });
  return { create, Anthropic };
});
vi.mock("@anthropic-ai/sdk", () => ({ default: Anthropic }));

import { DRAFT_MODEL, createClaudeGenerator } from "./claude";

const PROMPT = "Name a US state";
const drafted = { answers: [{ text: "Ohio", aliases: ["OH"] }] };

function message(stopReason: string, text = JSON.stringify(drafted)) {
  return { stop_reason: stopReason, content: [{ type: "text", text }] };
}

beforeEach(() => {
  create.mockReset();
  Anthropic.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createClaudeGenerator", () => {
  it("sends the model, token cap, schema, retry count, and a signal, with the prompt in the user turn only", async () => {
    create.mockResolvedValue(message("end_turn"));
    expect(await createClaudeGenerator("test-key")(PROMPT)).toEqual(drafted);

    expect(Anthropic).toHaveBeenCalledWith(expect.objectContaining({ apiKey: "test-key" }));
    const [params, options] = create.mock.calls[0];
    expect(params).toMatchObject({
      model: DRAFT_MODEL,
      max_tokens: DRAFT_MAX_TOKENS,
      messages: [{ role: "user", content: PROMPT }],
      output_config: {
        format: { type: "json_schema", schema: zodOutputFormat(DraftOutputSchema).schema },
      },
    });
    expect(String(params.system)).not.toContain(PROMPT);
    expect(options?.maxRetries).toBe(1);
    expect(options?.signal).toBeInstanceOf(AbortSignal);
    expect(options?.signal?.aborted).toBe(false);
  });

  it("names Claude Sonnet 5.5", () => {
    expect(DRAFT_MODEL).toBe("claude-sonnet-5-5");
  });

  it("returns the parsed JSON without validating it", async () => {
    create.mockResolvedValue(message("end_turn", '{"unexpected":[1]}'));
    expect(await createClaudeGenerator("k")(PROMPT)).toEqual({ unexpected: [1] });
  });

  it.each<[string, () => unknown]>([
    ["a refusal, even with parseable text", () => message("refusal")],
    ["a max_tokens stop, even with parseable text", () => message("max_tokens")],
    ["no text block", () => ({ stop_reason: "end_turn", content: [] })],
  ])("throws on %s", async (_name, reply) => {
    create.mockResolvedValue(reply());
    await expect(createClaudeGenerator("k")(PROMPT)).rejects.toThrow();
  });

  it("throws the API error", async () => {
    const apiError = new Error("overloaded");
    create.mockRejectedValue(apiError);
    await expect(createClaudeGenerator("k")(PROMPT)).rejects.toBe(apiError);
  });
});

describe("createClaudeGenerator deadline", () => {
  const ATTEMPT_TIMEOUT_MS = DRAFT_TIMEOUT_MS - 20_000;
  const RETRY_WAIT_MS = 1_000;

  /** Models the SDK: each attempt hangs until its timeout or the signal aborts; then one retry. */
  function sdkWithHangingAttempts() {
    const attemptSignals: (AbortSignal | undefined)[] = [];
    const wait = (ms: number, signal?: AbortSignal) =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, ms);
        signal?.addEventListener("abort", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    create.mockImplementation(async (_params, options = {}) => {
      const retries = options.maxRetries ?? 2;
      for (let attempt = 0; attempt <= retries; attempt++) {
        if (options.signal?.aborted) throw new Error("aborted");
        attemptSignals.push(options.signal);
        await wait(options.timeout ?? ATTEMPT_TIMEOUT_MS, options.signal);
        if (attempt < retries) await wait(RETRY_WAIT_MS, options.signal);
      }
      throw new Error("timed out");
    });
    return attemptSignals;
  }

  it("rejects by DRAFT_TIMEOUT_MS from the start, with the one signal of every attempt aborted", async () => {
    vi.useFakeTimers();
    const attemptSignals = sdkWithHangingAttempts();
    let settled: unknown = "pending";
    void createClaudeGenerator("k")(PROMPT).then(
      () => (settled = "resolved"),
      (e: unknown) => (settled = e),
    );

    const retryStartedBy = ATTEMPT_TIMEOUT_MS + RETRY_WAIT_MS + 1;
    await vi.advanceTimersByTimeAsync(retryStartedBy);
    expect(attemptSignals).toHaveLength(2);

    await vi.advanceTimersByTimeAsync(DRAFT_TIMEOUT_MS - retryStartedBy);
    expect(settled).toBeInstanceOf(Error);
    expect(attemptSignals[1]).toBe(attemptSignals[0]);
    expect(attemptSignals[0]?.aborted).toBe(true);
  });
});
