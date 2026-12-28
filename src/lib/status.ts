import type {
  ExpenseCategory,
  IngredientStatus,
  Order,
  OrderSource,
  OrderStatus,
} from "./types";

export interface StatusMeta {
  label: string;
  className: string;
  dotClassName: string;
  description: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  pending: {
    label: "Lead",
    className: "bg-amber-soft text-amber border-amber/15",
    dotClassName: "bg-amber",
    description: "Probable order or request waiting to confirm.",
  },
  approved: {
    label: "Approved",
    className: "bg-sage-soft text-sage border-sage/15",
    dotClassName: "bg-sage",
    description: "Confirmed and queued for the kitchen.",
  },
  in_progress: {
    label: "In progress",
    className: "bg-brand-soft text-brand-dark border-brand/15",
    dotClassName: "bg-brand",
    description: "Freshly underway in the kitchen.",
  },
  dispatched: {
    label: "Dispatched",
    className: "bg-sky/15 text-[#2e5f88] border-[#2e5f88]/15",
    dotClassName: "bg-[#2e5f88]",
    description: "Out for delivery or ready for pickup.",
  },
  completed: {
    label: "Completed",
    className: "bg-[#ece6dd] text-[#50453b] border-[#50453b]/10",
    dotClassName: "bg-[#50453b]",
    description: "Delivered and wrapped up.",
  },
  rejected: {
    label: "Rejected",
    className: "bg-[#fbe4e1] text-[#a33a2c] border-[#a33a2c]/15",
    dotClassName: "bg-[#a33a2c]",
    description: "The bakery couldn't take this order.",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-[#eeeae5] text-muted border-muted/15",
    dotClassName: "bg-muted",
    description: "This order was cancelled.",
  },
};

export const ORDER_FLOW: OrderStatus[] = [
  "pending",
  "approved",
  "in_progress",
  "dispatched",
  "completed",
];

export const SOURCE_META: Record<OrderSource, { label: string; shortLabel: string }> = {
  voice: { label: "Voice note", shortLabel: "Voice" },
  whatsapp_ocr: { label: "WhatsApp chat", shortLabel: "WhatsApp" },
  manual: { label: "Quick entry", shortLabel: "Quick entry" },
  web_request: { label: "Website request", shortLabel: "Website" },
};

export const INGREDIENT_STATUS_META: Record<
  IngredientStatus,
  { label: string; className: string; dotClassName: string; barClassName: string }
> = {
  in_stock: {
    label: "In stock",
    className: "bg-sage-soft text-sage",
    dotClassName: "bg-sage",
    barClassName: "bg-sage",
  },
  low: {
    label: "Running low",
    className: "bg-amber-soft text-amber",
    dotClassName: "bg-[#d6962f]",
    barClassName: "bg-[#d6962f]",
  },
  out: {
    label: "Out of stock",
    className: "bg-[#fbe4e1] text-[#a33a2c]",
    dotClassName: "bg-[#c44a38]",
    barClassName: "bg-[#c44a38]",
  },
};

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; className: string; dotClassName: string; barClassName: string }
> = {
  ingredients: {
    label: "Ingredients",
    className: "bg-sage-soft text-sage",
    dotClassName: "bg-sage",
    barClassName: "bg-sage",
  },
  packaging: {
    label: "Packaging",
    className: "bg-amber-soft text-amber",
    dotClassName: "bg-[#d6962f]",
    barClassName: "bg-[#d6962f]",
  },
  delivery: {
    label: "Delivery",
    className: "bg-sky/15 text-[#2e5f88]",
    dotClassName: "bg-[#2e5f88]",
    barClassName: "bg-[#2e5f88]",
  },
  other: {
    label: "Other",
    className: "bg-[#f1e9f5] text-[#6f4a82]",
    dotClassName: "bg-[#8a61a0]",
    barClassName: "bg-[#8a61a0]",
  },
};

export const ACTIVE_STATUSES: OrderStatus[] = ["pending", "approved", "in_progress", "dispatched"];
export const QUEUE_STATUSES: OrderStatus[] = ["approved", "in_progress"];
export const REVENUE_STATUSES: OrderStatus[] = ["dispatched", "completed"];

export function isActiveOrder(order: Pick<Order, "status">) {
  return ACTIVE_STATUSES.includes(order.status);
}

export function isRevenueOrder(order: Pick<Order, "status">) {
  return REVENUE_STATUSES.includes(order.status);
}

export function orderEstimatedCost(order: Pick<Order, "estimated_cost" | "extra_cost">) {
  return (Number(order.estimated_cost) || 0) + (Number(order.extra_cost) || 0);
}

export function orderItemSummary(order: Pick<Order, "items_json">, maxLines = 2) {
  const lines = order.items_json ?? [];
  const shown = lines
    .slice(0, maxLines)
    .map((item) => `${item.name} · ${item.variant_label} × ${item.quantity}`);
  if (lines.length > maxLines) shown.push(`+${lines.length - maxLines} more`);
  return shown.join("\n");
}
