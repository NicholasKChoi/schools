import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { HarnessFixture } from "@/components/harness-fixture";

test("renders the fixture through the @/ alias in jsdom", () => {
  render(<HarnessFixture />);
  expect(screen.getByText("Test harness fixture")).toBeTruthy();
});
