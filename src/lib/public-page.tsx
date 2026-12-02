import { publicData, publicRows } from "@/lib/public-data";
import PublicSite from "@/components/public-site";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { siteMetadata, siteUrl } from "./site-metadata";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}): Promise<Metadata> {
  const { path = [] } = await params;
  const { site, seo, naming } = await siteMetadata();
  let title: string | undefined;
  if (path[0] === "cars" && path[1]) {
    const categories = await publicRows("categories");
    const category = categories.find((x) => x.id === path[1]);
    if (category) title = category.data.title;
    else {
      const [vehicle] = await publicRows("vehicles", path[1]);
      if (vehicle)
        title = `${vehicle.data.brand} ${vehicle.data.model} ${vehicle.data.year || ""}`;
    }
  }
  const pageTitle =
    title ||
    naming[path[0] || "home"] ||
    {
      cars: "Vehicles",
      about: "About Us",
      parts: "Auto Parts",
      process: "How to Buy",
      inquiry: "Inquiry",
      faq: "FAQ",
      privacy: "Privacy Policy",
      terms: "Terms of Service",
      cookies: "Cookie Policy",
    }[path[0] || ""] ||
    seo.pageTitle ||
    site.siteName;
  const canonical = new URL("/" + path.join("/"), siteUrl()).toString();
  return {
    title: path.length ? pageTitle : { absolute: pageTitle },
    description:
      seo.description || "Quality new, used and special vehicles from China.",
    keywords: seo.keywords,
    alternates: { canonical },
    openGraph: {
      title: pageTitle,
      description: seo.description,
      siteName: site.siteName,
      url: canonical,
      type: "website",
      images: seo.ogImage ? [seo.ogImage] : [],
    },
    twitter: {
      card: seo.ogImage ? "summary_large_image" : "summary",
      title: pageTitle,
      description: seo.description,
      site: seo.twitterSite || undefined,
      images: seo.ogImage ? [seo.ogImage] : [],
    },
  };
}
export async function PublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { path = [] } = await params;
  const route = "/" + path.join("/");
  const dynamicQuery =
    path[0] === "inquiry" ||
    (path[0] === "cars" && (!path[1] || !/^\d+$/.test(path[1])));
  const rawSearch = dynamicQuery ? await searchParams : {};
  const search = Object.fromEntries(
    Object.entries(rawSearch).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
  const { records: data, initialCatalog } = await publicData(route, search);
  if (path[0] === "cars" && path[1]) {
    const alias = data.categories.find((x) =>
      x.data.aliases?.includes(path[1]),
    );
    if (alias) permanentRedirect("/cars/" + alias.id);
  }
  if (
    path.length > 2 ||
    (path.length > 1 && path[0] !== "cars") ||
    ![
      "",
      "cars",
      "about",
      "parts",
      "process",
      "faq",
      "inquiry",
      "privacy",
      "terms",
      "cookies",
    ].includes(path[0] || "")
  )
    notFound();
  if (
    path[0] === "cars" &&
    path[1] &&
    !data.vehicles.some((x) => x.id === path[1]) &&
    !data.categories.some((x) => x.id === path[1])
  )
    notFound();
  return (
    <PublicSite
      contentOnly
      key={route}
      route={route}
      records={data}
      initialCatalog={initialCatalog}
      search={search}
    />
  );
}
