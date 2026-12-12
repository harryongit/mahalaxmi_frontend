import type { Metadata } from "next";
import { SITE_URL, SITE_NAME, OG_IMAGE } from "@/src/lib/seo";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://server.ambabaimahalaxmi.com/api/v1"
).replace(/\/+$/, "");

function formatSlugFallback(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function resolveOgImage(imagePath?: string | null): string {
  if (!imagePath) return OG_IMAGE;
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  if (imagePath.startsWith("/")) return `${SITE_URL}${imagePath}`;
  return OG_IMAGE;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const fallbackName = formatSlugFallback(id);

  let serviceTitle = fallbackName;
  let serviceDesc = `Book authentic ${fallbackName} at Shri Karveer Nivasini Ambabai Mahalaxmi Mandir, Kolhapur. Performed by hereditary Shreepujaks with family Sankalpa and Aashirwad Prasadam.`;
  let ogImage = OG_IMAGE;

  try {
    const res = await fetch(`${API_BASE_URL}/services/${encodeURIComponent(id)}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const payload = await res.json();
      const service = payload?.data ?? payload;
      if (service?.title) {
        serviceTitle = String(service.title);
      }
      if (service?.description) {
        serviceDesc = String(service.description).slice(0, 160);
      } else if (service?.subtitle) {
        serviceDesc = `${serviceTitle} — ${String(service.subtitle)} at Shri Ambabai Mahalaxmi Mandir, Kolhapur.`;
      }
      if (service?.image) {
        ogImage = resolveOgImage(String(service.image));
      }
    }
  } catch {
    // Fall back to slug-derived metadata if backend is unreachable during build
  }

  const pageTitle = `${serviceTitle} | Shri Ambabai Mahalaxmi Mandir, Kolhapur`;
  const canonicalUrl = `${SITE_URL}/puja/${encodeURIComponent(id)}`;

  return {
    title: pageTitle,
    description: serviceDesc,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: pageTitle,
      description: serviceDesc,
      url: canonicalUrl,
      siteName: SITE_NAME,
      images: [{ url: ogImage, width: 1200, height: 630, alt: serviceTitle }],
      type: "website",
    },
  };
}

export default function PujaDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
