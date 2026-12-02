import { adminDb } from "@/lib/server";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function ProtectedAdmin({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await adminDb();
  } catch {
    redirect("/admin/login");
  }
  return children;
}
