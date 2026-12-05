import type { MetadataRoute } from "next";
import { API_BASE_URL } from "@/src/lib/api";
import { SITE_URL } from "@/src/lib/seo";

export const revalidate = 3600;

const STATIC_ROUTES: {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}[] = [
  { path: "/", changeFrequency: "daily", priority: 1.0 },
  { path: "/rituals", changeFrequency: "daily", priority: 0.95 },
  { path: "/darshan-timings", changeFrequency: "weekly", priority: 0.9 },
  { path: "/shree-ambabai-temple-kolhapur", changeFrequency: "monthly", priority: 0.9 },
  { path: "/festivals", changeFrequency: "weekly", priority: 0.9 },
  { path: "/panchang", changeFrequency: "daily", priority: 0.9 },
  { path: "/donate", changeFrequency: "monthly", priority: 0.85 },
  { path: "/navratri", changeFrequency: "monthly", priority: 0.85 },
  { path: "/prasadam", changeFrequency: "monthly", priority: 0.8 },
  { path: "/mantras", changeFrequency: "monthly", priority: 0.8 },
  { path: "/108-names", changeFrequency: "monthly", priority: 0.8 },
  { path: "/kundli", changeFrequency: "weekly", priority: 0.8 },
  { path: "/nearby-attractions", changeFrequency: "monthly", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.75 },
  { path: "/temple-history", changeFrequency: "monthly", priority: 0.75 },
  { path: "/how-to-reach", changeFrequency: "monthly", priority: 0.75 },
  { path: "/temples-in-kolhapur", changeFrequency: "monthly", priority: 0.75 },
  { path: "/accommodation", changeFrequency: "monthly", priority: 0.7 },
  { path: "/parking", changeFrequency: "monthly", priority: 0.7 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { path: "/gallery", changeFrequency: "weekly", priority: 0.65 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.65 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms-and-conditions", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cookie-policy", changeFrequency: "yearly", priority: 0.3 },
];

const FALLBACK_PUJA_SLUGS = [
  "s1",
  "s2",
  "s3",
  "s4",
  "s5",
  "s6",
  "c1",
  "c2",
  "c3",
  "n1",
  "n2",
  "n3",
  "o1",
  "o2",
  "o3",
  "e1",
  "e2",
  "e3",
];

async function getLivePujaSlugs(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/services/`, {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return FALLBACK_PUJA_SLUGS;
    const body = await res.json();
    const list = Array.isArray(body?.data) ? body.data : Array.isArray(body) ? body : [];
    const liveSlugs = list
      .filter((item: any) => item?.is_active !== false && (item?.slug || item?.id))
      .map((item: any) => String(item.slug || item.id).trim())
      .filter(Boolean);
    return Array.from(new Set([...liveSlugs, ...FALLBACK_PUJA_SLUGS]));
  } catch {
    return FALLBACK_PUJA_SLUGS;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pujaSlugs = await getLivePujaSlugs();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: r.path === "/" ? SITE_URL : `${SITE_URL}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  const pujaEntries: MetadataRoute.Sitemap = pujaSlugs.map((slug) => ({
    url: `${SITE_URL}/puja/${encodeURIComponent(slug)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticEntries, ...pujaEntries];
}
