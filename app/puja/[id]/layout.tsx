import type { Metadata } from "next";
import { JsonLd } from "@/src/components/JsonLd";
import { API_BASE_URL, getMediaUrl } from "@/src/lib/api";
import {
  OG_IMAGE,
  PUJA_SEVA_KEYWORDS,
  SITE_NAME,
  SITE_URL,
  buildPageMetadata,
} from "@/src/lib/seo";

const PUJA_NAMES: Record<string, string> = {
  s1: "Kumkumarchan Seva",
  s2: "Panchamrut Abhishek",
  s3: "Padya Puja & Archana",
  s4: "Kulachar Mahapuja",
  s5: "Sahastra Namavali Puja",
  s6: "Shreesukta & Navachandi Havan",
  c1: "Regular Otee Offering",
  c2: "Silk Saree Otee Offering",
  c3: "Silver Chhatra Arpan",
  n1: "Puranpoli Naivedya Bhog",
  n2: "Brahman Bhojan Seva",
  n3: "Suwasini & Kumarika Bhojan",
  o1: "Annadan Mahaseva",
  o2: "Goushala Gou Seva",
  o3: "Sahastra Deepam Lighting",
  e1: "Kirnotsav Sun-Ray Special Puja",
  e2: "Sharadiya Navratri 9-Day Seva",
  e3: "Chaitra Rathotsav Chariot Seva",
};

interface Props {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}

async function fetchPujaService(ident: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/services/${encodeURIComponent(ident)}`, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.data || body || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const service = await fetchPujaService(id);
  const name =
    service?.title ||
    PUJA_NAMES[id] ||
    id
      .split("-")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ") ||
    "Online Puja";
  const category = service?.category ? `${service.category} ` : "";
  const description =
    (service?.description && String(service.description).trim().slice(0, 155)) ||
    `Book ${name} online at Shri Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur. Performed by temple Vedic pujaris with your Gotra & Sankalpa recitation and Aashirwad Box prasadam delivery.`;

  const resolvedImg = service?.image ? getMediaUrl(service.image) : "";
  const ogImg =
    resolvedImg && resolvedImg.startsWith("http") ? resolvedImg : OG_IMAGE;

  return buildPageMetadata({
    title: `${name} – Online Booking at Mahalaxmi Temple Kolhapur`,
    description,
    path: `/puja/${id}`,
    image: ogImg,
    imageAlt: `${name} | ${SITE_NAME}`,
    keywords: [
      name,
      `${name} online booking`,
      `${name} Kolhapur Mahalaxmi temple`,
      `Ambabai temple ${name}`,
      `${category}puja Kolhapur`,
      ...PUJA_SEVA_KEYWORDS,
    ],
  });
}

export default async function PujaLayout({ params, children }: Props) {
  const { id } = await params;
  const service = await fetchPujaService(id);
  const name = service?.title || PUJA_NAMES[id] || "Online Puja & Seva";
  const url = `${SITE_URL}/puja/${encodeURIComponent(id)}`;
  const price = Number(service?.price || 0);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name,
      serviceType: service?.category || "Hindu Puja & Vedic Ritual",
      description:
        service?.description ||
        `Authentic online ${name} performed at Shree Karveer Nivasini Ambabai Mahalaxmi Temple, Kolhapur.`,
      url,
      provider: {
        "@type": "HinduTemple",
        name: SITE_NAME,
        url: SITE_URL,
      },
      areaServed: {
        "@type": "Country",
        name: "India",
      },
      ...(price > 0
        ? {
            offers: {
              "@type": "Offer",
              priceCurrency: "INR",
              price,
              availability: "https://schema.org/InStock",
              url,
            },
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Daily Rituals & Pujas", item: `${SITE_URL}/rituals` },
        { "@type": "ListItem", position: 3, name, item: url },
      ],
    },
  ];

  return (
    <>
      <JsonLd data={schema} />
      {children}
    </>
  );
}
