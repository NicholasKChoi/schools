import { parseAuthHeader } from "@/lib/game/auth-header";
import { getGameDeps } from "@/lib/game/deps";
import { errorResponse } from "@/lib/game/errors";
import { AdvanceRequestSchema } from "@/lib/game/schemas";
import { advanceRoom } from "@/lib/game/service";
import { jsonResponse, parseBody, type RoomRouteContext } from "@/app/api/rooms/http";

export async function POST(
  request: Request,
  ctx: RoomRouteContext,
): Promise<Response> {
  try {
    const { roomId } = await ctx.params;
    const req = await parseBody(request, AdvanceRequestSchema);
    const auth = parseAuthHeader(request.headers.get("authorization"));
    const view = await advanceRoom(getGameDeps(), roomId, auth, req);
    return jsonResponse(view, 200);
  } catch (err) {
    return errorResponse(err);
  }
}
