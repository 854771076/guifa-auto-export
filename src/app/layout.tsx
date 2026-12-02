import type { Metadata } from "next";
import { siteMetadata, siteUrl, previewSite } from "@/lib/site-metadata";
import "./globals.css";
import "./inquiries.css";
export async function generateMetadata(): Promise<Metadata> {
  const { site, seo } = await siteMetadata();
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: seo.pageTitle || site.siteName,
      template: seo.titleTemplate.includes("%s")
        ? seo.titleTemplate
        : `%s | ${site.siteName}`,
    },
    applicationName: site.siteName,
    description: seo.description,
    keywords: seo.keywords,
    icons: site.favicon
      ? { icon: site.favicon, apple: site.favicon }
      : undefined,
    robots: {
      index: !previewSite() && !seo.noIndex,
      follow: !previewSite() && !seo.noIndex,
    },
    verification: seo.googleVerification
      ? { google: seo.googleVerification }
      : undefined,
  };
}
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
