import type { Metadata } from "next";
import {
  DARSHAN_TIMINGS_KEYWORDS,
  PUJA_IMAGE,
  PUJA_SEVA_KEYWORDS,
  buildPageMetadata,
} from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Daily Rituals, Aarti Timings & Online Puja Booking",
  description:
    "Book online puja & seva at Shri Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur — Panchamrut Abhishek, Kumkumarchan, Padya Puja, Kulachar Mahapuja, Otee & Shreesukta Havan with consecrated Aashirwad Box prasadam delivery.",
  path: "/rituals",
  image: PUJA_IMAGE,
  keywords: [
    ...PUJA_SEVA_KEYWORDS,
    ...DARSHAN_TIMINGS_KEYWORDS.slice(0, 6),
    "book Kolhapur Ambabai abhishek",
    "online seva portal Mahalaxmi",
  ],
});

export default function RitualsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
