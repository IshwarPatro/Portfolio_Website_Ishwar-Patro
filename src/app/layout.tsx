import type { Metadata, Viewport } from "next";
import "./globals.css";
import { portfolioConfig } from "@/config/portfolio.config";

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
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
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <body className="bg-[var(--desk-bg)] text-[var(--desk-ink)] font-mono-code min-h-screen relative selection:bg-[#0E7490] selection:text-white overflow-x-clip transition-colors duration-300">
        {children}
      </body>
    </html>
  );
}
