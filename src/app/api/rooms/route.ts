import { getGameDeps } from "@/lib/game/deps";
import { errorResponse } from "@/lib/game/errors";
import { CreateRoomRequestSchema } from "@/lib/game/schemas";
import { createRoom } from "@/lib/game/service";
import { jsonResponse, parseBody } from "./http";

export async function POST(request: Request): Promise<Response> {
  try {
    const req = await parseBody(request, CreateRoomRequestSchema);
    const created = await createRoom(getGameDeps(), req);
    return jsonResponse(created, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
