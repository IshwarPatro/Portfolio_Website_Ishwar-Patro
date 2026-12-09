import type { Metadata, Viewport } from "next";
import "./globals.css";
import { portfolioConfig } from "@/config/portfolio.config";

export const viewport: Viewport = {
  themeColor: "#131B2B",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(portfolioConfig.seo.url),
  title: {
    default: `${portfolioConfig.name} | ${portfolioConfig.title}`,
    template: `%s - ${portfolioConfig.name}`,
  },
  description: portfolioConfig.description,
  keywords: portfolioConfig.seo.keywords,
  authors: portfolioConfig.seo.authors,
  creator: portfolioConfig.name,

  openGraph: {
    type: "website",
    locale: "en_US",
    url: portfolioConfig.seo.url,
    title: `${portfolioConfig.name} — ${portfolioConfig.headline}`,
    description: portfolioConfig.description,
    siteName: `${portfolioConfig.name} Portfolio`,
    images: [
      {
        url: portfolioConfig.seo.ogImage,
        width: 1200,
        height: 630,
        alt: `${portfolioConfig.name} Portfolio`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: portfolioConfig.name,
    description: portfolioConfig.description,
    creator: portfolioConfig.seo.twitterHandle,
    images: [portfolioConfig.seo.ogImage],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className="bg-[#131B2B] text-[#F0EFE0] font-ui min-h-screen relative selection:bg-[#83D7EA] selection:text-[#131B2B] overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
