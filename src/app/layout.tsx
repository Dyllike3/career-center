import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Career Center",
  description:
    "Evidence-based career planning: track skills, evidence, and gaps against target roles.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
