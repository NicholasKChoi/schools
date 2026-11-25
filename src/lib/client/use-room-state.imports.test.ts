import { expect, it, vi } from "vitest";

// Vitest aliases "server-only" to an empty stub, so without this throwing mock a server-only import passes silently.
it("loads with its real imports when server-only throws on import", async () => {
  vi.resetModules();
  vi.doMock("server-only", () => {
    throw new Error("server-only imported from a client module");
  });
  const mod = await import("./use-room-state");
  expect(mod.useRoomState).toBeTypeOf("function");
});
