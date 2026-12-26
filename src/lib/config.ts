function env(value: string | undefined, fallback: string) {
  return value && value.trim().length > 0 ? value.trim() : fallback;
}

export const BUSINESS = {
  name: env(process.env.NEXT_PUBLIC_BUSINESS_NAME, "Maya's Bakehouse"),
  ownerName: env(process.env.NEXT_PUBLIC_OWNER_NAME, "Maya Iyer"),
  ownerFirstName: env(process.env.NEXT_PUBLIC_OWNER_NAME, "Maya Iyer").split(" ")[0],
  city: env(process.env.NEXT_PUBLIC_BUSINESS_CITY, "Bengaluru"),
  whatsapp: (process.env.NEXT_PUBLIC_BUSINESS_WHATSAPP ?? "").replace(/[^\d]/g, ""),
  tagline: "Small-batch bakes, made for your moments.",
} as const;

export const DEMO_USERS = {
  admin: {
    id: "demo-owner",
    name: BUSINESS.ownerName,
    email: "maya@mayasbakehouse.in",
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

export const DEMO_ROLE_KEY = "proof:demo-role";
export const DEMO_DATA_KEY = "proof:demo-data:v1";
export const CART_KEY = "proof:cart:v1";
