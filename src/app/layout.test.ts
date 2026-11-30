import { expect, it } from "vitest";
import { metadata } from "./layout";

it("the description says anyone who names the same thing as someone else got schooled, and never mentions drinking", () => {
  expect(metadata.description).toMatch(/names the same thing as someone else got schooled/);
  expect(metadata.description).not.toMatch(/drink/i);
});
