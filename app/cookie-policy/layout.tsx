import type { Metadata } from "next";
import { SITE_URL, SITE_NAME, OG_IMAGE } from "@/src/lib/seo";

const title = "Cookie Policy | Shri Ambabai Mahalaxmi Mandir, Kolhapur";
const description =
  "Understand how cookies and essential session storage are used on the Shri Ambabai Mahalaxmi Mandir Seva Portal.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/cookie-policy` },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/cookie-policy`,
    siteName: SITE_NAME,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: title }],
    type: "website",
  },
};

export default function CookiePolicyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
