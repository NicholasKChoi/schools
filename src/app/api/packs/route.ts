import { jsonResponse, parseBody } from "@/app/api/rooms/http";
import { errorResponse } from "@/lib/game/errors";
import { UnlockPacksRequestSchema } from "@/lib/game/schemas";
import { getPacksDeps, unlockPacks } from "@/lib/packs/unlock";

export async function POST(request: Request): Promise<Response> {
  try {
    const req = await parseBody(request, UnlockPacksRequestSchema);
    return jsonResponse(unlockPacks(getPacksDeps(), req.password), 200);
  } catch (err) {
    return errorResponse(err);
  }
}
