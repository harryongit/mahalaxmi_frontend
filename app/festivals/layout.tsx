import type { Metadata } from "next";
import { FESTIVAL_KEYWORDS, TEMPLE_IMAGE, buildPageMetadata } from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Festivals & Utsavs at Mahalaxmi Temple Kolhapur | Kirnotsav & Navratri",
  description:
    "Explore major festivals at Shree Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur — Kirnotsav sun-ray miracle, Sharadiya Navratri Alankars, Lalita Panchami, Rathotsav golden chariot procession, and Karthikai Deepotsav.",
  path: "/festivals",
  image: TEMPLE_IMAGE,
  keywords: FESTIVAL_KEYWORDS,
});

export default function FestivalsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
