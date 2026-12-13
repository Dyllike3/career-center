import type { Metadata } from "next";
import { AppHeader } from "./AppHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "Career Center",
  description:
    "Evidence-based career planning: track skills, evidence, and gaps against target roles.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <AppHeader />
        {children}
      </body>
    </html>
  );
}
