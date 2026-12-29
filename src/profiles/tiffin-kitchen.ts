import type { BusinessProfile } from "./types";

export const tiffinKitchenProfile: BusinessProfile = {
  id: "tiffin-kitchen",
  business: {
    name: "Lakshmi's Tiffin Kitchen",
    ownerName: "Lakshmi",
    city: "Bengaluru",
    tagline: "Fresh homestyle dosas, batters, and chutneys made every morning.",
    defaultWhatsapp: "919800000001",
  },
  theme: {
    cream: "#faf7f0",
    creamDeep: "#f1ebdd",
    paper: "#ffffff",
    paperWarm: "#fdfbf6",
    ink: "#211a12",
    muted: "#665c4a",
    faint: "#968a73",
    line: "#e8e0cf",
    lineStrong: "#d6cab1",
    brand: "#a84422",
    brandDark: "#7f3016",
    brandSoft: "#f8eae3",
    sage: "#2f6b47",
    sageSoft: "#e3f0e7",
    amber: "#a06d14",
    amberSoft: "#f7eedb",
    espresso: "#231b13",
    espressoSoft: "#36291d",
    gold: "#d19c2e",
    browserThemeColor: "#faf7f0",
  },
  vocab: {
    catalogLabel: "Menu",
    stockLabel: "Pantry",
    ordersLabel: "Orders",
    itemSingular: "meal",
    notesLabel: "Spice & packing notes",
    inProgressLabel: "Cooking",
    studioLabel: "kitchen",
  },
  statusCopy: {
    pending: {
      label: "Lead",
      description: "New tiffin inquiry or request waiting to confirm.",
    },
    approved: {
      label: "Confirmed",
      description: "Confirmed and queued for morning prep.",
    },
    in_progress: {
      label: "Cooking",
      description: "Freshly preparing in the kitchen.",
    },
    dispatched: {
      label: "Out for delivery",
      description: "Packed hot and on the way.",
    },
    completed: {
      label: "Delivered",
      description: "Delivered and completed.",
    },
    rejected: {
      label: "Declined",
      description: "Slot was full for this batch.",
    },
    cancelled: {
      label: "Cancelled",
      description: "This order was cancelled.",
    },
  },
  sourceCopy: {
    voice: { label: "Voice note", shortLabel: "Voice" },
    whatsapp_ocr: { label: "WhatsApp chat", shortLabel: "WhatsApp" },
    manual: { label: "Quick entry", shortLabel: "Quick entry" },
    web_request: { label: "Website request", shortLabel: "Website" },
  },
  aiContext: {
    businessKind: "a homestyle tiffin, dosa, and chutney kitchen",
    voiceDomainHint: "dosas, idli batter, chutneys, spice preferences, morning/evening slots, and pickup/delivery notes",
  },
};
