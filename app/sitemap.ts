import type { MetadataRoute } from "next";
import { SITE_URL } from "@/src/lib/seo";

export const revalidate = 3600;

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://server.ambabaimahalaxmi.com/api/v1"
).replace(/\/+$/, "");

interface StaticRouteConfig {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}

const ACTIVE_STATIC_ROUTES: StaticRouteConfig[] = [
  { path: "", changeFrequency: "daily", priority: 1.0 },
  { path: "/rituals", changeFrequency: "daily", priority: 0.95 },
  { path: "/darshan-timings", changeFrequency: "weekly", priority: 0.9 },
  { path: "/festivals", changeFrequency: "weekly", priority: 0.9 },
  { path: "/donate", changeFrequency: "monthly", priority: 0.85 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/temple-history", changeFrequency: "monthly", priority: 0.8 },
  { path: "/how-to-reach", changeFrequency: "monthly", priority: 0.8 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.75 },
  { path: "/gallery", changeFrequency: "weekly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms-and-conditions", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cookie-policy", changeFrequency: "yearly", priority: 0.3 },
];

async function fetchActivePujaSlugs(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/services/`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const payload = await res.json();
    const list = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

    const seen = new Set<string>();
    const slugs: string[] = [];
    for (const item of list) {
      if (!item || item.is_active === false) continue;
      const ident = String(item.slug || item.id || "").trim();
      if (!ident || seen.has(ident)) continue;
      seen.add(ident);
      slugs.push(ident);
    }
    return slugs;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticEntries: MetadataRoute.Sitemap = ACTIVE_STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const pujaSlugs = await fetchActivePujaSlugs();
  const pujaEntries: MetadataRoute.Sitemap = pujaSlugs.map((slug) => ({
    url: `${SITE_URL}/puja/${encodeURIComponent(slug)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticEntries, ...pujaEntries];
}
