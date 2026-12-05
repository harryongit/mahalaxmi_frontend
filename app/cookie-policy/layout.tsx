import type { Metadata } from "next";
import { buildPageMetadata } from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Cookie Policy – Ambabai Mahalaxmi Temple Portal",
  description:
    "Cookie Policy explaining how essential session cookies are used for devotee authentication, online puja booking checkout, and site preferences.",
  path: "/cookie-policy",
  keywords: ["Ambabai Mahalaxmi cookie policy", "devotee portal cookies"],
});

export default function CookiePolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

