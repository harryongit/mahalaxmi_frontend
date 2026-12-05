import type { Metadata } from "next";
import { buildPageMetadata } from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms & Conditions – Online Puja Booking & Prasadam Delivery",
  description:
    "Terms and Conditions governing online puja booking, Abhishek & Havan sankalpa scheduling, donations, and Aashirwad Box prasadam delivery at Ambabai Mahalaxmi Temple Kolhapur.",
  path: "/terms-and-conditions",
  keywords: [
    "Ambabai Mahalaxmi terms and conditions",
    "online seva booking rules Kolhapur",
    "prasadam delivery policy",
  ],
});

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}

