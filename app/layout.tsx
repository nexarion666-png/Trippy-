import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trippy — Earn through your reputation",
  description: "Connect your X account, confirm your profile, complete quests and earn with Trippy.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}