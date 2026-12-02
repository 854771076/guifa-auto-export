import { PublicPage, generateMetadata as metadata } from "@/lib/public-page";
export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
};
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return metadata({ params: Promise.resolve({ path: ["cars", id] }) });
}
export default async function Car({ params, searchParams }: Props) {
  const { id } = await params;
  return PublicPage({
    params: Promise.resolve({ path: ["cars", id] }),
    searchParams,
  });
}
