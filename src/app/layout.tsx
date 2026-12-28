import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";
import { Providers } from "@/components/providers";
import { BUSINESS } from "@/lib/config";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BUSINESS.name} — Fresh bakes, made to order`,
    template: `%s · ${BUSINESS.name}`,
  },
  description:
    "Browse the live menu, request a bake and follow your order. A calmer way to order from a small-batch home bakery.",
  applicationName: BUSINESS.name,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: BUSINESS.name,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    title: `${BUSINESS.name} — Fresh bakes, made to order`,
    description: "Small-batch bakes, made for your moments. Browse the menu and request your next bake.",
    siteName: BUSINESS.name,
    images: [{ url: "/images/menu/hero-cake.jpg", width: 1400, height: 933, alt: "A handcrafted cake from the bakery" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BUSINESS.name} — Fresh bakes, made to order`,
    description: "Small-batch bakes, made for your moments.",
    images: ["/images/menu/hero-cake.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#f4efe7",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-cream text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
