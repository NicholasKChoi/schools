// @vitest-environment node
import "server-only";
import { expect, test } from "vitest";

// Next resolves "server-only" itself; Vitest needs the alias in vitest.config.mts.
// Without it the import above fails and this file errors at collection.
test("a server-only module can be imported under Vitest", () => {
  expect(typeof process.versions.node).toBe("string");
});
