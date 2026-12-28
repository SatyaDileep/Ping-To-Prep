import type { OrderSource, OrderStatus } from "@/lib/types";

export interface ProfileStatusCopy {
  label: string;
  description: string;
}

export interface ProfileSourceCopy {
  label: string;
  shortLabel: string;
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
  /** Context strings injected into Gemini API prompts */
  aiContext: {
    businessKind: string;
    voiceDomainHint: string;
  };
}
