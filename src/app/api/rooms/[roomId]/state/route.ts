import { parseAuthHeader } from "@/lib/game/auth-header";
import { getGameDeps } from "@/lib/game/deps";
import { errorResponse } from "@/lib/game/errors";
import { getRoomView } from "@/lib/game/service";
import { jsonResponse, type RoomRouteContext } from "@/app/api/rooms/http";

export async function GET(
  request: Request,
  ctx: RoomRouteContext,
): Promise<Response> {
  try {
    const { roomId } = await ctx.params;
    const auth = parseAuthHeader(request.headers.get("authorization"));
    const view = await getRoomView(getGameDeps(), roomId, auth);
    return jsonResponse(view, 200);
  } catch (err) {
    return errorResponse(err);
  }
}
