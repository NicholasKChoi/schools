import { expect, it, vi } from "vitest";

// Vitest aliases "server-only" to an empty stub, so without this throwing mock a server-only import passes silently.
function rejectServerOnly() {
  vi.resetModules();
  vi.doMock("server-only", () => {
    throw new Error("server-only imported from a client module");
  });
}

it("saved-packs loads with its real imports when server-only throws on import", async () => {
  rejectServerOnly();
  const mod = await import("./saved-packs");
  expect(mod.savePack).toBeTypeOf("function");
});

it("use-saved-packs loads with its real imports when server-only throws on import", async () => {
  rejectServerOnly();
  const mod = await import("./use-saved-packs");
  expect(mod.useSavedPacks).toBeTypeOf("function");
});
