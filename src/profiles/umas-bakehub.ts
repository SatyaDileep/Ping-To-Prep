import type { BusinessProfile } from "./types";

export const umasBakehubProfile: BusinessProfile = {
  id: "umas-bakehub",
  business: {
    name: "Uma's Bakehub",
    ownerName: "Uma",
    city: "Hyderabad",
    tagline: "Homemade brownies and blondies, baked fresh to order.",
    defaultWhatsapp: "919032015506",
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
