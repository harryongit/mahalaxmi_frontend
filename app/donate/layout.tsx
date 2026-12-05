import type { Metadata } from "next";
import { DONATION_KEYWORDS, buildPageMetadata } from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Donate Online (Seva Dan / 80G Receipt) – Ambabai Mahalaxmi Temple Kolhapur",
  description:
    "Make a verified online donation (Dehgi / Dan) to Shree Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur for Maha Annadanam, Goushala Gou Seva, Garbhagriha lighting & temple restoration with instant 80G PDF & WhatsApp receipt.",
  path: "/donate",
  keywords: DONATION_KEYWORDS,
});

export default function DonateLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
