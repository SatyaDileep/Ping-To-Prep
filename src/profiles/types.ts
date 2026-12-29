import type { OrderSource, OrderStatus } from "@/lib/types";

export interface ProfileStatusCopy {
  label: string;
  description: string;
}

export interface ProfileSourceCopy {
  label: string;
  shortLabel: string;
}

export interface ProfileTheme {
  cream: string;
  creamDeep: string;
  paper: string;
  paperWarm: string;
  ink: string;
  muted: string;
  faint: string;
  line: string;
  lineStrong: string;
  brand: string;
  brandDark: string;
  brandSoft: string;
  sage: string;
  sageSoft: string;
  amber: string;
  amberSoft: string;
  espresso: string;
  espressoSoft: string;
  gold: string;
  browserThemeColor: string;
}

export interface BusinessProfile {
  /** Unique slug selected via NEXT_PUBLIC_PROFILE */
  id: string;
  /** Default business identity (always overridable via NEXT_PUBLIC_* env vars) */
  business: {
    name: string;
    ownerName: string;
    city: string;
    tagline: string;
    /** Neutral placeholder or fallback WhatsApp digits (override via NEXT_PUBLIC_BUSINESS_WHATSAPP) */
    defaultWhatsapp: string;
  };
  /** Visual palette injected as CSS custom properties in the root layout */
  theme: ProfileTheme;
  /** Domain-specific vocabulary used across storefront, admin, and assistant */
  vocab: {
    catalogLabel: string;
    stockLabel: string;
    ordersLabel: string;
    itemSingular: string;
    notesLabel: string;
    inProgressLabel: string;
    studioLabel: string;
  };
  /** Display copy for the 7 order statuses */
  statusCopy: Record<OrderStatus, ProfileStatusCopy>;
  /** Display copy for order intake sources */
  sourceCopy: Record<OrderSource, ProfileSourceCopy>;
  /** Optional feature toggles (always overridable via NEXT_PUBLIC_* env vars) */
  features?: {
    /** Set false to turn the storefront into a view-only price catalog (ops-only mode) */
    storefrontOrdering?: boolean;
  };
  /** Context strings injected into Gemini API prompts */
  aiContext: {
    businessKind: string;
    voiceDomainHint: string;
  };
}
