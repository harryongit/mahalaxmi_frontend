import type { Metadata } from "next";
import {
  DARSHAN_TIMINGS_KEYWORDS,
  PUJA_SEVA_KEYWORDS,
  buildPageMetadata,
} from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Mahalaxmi Temple Kolhapur – Puja Helpline, Enquiries & Address",
  description:
    "Contact Shree Karveer Nivasini Ambabai Mahalaxmi Temple Kolhapur office for online puja booking support, darshan timings, Gotra sankalpa seva, Annadan donations, and prasadam dispatch.",
  path: "/contact",
  keywords: [
    "contact Mahalaxmi temple Kolhapur",
    "Ambabai mandir Kolhapur helpline number",
    "Mahalaxmi temple Kolhapur address pin code",
    ...PUJA_SEVA_KEYWORDS.slice(0, 5),
    ...DARSHAN_TIMINGS_KEYWORDS.slice(0, 4),
  ],
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
