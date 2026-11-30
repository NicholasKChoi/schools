import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const displayFont = localFont({
  src: [
    { path: "../../node_modules/@fontsource/cabin-sketch/files/cabin-sketch-latin-400-normal.woff2", weight: "400" },
    { path: "../../node_modules/@fontsource/cabin-sketch/files/cabin-sketch-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-display-face",
  display: "swap",
  adjustFontFallback: false,
});

const bodyFont = localFont({
  src: [
    { path: "../../node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2", weight: "400" },
    { path: "../../node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-body-face",
  display: "swap",
  adjustFontFallback: false,
});

const pencilFont = localFont({
  src: [
    { path: "../../node_modules/@fontsource/caveat/files/caveat-latin-600-normal.woff2", weight: "600" },
    { path: "../../node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-pencil-face",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Schools",
  description:
    "A party game: everyone answers the same prompt, and anyone who names the same thing as someone else got schooled.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fontClasses = [displayFont, bodyFont, pencilFont].map((font) => font.variable).join(" ");
  return (
    <html lang="en" className={`${fontClasses} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
