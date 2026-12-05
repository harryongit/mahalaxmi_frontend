import type { Metadata } from "next";
import { FESTIVAL_KEYWORDS, TEMPLE_IMAGE, buildPageMetadata } from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Photo & Darshan Gallery – Mahalaxmi Temple Kolhapur",
  description:
    "View sacred photos and videos of Shree Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur — golden Kirnotsav sun rays, Navratri alankars, Rathotsav chariot procession, and Hemadpanthi architecture.",
  path: "/gallery",
  image: TEMPLE_IMAGE,
  keywords: [
    "Mahalaxmi temple Kolhapur photos",
    "Ambabai Devi HD darshan images",
    "Kolhapur temple architecture gallery",
    ...FESTIVAL_KEYWORDS.slice(0, 5),
  ],
});

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
