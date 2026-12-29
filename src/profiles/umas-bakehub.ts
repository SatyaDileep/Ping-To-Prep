import type { BusinessProfile } from "./types";

export const umasBakehubProfile: BusinessProfile = {
  id: "umas-bakehub",
  business: {
    name: "Uma's Bakehub",
    ownerName: "Uma",
    city: "Hyderabad",
    tagline: "Homemade brownies and blondies, baked fresh to order.",
    defaultWhatsapp: "919876543210",
  },
  theme: {
    cream: "#f8f5f1",
    creamDeep: "#efe9e2",
    paper: "#ffffff",
    paperWarm: "#fcfaf7",
    ink: "#221611",
    muted: "#6d5a50",
    faint: "#9a877d",
    line: "#eae2da",
    lineStrong: "#d8cbc0",
    brand: "#5b3322",
    brandDark: "#3f2216",
    brandSoft: "#f2e8e1",
    sage: "#3f6c55",
    sageSoft: "#e6efe9",
    amber: "#8f601d",
    amberSoft: "#f6eedf",
    espresso: "#241610",
    espressoSoft: "#362219",
    gold: "#c99a5b",
    browserThemeColor: "#f8f5f1",
  },
  vocab: {
    catalogLabel: "Menu",
    stockLabel: "Stock",
    ordersLabel: "Orders",
    itemSingular: "bake",
    notesLabel: "Kitchen notes",
    inProgressLabel: "In progress",
    studioLabel: "kitchen",
  },
  statusCopy: {
    pending: {
      label: "Lead",
      description: "Probable order or request waiting to confirm.",
    },
    approved: {
      label: "Approved",
      description: "Confirmed and queued for the kitchen.",
    },
    in_progress: {
      label: "In progress",
      description: "Freshly underway in the kitchen.",
    },
    dispatched: {
      label: "Dispatched",
      description: "Out for delivery or ready for pickup.",
    },
    completed: {
      label: "Completed",
      description: "Delivered and wrapped up.",
    },
    rejected: {
      label: "Rejected",
      description: "The bakery couldn't take this order.",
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
    businessKind: "a small-batch home bakery",
    voiceDomainHint: "homemade brownies, blondies, cakes, egg/eggless variants, boxes, and delivery/pickup instructions",
  },
};
