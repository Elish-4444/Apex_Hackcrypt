import type { Metadata } from "next";
import { Space_Grotesk, Space_Mono } from "next/font/google";
import { AppProviders } from "@/lib/providers/app-providers";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const spaceMono = Space_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "VANTAGE — Autonomous Urban Traffic Intelligence | Apex HackCrypt PS-03",
  description:
    "Connected urban traffic intelligence, predictive congestion management, adaptive signal optimisation, anti-herding routing, and human-approved emergency corridor engine.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${spaceMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full bg-[#09090B] text-[#F4F4F5] selection:bg-[#FF244F]/30 selection:text-white"
        suppressHydrationWarning
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
