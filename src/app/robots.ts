export const revalidate = 0;
import { siteMetadata, siteUrl, previewSite } from "@/lib/site-metadata";
import type { MetadataRoute } from "next";
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { seo } = await siteMetadata();
  const base = siteUrl();
  return {
    rules:
      previewSite() || seo.noIndex
        ? { userAgent: "*", disallow: "/" }
        : { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/auth"] },
    sitemap: base + "/sitemap.xml",
  };
}
