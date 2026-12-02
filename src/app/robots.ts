import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL || "https://guifa-auto-export.vercel.app";
  return {
    rules: (process.env.SUPABASE_SCHEMA || "").includes("preview")
      ? { userAgent: "*", disallow: "/" }
      : { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/auth"] },
    sitemap: base + "/sitemap.xml",
  };
}
