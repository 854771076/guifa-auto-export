"use client";
import { usePathname } from "next/navigation";
import PublicSite from "./public-site";
import type { RecordRow } from "@/lib/resources";
export default function PublicShell({
  records,
  children,
}: {
  records: Record<string, RecordRow[]>;
  children: React.ReactNode;
}) {
  return (
    <PublicSite
      route={usePathname()}
      records={records}
      initialCatalog={null}
      search={{}}
    >
      {children}
    </PublicSite>
  );
}
