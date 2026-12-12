import type { Metadata } from "next";
import { SITE_URL, SITE_NAME, OG_IMAGE } from "@/src/lib/seo";

const title = "Terms & Conditions | Shri Ambabai Mahalaxmi Mandir, Kolhapur";
const description =
  "Terms and Conditions governing online Puja Seva bookings, e-Hundi donations, and Aashirwad Prasadam dispatch at Shri Ambabai Mahalaxmi Mandir, Kolhapur.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/terms-and-conditions` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/terms-and-conditions`,
    siteName: SITE_NAME,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: title }],
    type: "website",
  },
};

export default function TermsAndConditionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
