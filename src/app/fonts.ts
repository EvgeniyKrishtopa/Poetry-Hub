import { Geist_Mono, Noto_Sans, Prata } from "next/font/google";

// Shared by the root layout and `global-error.tsx`, which replaces it. Two type roles (vintage-design-upgrade D2):
// Noto Sans for text, Prata for headings, titles and names. Both are self-hosted by `next/font`.
export const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin", "cyrillic"],
});

// Prata has a single weight, so it is the only one loaded and `globals.css` forbids synthesised bold.
export const prata = Prata({
  variable: "--font-prata",
  subsets: ["latin", "cyrillic"],
  weight: "400",
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
