import type { Metadata } from "next";
import { SITE_URL, SITE_NAME, OG_IMAGE } from "@/src/lib/seo";

const title = "Privacy Policy | Shri Ambabai Mahalaxmi Mandir, Kolhapur";
const description =
  "Read the Privacy Policy of Shri Karveer Nivasini Ambabai Mahalaxmi Mandir Seva Portal covering devotee data, seva bookings, and payment security.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/privacy-policy` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/privacy-policy`,
    siteName: SITE_NAME,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: title }],
    type: "website",
  },
};

export default function PrivacyPolicyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
