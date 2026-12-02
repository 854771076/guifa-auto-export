import { PublicPage, generateMetadata as metadata } from "@/lib/public-page";
export const revalidate = 0;
export function generateStaticParams() {
  return [];
}
type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
};
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return metadata({ params: Promise.resolve({ path: ["cars", id] }) });
}
export default async function Car({ params }: Props) {
  const { id } = await params;
  return PublicPage({
    params: Promise.resolve({ path: ["cars", id] }),
    searchParams: Promise.resolve({}),
  });
}
