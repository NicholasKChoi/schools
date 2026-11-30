import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import RootLayout from "./layout";

const FACE_VARIABLES = ["font-display-face", "font-body-face", "font-pencil-face"];

it("puts the variable class of each of the three font faces on <html>", () => {
  const html = renderToStaticMarkup(<RootLayout params={Promise.resolve({})}>x</RootLayout>);
  const classes = new DOMParser().parseFromString(html, "text/html").documentElement.className.split(" ");

  for (const name of FACE_VARIABLES) expect(classes, name).toContain(`${name}-variable`);
  expect(classes).toContain("antialiased");
});
