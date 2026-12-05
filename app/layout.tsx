import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@/src/styles.css";
import Providers from "./providers";
import { Toaster } from "sonner";
import { JsonLd } from "@/src/components/JsonLd";
import {
  SITE_NAME,
  SITE_URL,
  SITE_TITLE,
  SITE_DESCRIPTION,
  OG_IMAGE,
  TEMPLE_IMAGE,
  PUJA_IMAGE,
  LOGO_IMAGE,
  TEMPLE_ADDRESS,
  TEMPLE_PHONE,
  TEMPLE_EMAIL,
  SOCIAL_LINKS,
  ALL_TEMPLE_KEYWORDS,
} from "@/src/lib/seo";

export const viewport: Viewport = {
  themeColor: "#FCF9F3",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  category: "Religion & Spirituality",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  keywords: ALL_TEMPLE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_IN",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Shree Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
};

import { AnalyticsTracker } from "@/src/components/AnalyticsTracker";
import { MusicPlayer } from "@/src/components/temple/MusicPlayer";

const templeSchema = {
  "@context": "https://schema.org",
  "@type": ["HinduTemple", "TouristAttraction", "LandmarksOrHistoricalBuildings"],
  "@id": `${SITE_URL}/#temple`,
  name: "Shri Mahalakshmi (Ambabai) Temple, Kolhapur",
  alternateName: [
    "Karveer Nivasini Ambabai Mahalaxmi Mandir",
    "Mahalakshmi Mandir Kolhapur",
    "Ambabai Mandir",
    "Dakshin Kashi Kolhapur",
  ],
  url: SITE_URL,
  telephone: TEMPLE_PHONE,
  email: TEMPLE_EMAIL,
  image: [OG_IMAGE, TEMPLE_IMAGE, PUJA_IMAGE],
  logo: LOGO_IMAGE,
  description: SITE_DESCRIPTION,
  address: TEMPLE_ADDRESS,
  hasMap: "https://maps.google.com/?q=16.7028,74.2404",
  geo: {
    "@type": "GeoCoordinates",
    latitude: 16.7028,
    longitude: 74.2404,
  },
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    opens: "04:45",
    closes: "22:30",
  },
  isAccessibleForFree: true,
  publicAccess: true,
  sameAs: [
    "https://en.wikipedia.org/wiki/Mahalakshmi_Temple,_Kolhapur",
    SOCIAL_LINKS.facebook,
    SOCIAL_LINKS.instagram,
  ],
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  alternateName: "Ambabai Mahalaxmi Online Puja & Seva Portal",
  url: SITE_URL,
  inLanguage: ["en-IN", "mr-IN", "hi-IN"],
  about: { "@id": `${SITE_URL}/#temple` },
  publisher: { "@id": `${SITE_URL}/#organization` },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: LOGO_IMAGE,
  address: TEMPLE_ADDRESS,
  sameAs: [
    "https://en.wikipedia.org/wiki/Mahalakshmi_Temple,_Kolhapur",
    SOCIAL_LINKS.facebook,
    SOCIAL_LINKS.instagram,
  ],
  contactPoint: {
    "@type": "ContactPoint",
    telephone: TEMPLE_PHONE,
    contactType: "customer service",
    areaServed: "IN",
    availableLanguage: ["en", "mr", "hi"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <JsonLd data={templeSchema} />
        <JsonLd data={websiteSchema} />
        <JsonLd data={organizationSchema} />
        <link rel="icon" href="/logo.png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <meta name="geo.region" content="IN-MH" />
        <meta name="geo.placename" content="Kolhapur" />
        <meta name="geo.position" content="16.7028;74.2404" />
        <meta name="ICBM" content="16.7028, 74.2404" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@700;900&family=Cinzel:wght@600;700;800;900&family=Playfair+Display:ital,wght@0,600;0,700;0,800;0,900;1,600;1,700&family=Cormorant+Garamond:wght@400;500;600;700&family=Inter:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-background text-foreground antialiased">
        <Toaster richColors position="top-right" />
        <AnalyticsTracker />
        <Providers>
          {children}
          <MusicPlayer />
        </Providers>
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}