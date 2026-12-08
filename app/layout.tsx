import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://trippy.example"),
  title: {
    default: "Trippy — Your reputation. Your rewards.",
    template: "%s | Trippy",
  },
  description: "Join Trippy, connect your X account, complete community quests and explore a reputation-led rewards experience.",
  applicationName: "Trippy",
  keywords: ["Trippy", "community rewards", "X reputation", "quests", "referrals"],
  openGraph: {
    title: "Trippy — Your reputation. Your rewards.",
    description: "A community rewards experience built around genuine participation.",
    type: "website",
    siteName: "Trippy",
  },
  twitter: {
    card: "summary",
    title: "Trippy — Your reputation. Your rewards.",
    description: "A community rewards experience built around genuine participation.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}