import { PublicPage, generateMetadata as metadata } from "@/lib/public-page";
export const dynamic = "force-dynamic";
export function generateMetadata() {
  return metadata({ params: Promise.resolve({ path: ["inquiry"] }) });
}
export default function Inquiry({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  return PublicPage({
    params: Promise.resolve({ path: ["inquiry"] }),
    searchParams,
  });
}
