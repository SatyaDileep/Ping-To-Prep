import { localRetailProfile } from "./local-retail";
import { tiffinKitchenProfile } from "./tiffin-kitchen";
import type { BusinessProfile } from "./types";
import { umasBakehubProfile } from "./umas-bakehub";

const PROFILES: Record<string, BusinessProfile> = {
  [umasBakehubProfile.id]: umasBakehubProfile,
  [tiffinKitchenProfile.id]: tiffinKitchenProfile,
  [localRetailProfile.id]: localRetailProfile,
};

const requestedId = (process.env.NEXT_PUBLIC_PROFILE ?? "").trim().toLowerCase();

/**
 * Active business profile for this deployment.
 * Set NEXT_PUBLIC_PROFILE in Vercel / .env.local to switch verticals.
 */
export const ACTIVE_PROFILE: BusinessProfile =
  (requestedId && PROFILES[requestedId]) || umasBakehubProfile;

export type { BusinessProfile } from "./types";
