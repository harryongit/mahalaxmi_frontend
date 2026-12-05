import type { Metadata } from "next";
import { HomeClient } from "@/src/components/temple/HomeClient";
import { JsonLd } from "@/src/components/JsonLd";
import { getServerContent } from "@/src/lib/server-content";
import {
  ALL_TEMPLE_KEYWORDS,
  SITE_DESCRIPTION,
  SITE_TITLE,
  SITE_URL,
  buildPageMetadata,
} from "@/src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
  keywords: ALL_TEMPLE_KEYWORDS,
});

const homeBreadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: SITE_URL,
    },
  ],
};

export default async function Home() {
  const { testimonials, gallery } = await getServerContent();

  return (
    <>
      <JsonLd data={homeBreadcrumbSchema} />
      <HomeClient initialTestimonials={testimonials} initialGallery={gallery} />
    </>
  );
}
