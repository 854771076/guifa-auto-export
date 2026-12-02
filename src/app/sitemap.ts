import type { MetadataRoute } from "next";
import { inquiryDb } from "@/lib/server";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL || "https://guifa-auto-export.vercel.app";
  const db = inquiryDb();
  const [vehicles, categories] = await Promise.all([
    db.from("vehicles").select("id,updated_at").eq("enabled", true),
    db.from("categories").select("id,updated_at").eq("enabled", true),
  ]);
  return [
    ...[
      "",
      "cars",
      "about",
      "parts",
      "process",
      "inquiry",
      "faq",
      "privacy",
      "terms",
      "cookies",
    ].map((path) => ({ url: base + "/" + path })),
    ...(categories.data || []).map((x) => ({
      url: base + "/cars/" + x.id,
      lastModified: x.updated_at,
    })),
    ...(vehicles.data || []).map((x) => ({
      url: base + "/cars/" + x.id,
      lastModified: x.updated_at,
    })),
  ];
}
