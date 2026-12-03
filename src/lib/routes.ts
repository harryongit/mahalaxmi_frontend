/**
 * Canonical catalog of existing public frontend routes & friendly labels.
 * Shared by AnalyticsTracker (at ingest) and Admin Analytics (at display)
 * so removed, 404, bot, or admin routes are excluded from Top Performing Pages.
 */
export const VALID_PUBLIC_ROUTE_LABELS: Record<string, string> = {
  "/": "Home (Landing Page)",
  "/108-names": "108 Sacred Names",
  "/about": "About Temple",
  "/accommodation": "Accommodation",
  "/bookings": "My Puja Bookings",
  "/checkout": "Puja Checkout",
  "/contact": "Contact & Helpline",
  "/cookie-policy": "Cookie Policy",
  "/darshan-timings": "Darshan Timings",
  "/delete-account": "Delete Account",
  "/donate": "Donations & 80G Seva",
  "/faq": "FAQs",
  "/festivals": "Temple Festivals",
  "/gallery": "Photo & Video Gallery",
  "/how-to-reach": "How to Reach Kolhapur",
  "/kundli": "Vedic Kundli",
  "/login": "Devotee Login",
  "/mantras": "Sacred Mantras",
  "/navratri": "Navratri Utsav",
  "/nearby-attractions": "Nearby Attractions",
  "/panchang": "Daily Panchang",
  "/parking": "Temple Parking Guide",
  "/prasadam": "Aashirwad Prasadam",
  "/privacy-policy": "Privacy Policy",
  "/profile": "Devotee Profile",
  "/rituals": "Sacred Rituals & Pujas",
  "/shree-ambabai-temple-kolhapur": "Shree Ambabai Temple Kolhapur",
  "/temple-history": "Temple History",
  "/temples-in-kolhapur": "Temples in Kolhapur",
  "/terms-and-conditions": "Terms & Conditions",
};

export function normalizeValidPublicRoute(rawPath?: string | null): string | null {
  if (!rawPath) return null;
  let clean = rawPath.split("?")[0].split("#")[0].trim();
  if (!clean || !clean.startsWith("/")) return null;
  if (clean.length > 1) {
    clean = clean.replace(/\/+$/, "");
  }
  const lower = clean.toLowerCase();

  if (
    lower.startsWith("/admin") ||
    lower.startsWith("/api") ||
    lower.startsWith("/_next")
  ) {
    return null;
  }

  if (Object.prototype.hasOwnProperty.call(VALID_PUBLIC_ROUTE_LABELS, lower)) {
    return lower;
  }

  if (lower.startsWith("/puja/")) {
    const seg = lower.slice("/puja/".length).replace(/^\/+|\/+$/g, "");
    if (seg && !seg.includes("/") && !seg.includes(".")) {
      return `/puja/${seg}`;
    }
  }

  return null;
}

export function getPublicRouteLabel(path: string, services?: { id?: number | string; slug?: string; title?: string }[]): string {
  const normalized = normalizeValidPublicRoute(path);
  if (!normalized) return path;

  if (VALID_PUBLIC_ROUTE_LABELS[normalized]) {
    return VALID_PUBLIC_ROUTE_LABELS[normalized];
  }

  if (normalized.startsWith("/puja/")) {
    const ident = normalized.slice("/puja/".length);
    const matched = Array.isArray(services)
      ? services.find(
          (s) =>
            String(s.slug || "").toLowerCase() === ident ||
            String(s.id ?? "") === ident ||
            `s${s.id}` === ident
        )
      : null;
    if (matched?.title) {
      return matched.title;
    }
    const readable = ident
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return `Puja: ${readable}`;
  }

  return normalized;
}
