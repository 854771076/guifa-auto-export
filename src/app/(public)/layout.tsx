import PublicShell from "@/components/public-shell";
import { publicRows } from "@/lib/public-data";
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, categories, contacts] = await Promise.all([
    publicRows("settings"),
    publicRows("categories"),
    publicRows("contacts"),
  ]);
  return (
    <PublicShell
      records={{
        settings,
        categories,
        contacts,
        vehicles: [],
        pages: [],
        translations: [],
      }}
    >
      {children}
    </PublicShell>
  );
}
