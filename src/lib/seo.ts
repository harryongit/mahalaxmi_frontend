import type { Metadata } from "next";

export const SITE_NAME = "Ambabai Mahalaxmi Temple, Kolhapur";
export const SITE_TITLE =
  "Shri Ambabai Mahalaxmi Temple Kolhapur | Online Puja, Seva & Darshan Timings";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.ambabaimahalaxmi.com"
).replace(/\/+$/, "");

export const SITE_DESCRIPTION =
  "Official online seva portal of Shree Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur (51 Shakti Peetha). Book online Puja, Abhishek, Kumkumarchan, Otee & Aashirwad Box Prasad delivery, check Darshan & Aarti timings, Kirnotsav, Navratri & Annadan donations.";

export const TEMPLE_ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: "Mahalaxmi Temple Road, Bava Ganapati Galli",
  addressLocality: "Kolhapur",
  addressRegion: "Maharashtra",
  postalCode: "416012",
  addressCountry: "IN",
};

export const TEMPLE_PHONE = "+91 7972602209";
export const TEMPLE_EMAIL = "contact@ambabaimahalaxmi.com";
export const TEMPLE_LAT = "16.7028";
export const TEMPLE_LNG = "74.2404";

export const SOCIAL_LINKS = {
  facebook: "https://www.facebook.com/people/Ambabai-Mahalaxmi/61595450204771/",
  instagram: "https://www.instagram.com/ambabaimahalaxmi/",
  whatsappOffice:
    "https://wa.me/919371623260?text=Jai%20Shree%20Ambabai%20Mahalaxmi!%20Namaste,%20I%20would%20like%20to%20inquire%20about%20temple%20darshan%20and%20puja%20seva.",
  whatsappCommunity: "https://chat.whatsapp.com/FYhRGAKRuLW8lxqkAY9Qb6",
};

export const OG_IMAGE = `${SITE_URL}/assets/devi.png`;
export const TEMPLE_IMAGE = `${SITE_URL}/assets/temple.png`;
export const PUJA_IMAGE = `${SITE_URL}/assets/puja.png`;
export const LOGO_IMAGE = `${SITE_URL}/logo.png`;

export const CORE_TEMPLE_KEYWORDS = [
  "Mahalaxmi Temple Kolhapur",
  "Ambabai Temple Kolhapur",
  "Shree Karveer Nivasini Ambabai Mahalaxmi",
  "Karveer Nivasini Ambabai",
  "Karvir Nivasini Mahalaxmi",
  "Kolhapur Mahalaxmi Mandir",
  "Ambabai Mandir Kolhapur",
  "Mahalakshmi Temple Maharashtra",
  "51 Shakti Peetha",
  "Three and a half Shakti Peetha",
  "Sade Teen Shakti Peeth",
  "Dakshin Kashi Kolhapur",
  "Karveer Kshetra",
  "Ambabai online portal",
  "कोल्हापूर महालक्ष्मी मंदिर",
  "अंबाबाई मंदिर कोल्हापूर",
  "करवीर निवासिनी महालक्ष्मी",
];

export const PUJA_SEVA_KEYWORDS = [
  "online puja booking Kolhapur",
  "Mahalaxmi puja online booking",
  "Ambabai seva booking online",
  "Panchamrut Abhishek Kolhapur",
  "Kumkumarchan Seva Mahalaxmi",
  "Padya Puja Ambabai Kolhapur",
  "Kulachar Mahapuja Kolhapur",
  "Shreesukta Havan Kolhapur",
  "Navachandi Havan Mahalaxmi",
  "Sahastra Namavali Puja",
  "Otee offering Ambabai temple",
  "Silk Saree Otee Mahalaxmi",
  "Gotra Sankalpa online puja",
  "Vedic puja booking Maharashtra",
  "online puja prasadam home delivery",
  "Aashirwad Box Ambabai Kolhapur",
  "अंबाबाई अभिषेक बुकिंग",
  "महालक्ष्मी ऑनलाइन पूजा",
];

export const DARSHAN_TIMINGS_KEYWORDS = [
  "Mahalaxmi temple darshan timings",
  "Ambabai darshan timings today",
  "Kolhapur Mahalaxmi aarti timings",
  "Ambabai temple opening and closing time",
  "Kakad Aarti Kolhapur time",
  "Sakal Aarti Ambabai temple",
  "Madhyahn Aarti Mahalaxmi",
  "Sandhya Aarti Kolhapur",
  "Shej Aarti time Ambabai",
  "Alankarik Puja Kolhapur time",
  "Mahanivedya time Mahalaxmi temple",
  "Kolhapur Ambabai live darshan",
  "अंबाबाई दर्शन वेळ",
  "कोल्हापूर महालक्ष्मी आरती वेळ",
];

export const DONATION_KEYWORDS = [
  "Ambabai temple online donation",
  "Mahalaxmi Mandir Kolhapur donation",
  "Annadan Seva Kolhapur",
  "Maha Annadanam Ambabai",
  "Goushala Gou Seva donation",
  "temple e-hundi online Kolhapur",
  "Dehgi dan Ambabai Mahalaxmi",
  "80G tax exempt temple donation",
];

export const FESTIVAL_KEYWORDS = [
  "Kirnotsav Kolhapur",
  "Kirnotsav dates Ambabai temple",
  "Sun rays festival Kolhapur Mahalaxmi",
  "Sharadiya Navratri Kolhapur",
  "Ambabai Navratri Alankar",
  "Lalita Panchami Kolhapur",
  "Rathotsav Kolhapur Ambabai",
  "Karthikai Deepotsav Mahalaxmi",
  "Kolhapur temple festival calendar",
];

export const PILGRIM_TRAVEL_KEYWORDS = [
  "how to reach Ambabai temple Kolhapur",
  "Kolhapur Mahalaxmi temple address",
  "hotels near Mahalaxmi temple Kolhapur",
  "Bhakta Niwas Kolhapur Ambabai",
  "dharamshala near Ambabai temple",
  "parking near Mahalaxmi temple Kolhapur",
  "places to visit near Ambabai temple",
  "Jyotiba temple distance from Mahalaxmi",
  "temples in Kolhapur",
  "Rankala lake Panhala fort Kolhapur",
];

export const VEDIC_ASTROLOGY_KEYWORDS = [
  "Aaj Ka Panchang Kolhapur",
  "Kolhapur Panchang today",
  "Tithi Nakshatra Sunrise Kolhapur",
  "Free Kundli generator online",
  "Janam Kundli Vedic astrology",
  "108 names of Goddess Mahalaxmi",
  "Ashtottara Shatanamavali Devi",
  "Mahalaxmi mantra lyrics",
  "Durga Bija mantra",
  "Chandi Gayatri mantra",
];

export const ALL_TEMPLE_KEYWORDS = Array.from(
  new Set([
    ...CORE_TEMPLE_KEYWORDS,
    ...PUJA_SEVA_KEYWORDS,
    ...DARSHAN_TIMINGS_KEYWORDS,
    ...FESTIVAL_KEYWORDS,
    ...DONATION_KEYWORDS,
  ])
);

export interface BuildMetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  image = OG_IMAGE,
  imageAlt = `${title} | ${SITE_NAME}`,
  noindex = false,
}: BuildMetadataOptions): Metadata {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const fullUrl = normalizedPath === "/" ? SITE_URL : `${SITE_URL}${normalizedPath}`;
  const mergedKeywords = Array.from(
    new Set([...keywords, ...CORE_TEMPLE_KEYWORDS.slice(0, 8)])
  );

  return {
    title,
    description,
    keywords: mergedKeywords,
    alternates: { canonical: normalizedPath },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_IN",
      title,
      description,
      url: fullUrl,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export const festivals = [
  {
    name: "Kirnotsav (Sun Rays Festival)",
    slug: "kirnotsav",
    image: OG_IMAGE,
    description:
      "Rare natural miracle observed at Kolhapur Mahalaxmi Mandir when the setting sun's golden rays fall directly on the feet, waist, and face of Goddess Ambabai.",
  },
  {
    name: "Navratri Utsav",
    slug: "navratri",
    image: TEMPLE_IMAGE,
    description:
      "Nine sacred nights with 9 Alankar forms of Mahalaxmi, Gaja-Shringar processions, havan and daily Maha Aarti.",
  },
  {
    name: "Rathotsav (Chariot Procession)",
    slug: "rathotsav",
    image: PUJA_IMAGE,
    description:
      "Annual golden chariot procession of Goddess Ambabai through the historic streets of Kolhapur.",
  },
  {
    name: "Karthikai Deepotsav",
    slug: "karthikai-deepotsav",
    image: TEMPLE_IMAGE,
    description:
      "The temple courtyard is illuminated with 108,000 earthen oil lamps on this grand festival of light.",
  },
];
