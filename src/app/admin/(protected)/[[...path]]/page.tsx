import AdminApp from "@/components/admin-app";
export const dynamic = "force-dynamic";
export default async function AdminPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  return <AdminApp resource={path[0] || "dashboard"} />;
}
