import "server-only";
import { publicRows } from "./public-data";
import { configData } from "./site-config";
export async function siteMetadata() {
  const rows =
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      ? await publicRows("settings")
      : [];
  return {
    site: configData(rows, "site"),
    seo: configData(rows, "seo"),
    naming: configData(rows, "naming"),
  };
}
export const siteUrl = () =>
  process.env.NEXT_PUBLIC_SITE_URL || "https://guifa-auto-export.vercel.app";
export const previewSite = () =>
  (process.env.SUPABASE_SCHEMA || "").includes("preview");
