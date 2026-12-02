import { PublicPage, generateMetadata as metadata } from "@/lib/public-page";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const search = await searchParams;
  const category = Array.isArray(search.category)
    ? search.category[0]
    : search.category;
  return metadata({
    params: Promise.resolve({ path: category ? ["cars", category] : ["cars"] }),
  });
}
export default async function Cars({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const search = await searchParams;
  const category = Array.isArray(search.category)
    ? search.category[0]
    : search.category;
  return PublicPage({
    params: Promise.resolve({ path: category ? ["cars", category] : ["cars"] }),
    searchParams: Promise.resolve(search),
  });
}
