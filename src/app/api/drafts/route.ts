import { jsonResponse, parseBody } from "@/app/api/rooms/http";
import { getDraftDeps } from "@/lib/draft/deps";
import { clientKeyFromHeaders, draftAnswers } from "@/lib/draft/draft";
import { errorResponse } from "@/lib/game/errors";
import { DraftAnswersRequestSchema } from "@/lib/game/schemas";

// Seconds, and a literal because Next reads it statically; above DRAFT_TIMEOUT_MS so the platform
// does not cut the Claude call before its own deadline does.
export const maxDuration = 150;

export async function POST(request: Request): Promise<Response> {
  try {
    const req = await parseBody(request, DraftAnswersRequestSchema);
    const clientKey = clientKeyFromHeaders(request.headers);
    const draft = await draftAnswers(getDraftDeps(), { ...req, clientKey });
    return jsonResponse(draft, 200);
  } catch (err) {
    return errorResponse(err);
  }
}
