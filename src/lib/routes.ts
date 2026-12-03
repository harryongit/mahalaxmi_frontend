/**
 * Canonical catalog of pages actively used and linked in the website.
 * Shared by AnalyticsTracker (at ingest) and Admin Analytics (at display)
 * so unused, removed, 404, bot, or admin routes are excluded from Top Performing Pages.
 */
export const VALID_PUBLIC_ROUTE_LABELS: Record<string, string> = {
  "/": "Home (Landing Page)",
  "/about": "About Mandir",
  "/rituals": "Rituals & Online Pujas",
  "/gallery": "Sacred Photo Gallery",
  "/festivals": "Festivals & Utsavs",
  "/donate": "Donate (80G Seva)",
  "/bookings": "My Puja Bookings",
  "/profile": "Devotee Profile",
  "/checkout": "Puja Checkout",
  "/contact": "Contact Helpline",
  "/darshan-timings": "Darshan & Aarti Timings",
  "/temple-history": "Temple History",
  "/how-to-reach": "How to Reach Temple",
  "/faq": "Devotee FAQs",
  "/prasadam": "Aashirwad Prasadam",
  "/login": "Devotee Login",
  "/privacy-policy": "Privacy Policy",
  "/terms-and-conditions": "Terms & Conditions",
  "/cookie-policy": "Cookie Policy",
  "/delete-account": "Delete My Account",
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

