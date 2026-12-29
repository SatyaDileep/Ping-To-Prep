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
  theme: {
    cream: "#f4f6f9",
    creamDeep: "#e6ebf1",
    paper: "#ffffff",
    paperWarm: "#f9fafc",
    ink: "#141d29",
    muted: "#505d6e",
    faint: "#808c9c",
    line: "#dfe5ec",
    lineStrong: "#c7d1dd",
    brand: "#1e4b6e",
    brandDark: "#14344d",
    brandSoft: "#e5eef5",
    sage: "#246b57",
    sageSoft: "#e1f0ec",
    amber: "#a36312",
    amberSoft: "#f7eedf",
    espresso: "#121b26",
    espressoSoft: "#223042",
    gold: "#d49b35",
    browserThemeColor: "#f4f6f9",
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
