import { parseAuthHeader } from "@/lib/game/auth-header";
import { getGameDeps } from "@/lib/game/deps";
import { errorResponse } from "@/lib/game/errors";
import { SubmitAnswerRequestSchema } from "@/lib/game/schemas";
import { submitAnswer } from "@/lib/game/service";
import { jsonResponse, parseBody, type RoomRouteContext } from "@/app/api/rooms/http";

export async function POST(
  request: Request,
  ctx: RoomRouteContext,
): Promise<Response> {
  try {
    const { roomId } = await ctx.params;
    const req = await parseBody(request, SubmitAnswerRequestSchema);
    const auth = parseAuthHeader(request.headers.get("authorization"));
    const result = await submitAnswer(getGameDeps(), roomId, auth, req);
    return jsonResponse(result, 200);
  } catch (err) {
    return errorResponse(err);
  }
}
