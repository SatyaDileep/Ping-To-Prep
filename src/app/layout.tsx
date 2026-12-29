import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";
import { Providers } from "@/components/providers";
import { BUSINESS, PROFILE } from "@/lib/config";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

const profileThemeVars: CSSProperties = {
  "--color-cream": PROFILE.theme.cream,
  "--color-cream-deep": PROFILE.theme.creamDeep,
  "--color-paper": PROFILE.theme.paper,
  "--color-paper-warm": PROFILE.theme.paperWarm,
  "--color-ink": PROFILE.theme.ink,
  "--color-muted": PROFILE.theme.muted,
  "--color-faint": PROFILE.theme.faint,
  "--color-line": PROFILE.theme.line,
  "--color-line-strong": PROFILE.theme.lineStrong,
  "--color-brand": PROFILE.theme.brand,
  "--color-brand-dark": PROFILE.theme.brandDark,
  "--color-brand-soft": PROFILE.theme.brandSoft,
  "--color-sage": PROFILE.theme.sage,
  "--color-sage-soft": PROFILE.theme.sageSoft,
  "--color-amber": PROFILE.theme.amber,
  "--color-amber-soft": PROFILE.theme.amberSoft,
  "--color-espresso": PROFILE.theme.espresso,
  "--color-espresso-soft": PROFILE.theme.espressoSoft,
  "--color-gold": PROFILE.theme.gold,
} as CSSProperties;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BUSINESS.name} — ${BUSINESS.tagline}`,
    template: `%s · ${BUSINESS.name}`,
  },
  description:
    "Browse the live menu, request an order and follow status updates. A calmer way to order from a small-batch local business.",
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
    title: `${BUSINESS.name} — ${BUSINESS.tagline}`,
    description: BUSINESS.tagline,
    siteName: BUSINESS.name,
    images: [{ url: "/images/menu/hero-cake.jpg", width: 1400, height: 933, alt: BUSINESS.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BUSINESS.name} — ${BUSINESS.tagline}`,
    description: BUSINESS.tagline,
    images: ["/images/menu/hero-cake.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: PROFILE.theme.browserThemeColor,
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-profile={PROFILE.id} style={profileThemeVars}>
      <body className="min-h-dvh bg-cream text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
