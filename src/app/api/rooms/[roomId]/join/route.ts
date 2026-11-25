import { getGameDeps } from "@/lib/game/deps";
import { errorResponse } from "@/lib/game/errors";
import { JoinRoomRequestSchema } from "@/lib/game/schemas";
import { joinRoom } from "@/lib/game/service";
import { jsonResponse, parseBody, type RoomRouteContext } from "@/app/api/rooms/http";

export async function POST(
  request: Request,
  ctx: RoomRouteContext,
): Promise<Response> {
  try {
    const { roomId } = await ctx.params;
    const req = await parseBody(request, JoinRoomRequestSchema);
    const joined = await joinRoom(getGameDeps(), roomId, req);
    return jsonResponse(joined, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
