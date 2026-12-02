import { adminDb } from "@/lib/server";
import { redirect } from "next/navigation";
import AdminApp from "@/components/admin-app";
export const dynamic = "force-dynamic";
export default async function AdminPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  try {
    await adminDb();
  } catch {
    redirect("/admin/login");
  }
  const { path = [] } = await params;
  return <AdminApp resource={path[0] || "dashboard"} />;
}
