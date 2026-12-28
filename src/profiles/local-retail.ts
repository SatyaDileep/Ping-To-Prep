import type { BusinessProfile } from "./types";

export const localRetailProfile: BusinessProfile = {
  id: "local-retail",
  business: {
    name: "VoltEdge Batteries",
    ownerName: "Rajesh",
    city: "Pune",
    tagline: "Inverter, automotive, and solar batteries with doorstep fitment.",
    defaultWhatsapp: "919800000002",
  },
  vocab: {
    catalogLabel: "Catalog",
    stockLabel: "Inventory",
    ordersLabel: "Orders",
    itemSingular: "unit",
    notesLabel: "Fitment & warranty notes",
    inProgressLabel: "Packing",
    studioLabel: "store",
  },
  statusCopy: {
    pending: {
      label: "Inquiry",
      description: "Customer quote or lead waiting to confirm.",
    },
    approved: {
      label: "Confirmed",
      description: "Stock reserved and scheduled for dispatch.",
    },
    in_progress: {
      label: "Packing",
      description: "Being tested, billed, and packed.",
    },
    dispatched: {
      label: "Out for delivery",
      description: "Dispatched for delivery or fitment.",
    },
    completed: {
      label: "Completed",
      description: "Delivered, fitted, and billed.",
    },
    rejected: {
      label: "Declined",
      description: "Unavailable or could not fulfill.",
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
    web_request: { label: "Catalog inquiry", shortLabel: "Catalog" },
  },
  aiContext: {
    businessKind: "a local battery and spare parts retail shop",
    voiceDomainHint: "battery models, Ah ratings, inverter/car/bike variants, exchange/old battery notes, warranty, and fitment timing",
  },
};
