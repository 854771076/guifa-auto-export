"use client";
import { createContext, useContext } from "react";
const BrandContext = createContext<Record<string, any>>({
  siteName: "Roadora Auto",
  shortName: "ROADORA",
  logo: "",
});
export const useAdminBrand = () => useContext(BrandContext);
export default function AdminBrand({
  site,
  children,
}: {
  site: Record<string, any>;
  children: React.ReactNode;
}) {
  return <BrandContext.Provider value={site}>{children}</BrandContext.Provider>;
}
