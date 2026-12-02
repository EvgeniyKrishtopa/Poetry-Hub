import { Geist, Geist_Mono } from "next/font/google";

// Shared by the root layout and `global-error.tsx`, which replaces it.
export const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
