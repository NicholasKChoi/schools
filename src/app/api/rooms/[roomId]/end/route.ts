import { parseAuthHeader } from "@/lib/game/auth-header";
import { getGameDeps } from "@/lib/game/deps";
import { errorResponse } from "@/lib/game/errors";
import { EndRequestSchema } from "@/lib/game/schemas";
import { endGameEarly } from "@/lib/game/service";
import { jsonResponse, parseBody, type RoomRouteContext } from "@/app/api/rooms/http";

export async function POST(
  request: Request,
  ctx: RoomRouteContext,
): Promise<Response> {
  try {
    const { roomId } = await ctx.params;
    const req = await parseBody(request, EndRequestSchema);
    const auth = parseAuthHeader(request.headers.get("authorization"));
    const view = await endGameEarly(getGameDeps(), roomId, auth, req);
    return jsonResponse(view, 200);
  } catch (err) {
    return errorResponse(err);
  }
}
