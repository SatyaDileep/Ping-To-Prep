import { ACTIVE_PROFILE } from "@/profiles";

function env(value: string | undefined, fallback: string) {
  return value && value.trim().length > 0 ? value.trim() : fallback;
}

function parseBool(value: string | undefined, fallback: boolean) {
  if (!value || value.trim().length === 0) return fallback;
  const normalized = value.trim().toLowerCase();
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  return fallback;
}

export const PROFILE = ACTIVE_PROFILE;

export const FEATURES = {
  /** When false, public storefront is a read-only price menu (ops-only mode). */
  storefrontOrdering: parseBool(
    process.env.NEXT_PUBLIC_STOREFRONT_ORDERING,
    ACTIVE_PROFILE.features?.storefrontOrdering ?? true,
  ),
} as const;

export const BUSINESS = {
  name: env(process.env.NEXT_PUBLIC_BUSINESS_NAME, ACTIVE_PROFILE.business.name),
  ownerName: env(process.env.NEXT_PUBLIC_OWNER_NAME, ACTIVE_PROFILE.business.ownerName),
  ownerFirstName: env(process.env.NEXT_PUBLIC_OWNER_NAME, ACTIVE_PROFILE.business.ownerName).split(" ")[0],
  city: env(process.env.NEXT_PUBLIC_BUSINESS_CITY, ACTIVE_PROFILE.business.city),
  // Default WhatsApp order destination. Override with NEXT_PUBLIC_BUSINESS_WHATSAPP if needed.
  whatsapp: (process.env.NEXT_PUBLIC_BUSINESS_WHATSAPP ?? ACTIVE_PROFILE.business.defaultWhatsapp).replace(/[^\d]/g, ""),
  // Optional Google Maps review link appended when set.
  googleReviewUrl: (process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ?? "").trim(),
  tagline: env(process.env.NEXT_PUBLIC_BUSINESS_TAGLINE, ACTIVE_PROFILE.business.tagline),
} as const;

/**
 * Simple owner login for the demo. These defaults work without any backend.
 * Override them with NEXT_PUBLIC_OWNER_EMAIL / NEXT_PUBLIC_OWNER_PASSWORD if needed.
 */
export const OWNER_LOGIN = {
  email: env(process.env.NEXT_PUBLIC_OWNER_EMAIL, "owner@example.com"),
  password: env(process.env.NEXT_PUBLIC_OWNER_PASSWORD, "demo123"),
} as const;

/**
 * Optional separate platform maintainer email allowed to see /admin/requests.
 * Actual read/write enforcement lives in Supabase RLS (public.platform_admins).
 */
export const PLATFORM_ADMIN_EMAIL = (process.env.NEXT_PUBLIC_PLATFORM_ADMIN_EMAIL ?? "").trim().toLowerCase();

export const DEMO_USERS = {
  admin: {
    id: "demo-owner",
    name: BUSINESS.ownerName,
    email: OWNER_LOGIN.email,
    role: "admin",
    avatar_url: null,
  },
  customer: {
    id: "demo-customer",
    name: "Aarav Kapoor",
    email: "aarav.kapoor@example.com",
    role: "customer",
    avatar_url: null,
  },
} as const;

export const DEMO_ROLE_KEY = "bakehub:demo-role:v2";
export const DEMO_DATA_KEY = "bakehub:demo-data:v4";
export const CART_KEY = "bakehub:cart:v1";
