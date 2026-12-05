import type { Metadata } from "next";
import { buildPageMetadata } from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy – Online Puja & Devotee Portal",
  description:
    "Privacy Policy for Shree Karveer Nivasini Ambabai Mahalaxmi Temple Kolhapur online puja booking, gotra sankalpa data, WhatsApp confirmations, and Razorpay payments.",
  path: "/privacy-policy",
  keywords: [
    "Ambabai Mahalaxmi privacy policy",
    "online puja booking data privacy",
    "devotee privacy Kolhapur temple",
  ],
});

export default function PrivacyPolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

