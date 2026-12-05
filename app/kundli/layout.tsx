import type { Metadata } from "next";
import { VEDIC_ASTROLOGY_KEYWORDS, buildPageMetadata } from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Free Online Kundli Generator | Vedic Janam Kundli & Birth Chart",
  description:
    "Generate your free Vedic Janam Kundli (birth chart), Lagna chart, planetary positions, and Nakshatra details online blessed by Shri Ambabai Mahalaxmi Temple Kolhapur.",
  path: "/kundli",
  keywords: [
    ...VEDIC_ASTROLOGY_KEYWORDS,
    "free online kundli",
    "janam patrika online",
    "vedic birth chart calculator",
    "lagna chart generator",
  ],
});

export default function KundliLayout({ children }: { children: React.ReactNode }) {
  return children;
}

