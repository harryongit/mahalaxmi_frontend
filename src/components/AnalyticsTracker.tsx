"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { API_BASE_URL } from "@/src/lib/api";
import { normalizeValidPublicRoute } from "@/src/lib/routes";

export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const validPath = normalizeValidPublicRoute(pathname);
    if (!validPath) return; // Skip /admin, 404, bot, and removed routes

    fetch(`${API_BASE_URL}/analytics/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ path: validPath }),
    }).catch((err) => console.error("Analytics tracking failed", err));
  }, [pathname]);

  return null;
}
