import type { Metadata } from "next";
import AdminBrand from "@/components/admin-brand";
import { siteMetadata } from "@/lib/site-metadata";
export const revalidate = 0;
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { site } = await siteMetadata();
  return <AdminBrand site={site}>{children}</AdminBrand>;
}
