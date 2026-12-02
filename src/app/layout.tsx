import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "Guifa Auto Export | Quality Vehicles from China",
    template: "%s | Guifa Auto Export",
  },
  description:
    "Explore new, used and special vehicles from China. Vehicle procurement, inspection and international export services.",
};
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
