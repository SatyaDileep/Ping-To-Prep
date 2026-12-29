import type { CSSProperties } from "react";
import { localRetailProfile } from "@/profiles/local-retail";
import { tiffinKitchenProfile } from "@/profiles/tiffin-kitchen";
import type { ProfileTheme } from "@/profiles/types";
import { umasBakehubProfile } from "@/profiles/umas-bakehub";

export type VerticalId = "bakery" | "tiffin" | "hampers" | "florist" | "retail";
export type ThemePresetId = "chocolate" | "terracotta" | "slate" | "matcha" | "berry";

export interface SiteSampleItem {
  name: string;
  variant_label: string;
  price: number;
}

export interface SitePreviewData {
  id: string;
  slug: string;
  status: "new" | "previewed" | "approved" | "pr_opened" | "live" | "archived";
  business_name: string;
  owner_name: string;
  city: string;
  vertical: VerticalId;
  theme_preset: ThemePresetId;
  storefront_ordering: boolean;
  tagline: string | null;
  sample_items: SiteSampleItem[];
  created_at: string;
}

export const VERTICAL_OPTIONS: Array<{
  id: VerticalId;
  label: string;
  taglineHint: string;
  defaultTheme: ThemePresetId;
  sampleItems: SiteSampleItem[];
}> = [
  {
    id: "bakery",
    label: "Home bakery",
    taglineHint: "Small-batch brownies, cakes & cookies baked fresh to order.",
    defaultTheme: "chocolate",
    sampleItems: [
      { name: "Fudgy Brownie", variant_label: "Box of 6", price: 420 },
      { name: "Classic Blondie", variant_label: "Box of 6", price: 380 },
      { name: "Chocolate Truffle Cake", variant_label: "500 g", price: 650 },
    ],
  },
  {
    id: "tiffin",
    label: "Tiffin / home kitchen",
    taglineHint: "Fresh homestyle dosas, batters & chutneys made every morning.",
    defaultTheme: "terracotta",
    sampleItems: [
      { name: "Idli / Dosa Batter", variant_label: "1 kg pack", price: 95 },
      { name: "Homestyle Tiffin Meal", variant_label: "1 box", price: 140 },
      { name: "Peanut Chutney", variant_label: "250 g", price: 110 },
    ],
  },
  {
    id: "hampers",
    label: "Gift hampers",
    taglineHint: "Curated festive boxes & custom hampers packed with care.",
    defaultTheme: "berry",
    sampleItems: [
      { name: "Classic Festive Hamper", variant_label: "Medium box", price: 850 },
      { name: "Dry Fruit & Chocolate Box", variant_label: "500 g", price: 620 },
    ],
  },
  {
    id: "florist",
    label: "Florist / studio",
    taglineHint: "Hand-tied bouquets & fresh arrangements for every occasion.",
    defaultTheme: "matcha",
    sampleItems: [
      { name: "Seasonal Bouquet", variant_label: "Standard", price: 550 },
      { name: "Pastel Rose Wrap", variant_label: "12 stems", price: 780 },
    ],
  },
  {
    id: "retail",
    label: "Local shop / retail",
    taglineHint: "Honest pricing, quick stock checks & WhatsApp updates.",
    defaultTheme: "slate",
    sampleItems: [
      { name: "Inverter Battery 150Ah", variant_label: "Standard", price: 12500 },
      { name: "Two-Wheeler Battery", variant_label: "4Ah", price: 1150 },
    ],
  },
];

export const THEME_PRESETS: Record<
  ThemePresetId,
  { id: ThemePresetId; label: string; theme: ProfileTheme }
> = {
  chocolate: {
    id: "chocolate",
    label: "Cocoa",
    theme: umasBakehubProfile.theme,
  },
  terracotta: {
    id: "terracotta",
    label: "Terracotta",
    theme: tiffinKitchenProfile.theme,
  },
  slate: {
    id: "slate",
    label: "Slate",
    theme: localRetailProfile.theme,
  },
  matcha: {
    id: "matcha",
    label: "Matcha",
    theme: {
      cream: "#f5f7f2",
      creamDeep: "#e8ede2",
      paper: "#ffffff",
      paperWarm: "#fafcf8",
      ink: "#1a241b",
      muted: "#516153",
      faint: "#7d8d7e",
      line: "#dfe6d9",
      lineStrong: "#c5d1bc",
      brand: "#365e41",
      brandDark: "#24422d",
      brandSoft: "#e4efe6",
      sage: "#2f6b47",
      sageSoft: "#e2f0e6",
      amber: "#936319",
      amberSoft: "#f6eedc",
      espresso: "#18241a",
      espressoSoft: "#273829",
      gold: "#bf9448",
      browserThemeColor: "#f5f7f2",
    },
  },
  berry: {
    id: "berry",
    label: "Berry",
    theme: {
      cream: "#f9f4f5",
      creamDeep: "#efe5e7",
      paper: "#ffffff",
      paperWarm: "#fdfafb",
      ink: "#26181c",
      muted: "#6d565c",
      faint: "#998288",
      line: "#eadfe2",
      lineStrong: "#d7c4c9",
      brand: "#7d364a",
      brandDark: "#5a2434",
      brandSoft: "#f5e7eb",
      sage: "#3d6a54",
      sageSoft: "#e5efe9",
      amber: "#8f601d",
      amberSoft: "#f6eedf",
      espresso: "#24161a",
      espressoSoft: "#382228",
      gold: "#c79a5b",
      browserThemeColor: "#f9f4f5",
    },
  },
};

export function themeToCssVars(theme: ProfileTheme): CSSProperties {
  return {
    "--color-cream": theme.cream,
    "--color-cream-deep": theme.creamDeep,
    "--color-paper": theme.paper,
    "--color-paper-warm": theme.paperWarm,
    "--color-ink": theme.ink,
    "--color-muted": theme.muted,
    "--color-faint": theme.faint,
    "--color-line": theme.line,
    "--color-line-strong": theme.lineStrong,
    "--color-brand": theme.brand,
    "--color-brand-dark": theme.brandDark,
    "--color-brand-soft": theme.brandSoft,
    "--color-sage": theme.sage,
    "--color-sage-soft": theme.sageSoft,
    "--color-amber": theme.amber,
    "--color-amber-soft": theme.amberSoft,
    "--color-espresso": theme.espresso,
    "--color-espresso-soft": theme.espressoSoft,
    "--color-gold": theme.gold,
  } as CSSProperties;
}

const DEMO_PREVIEWS_KEY = "ping-to-prep:previews:v1";

export function makeSlug(businessName: string) {
  const base = businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${base || "kitchen"}-${rand}`;
}

export function saveDemoSitePreview(preview: SitePreviewData) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(DEMO_PREVIEWS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, SitePreviewData>) : {};
    map[preview.slug] = preview;
    window.localStorage.setItem(DEMO_PREVIEWS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export interface SiteRequestAdminRow extends SitePreviewData {
  whatsapp_phone?: string | null;
  contact_email?: string | null;
  raw_notes?: string | null;
  pr_url?: string | null;
  sample_items_json?: SiteSampleItem[];
}

export function loadDemoSitePreview(slug: string): SitePreviewData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_PREVIEWS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, SitePreviewData>;
    return map[slug.toLowerCase()] ?? null;
  } catch {
    return null;
  }
}

export function listDemoSitePreviews(): SiteRequestAdminRow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DEMO_PREVIEWS_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, SiteRequestAdminRow>;
    return Object.values(map).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  } catch {
    return [];
  }
}

export function updateDemoSitePreviewStatus(slug: string, status: SitePreviewData["status"]) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(DEMO_PREVIEWS_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, SiteRequestAdminRow>;
    const existing = map[slug.toLowerCase()];
    if (!existing) return;
    map[slug.toLowerCase()] = { ...existing, status };
    window.localStorage.setItem(DEMO_PREVIEWS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}
