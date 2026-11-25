import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Schools",
  description:
    "A party drinking game: everyone answers the same prompt, and anyone who names the same thing as someone else got schooled and drinks.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
