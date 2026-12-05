import type { Metadata } from "next";
import {
  CORE_TEMPLE_KEYWORDS,
  TEMPLE_IMAGE,
  buildPageMetadata,
} from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About Shree Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur",
  description:
    "Discover the spiritual heritage of Shree Karveer Nivasini Ambabai Mahalaxmi Temple Kolhapur — one of the 51 Shakti Peethas, its Chalukya-era origins, Swayambhu idol, and living daily traditions.",
  path: "/about",
  image: TEMPLE_IMAGE,
  keywords: [
    ...CORE_TEMPLE_KEYWORDS,
    "about Ambabai temple Kolhapur",
    "Karveer Nivasini Mahalaxmi significance",
    "Swayambhu idol Kolhapur Mahalaxmi",
    "Chalukya Hemadpanthi temple Maharashtra",
  ],
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
