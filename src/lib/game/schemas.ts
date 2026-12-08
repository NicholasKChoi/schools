import { z } from "zod";
import type { PromptPack } from "@/lib/packs/types";
import {
  ANSWER_MAX_LEN,
  MAX_ACCEPTED_PER_PROMPT,
  MAX_ALIASES_PER_ENTRY,
  MAX_PLAYERS,
  MAX_PROMPTS,
  NAME_MAX_LEN,
  PASSWORD_MAX_LEN,
  PLAYER_ID_PATTERN,
  PROMPT_MAX_LEN,
  TIMER_OPTIONS,
} from "./limits";

const trimmedText = (max: number) => z.string().trim().min(1).max(max);

const answerForm = trimmedText(ANSWER_MAX_LEN).refine((s) => !s.includes("|"));

export const AcceptedAnswerSchema = z.object({
  text: answerForm,
  aliases: z.array(answerForm).max(MAX_ALIASES_PER_ENTRY).optional(),
});

const PromptSchema = z.object({
  text: trimmedText(PROMPT_MAX_LEN),
  answers: z.array(AcceptedAnswerSchema).max(MAX_ACCEPTED_PER_PROMPT),
});

export const CreateRoomRequestSchema = z.object({
  password: trimmedText(PASSWORD_MAX_LEN),
  timerSeconds: z.literal(TIMER_OPTIONS),
  prompts: z.array(PromptSchema).min(1).max(MAX_PROMPTS),
});
export type CreateRoomRequest = z.infer<typeof CreateRoomRequestSchema>;

/** Type checks only: the service applies the password and name rules in its own order. */
export const JoinRoomRequestSchema = z.object({
  password: z.string(),
  name: z.string(),
});
export type JoinRoomRequest = z.infer<typeof JoinRoomRequestSchema>;

export const SubmitAnswerRequestSchema = z.object({
  roundIndex: z.number().int().min(0),
  text: trimmedText(ANSWER_MAX_LEN),
  /** True to store a text that matches no accepted answer, after the server warned about it. */
  confirmUnlisted: z.boolean().optional(),
});
export type SubmitAnswerRequest = z.infer<typeof SubmitAnswerRequestSchema>;

export const AdvanceRequestSchema = z.object({
  from: z.discriminatedUnion("phase", [
    z.object({ phase: z.literal("lobby"), roundIndex: z.null() }),
    z.object({
      phase: z.literal("revealed"),
      roundIndex: z.number().int().min(0),
    }),
  ]),
});
export type AdvanceRequest = z.infer<typeof AdvanceRequestSchema>;

const GroupNo = z.number().int().min(0);
const PlayerIdSchema = z.string().regex(PLAYER_ID_PATTERN);

export const ReviewRequestSchema = z.object({
  roundIndex: z.number().int().min(0),
  op: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("merge"),
      groups: z.array(GroupNo).min(2).max(MAX_PLAYERS),
    }),
    z.object({ type: z.literal("split"), group: GroupNo }),
    z.object({ type: z.literal("reject"), playerId: PlayerIdSchema }),
    z.object({ type: z.literal("unreject"), playerId: PlayerIdSchema }),
  ]),
});
export type ReviewRequest = z.infer<typeof ReviewRequestSchema>;
export type ReviewOp = ReviewRequest["op"];

export const SkipRequestSchema = z.object({
  roundIndex: z.number().int().min(0),
});
export type SkipRequest = z.infer<typeof SkipRequestSchema>;

export const EndRequestSchema = z.object({
  from: z.discriminatedUnion("phase", [
    z.object({
      phase: z.literal("answering"),
      roundIndex: z.number().int().min(0),
    }),
    z.object({
      phase: z.literal("revealed"),
      roundIndex: z.number().int().min(0),
    }),
  ]),
});
export type EndRequest = z.infer<typeof EndRequestSchema>;

export const RemovePlayerRequestSchema = z.object({
  playerId: PlayerIdSchema,
});
export type RemovePlayerRequest = z.infer<typeof RemovePlayerRequestSchema>;

export const DraftAnswersRequestSchema = z.object({
  prompt: trimmedText(PROMPT_MAX_LEN),
  regenerate: z.boolean().default(false),
});
export type DraftAnswersRequest = z.infer<typeof DraftAnswersRequestSchema>;

export const UnlockPacksRequestSchema = z.object({
  password: trimmedText(PASSWORD_MAX_LEN),
});
export type UnlockPacksRequest = z.infer<typeof UnlockPacksRequestSchema>;
export type UnlockPacksResponse = { packs: PromptPack[] };

/** What Claude must return; also the JSON schema passed as its structured output format. */
export const DraftOutputSchema = z.object({
  answers: z.array(z.object({ text: z.string(), aliases: z.array(z.string()) })),
});

export function normalizeName(
  raw: string,
): { name: string; nameKey: string } | null {
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > NAME_MAX_LEN) return null;
  return { name, nameKey: name.normalize("NFKC").toLowerCase() };
}
