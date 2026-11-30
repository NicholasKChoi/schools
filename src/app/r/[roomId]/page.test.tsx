import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import RoomPage from "./page";

afterEach(cleanup);

it("the Suspense fallback is the bubble loader status with the same label the room screen shows", () => {
  const props: PageProps<"/r/[roomId]"> = {
    params: new Promise<{ roomId: string }>(() => {}),
    searchParams: new Promise<Record<string, string | string[] | undefined>>(() => {}),
  };
  render(<RoomPage {...props} />);

  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Finding the tank…");
  expect(status.querySelector('[aria-hidden="true"]')).not.toBeNull();
});
