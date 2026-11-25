import "server-only";
import type { z } from "zod";
import { GameError } from "@/lib/game/errors";

export type RoomRouteContext = { params: Promise<{ roomId: string }> };

export async function parseBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new GameError("invalid_request", "The request body is not JSON.");
  }
  return schema.parse(body);
}

export function jsonResponse(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
