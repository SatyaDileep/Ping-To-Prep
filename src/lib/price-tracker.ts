export type PricePlatformId = "instamart" | "blinkit" | "amazon" | "flipkart";

export interface PricePlatform {
  id: PricePlatformId;
  name: string;
  shortName: string;
  badgeClass: string;
  dotColor: string;
  searchUrl: (query: string) => string;
  kind: "Quick commerce" | "Marketplace";
}

export interface PriceSnapshot {
  id: string;
  query: string;
  platform: PricePlatformId;
  price: number;
  packLabel: string;
  recordedAt: string;
}

export const PRICE_PLATFORMS: PricePlatform[] = [
  {
    id: "instamart",
    name: "Swiggy Instamart",
    shortName: "Instamart",
    badgeClass: "bg-[#fff1e8] text-[#c2410c]",
    dotColor: "#fc8019",
    searchUrl: (query) => `https://www.swiggy.com/instamart/search?custom_back=true&query=${encodeURIComponent(query)}`,
    kind: "Quick commerce",
  },
  {
    id: "blinkit",
    name: "Blinkit",
    shortName: "Blinkit",
    badgeClass: "bg-[#fef9c3] text-[#854d0e]",
    dotColor: "#f8cb46",
    searchUrl: (query) => `https://blinkit.com/s/?q=${encodeURIComponent(query)}`,
    kind: "Quick commerce",
  },
  {
    id: "amazon",
    name: "Amazon Fresh / IN",
    shortName: "Amazon",
    badgeClass: "bg-[#eff6ff] text-[#1d4ed8]",
    dotColor: "#2563eb",
    searchUrl: (query) => `https://www.amazon.in/s?k=${encodeURIComponent(query)}`,
    kind: "Marketplace",
  },
  {
    id: "flipkart",
    name: "Flipkart Grocery",
    shortName: "Flipkart",
    badgeClass: "bg-[#f0f9ff] text-[#0369a1]",
    dotColor: "#0284c7",
    searchUrl: (query) => `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`,
    kind: "Marketplace",
  },
];

export const POPULAR_INGREDIENTS = [
  "Corn flour",
  "Nutella",
  "Almonds",
  "Walnuts",
  "Dark chocolate compound",
  "Unsalted butter",
  "Cocoa powder",
  "Icing sugar",
] as const;

const STORAGE_KEY = "bakehub:price-snapshots:v1";

export function normalizeQueryKey(query: string) {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}

export function loadPriceSnapshots(): PriceSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePriceSnapshots(entries: PriceSnapshot[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 120)));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export function getPlatformMeta(id: PricePlatformId) {
  return PRICE_PLATFORMS.find((entry) => entry.id === id) ?? PRICE_PLATFORMS[0];
}
