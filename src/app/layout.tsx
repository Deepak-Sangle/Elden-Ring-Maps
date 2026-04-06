import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://eldenringmaps.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Elden Ring Maps — Save File Inventory Extractor",
    template: "%s | Elden Ring Maps",
  },
  description:
    "Upload your Elden Ring .sl2 save file to extract your full inventory and discover what items remain hidden across the Lands Between.",
  keywords: [
    "Elden Ring",
    "Elden Ring map",
    "Elden Ring save file",
    "Elden Ring inventory",
    "Elden Ring item tracker",
    "Lands Between",
    "sl2 parser",
    "Elden Ring checklist",
  ],
  authors: [{ name: "Elden Ring Maps" }],
  creator: "Elden Ring Maps",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Elden Ring Maps",
    title: "Elden Ring Maps — Save File Inventory Extractor",
    description:
      "Upload your Elden Ring .sl2 save file to extract your full inventory and discover what items remain hidden across the Lands Between.",
    images: [
      {
        url: "/elden.png",
        width: 1200,
        height: 630,
        alt: "Elden Ring Maps",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Elden Ring Maps — Save File Inventory Extractor",
    description:
      "Upload your Elden Ring .sl2 save file to extract your full inventory and discover what items remain hidden across the Lands Between.",
    images: ["/elden.png"],
  },
  icons: {
    icon: "/elden.png",
    apple: "/elden.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  alternates: {
    canonical: siteUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
