export const SITE_NAME = "Ambabai Mahalaxmi Temple, Kolhapur";
export const SITE_TITLE =
  "Ambabai Mahalaxmi Temple Kolhapur - Online Puja & Seva";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.ambabaimahalaxmi.com").replace(/\/+$/, "");

export const SITE_DESCRIPTION =
  "Official portal of Karveer Nivasini Ambabai Mahalaxmi Temple Kolhapur. Book online puja & seva, check darshan timings, and explore temple history.";

export const TEMPLE_ADDRESS = {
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

export const festivals = [
  {
    name: "Kirnotsav (Sun Rays Festival)",
    slug: "kirnotsav",
    image: `${SITE_URL}/assets/temple.png`,
    description:
      "Rare natural miracle observed at Kolhapur Mahalaxmi Mandir when the setting sun's golden rays fall directly on the feet, waist, and face of Goddess Ambabai.",
  },
  {
    name: "Navratri Utsav",
    slug: "navratri",
    image: `${SITE_URL}/assets/devi.png`,
    description:
      "Nine sacred nights with 9 Alankar forms of Mahalaxmi, Gaja-Shringar processions, havan and daily Maha Aarti.",
  },
  {
    name: "Rathotsav (Chariot Procession)",
    slug: "rathotsav",
    image: `${SITE_URL}/assets/puja.png`,
    description:
      "Annual golden chariot procession of Goddess Ambabai through the historic streets of Kolhapur.",
  },
  {
    name: "Karthikai Deepotsav",
    slug: "karthikai-deepotsav",
    image: `${SITE_URL}/assets/temple.png`,
    description:
      "The temple courtyard is illuminated with 108,000 earthen oil lamps on this grand festival of light.",
  },
];