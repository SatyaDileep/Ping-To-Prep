import { BUSINESS } from "./config";
import { formatDeliveryLabel, formatINR } from "./format";
import type { Order, OrderStatus } from "./types";

export type WhatsAppMessageKind =
  | "approved"
  | "in_progress"
  | "dispatched"
  | "completed"
  | "reminder"
  | "declined";

export function normalizeWhatsAppPhone(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  else if (digits.length === 11 && digits.startsWith("0")) digits = `91${digits.slice(1)}`;
  else if (digits.length === 12 && digits.startsWith("91")) {
    // already has country code
  } else if (digits.length === 13 && digits.startsWith("091")) digits = digits.slice(1);
  return digits;
}

function itemPhrase(order: Order) {
  const lines = order.items_json ?? [];
  if (lines.length === 0) return "your order";
  const first = lines[0];
  const lead = `${first.name} (${first.variant_label})${first.quantity > 1 ? ` × ${first.quantity}` : ""}`;
  if (lines.length === 1) return lead;
  return `${lead} + ${lines.length - 1} more item${lines.length - 1 > 1 ? "s" : ""}`;
}

export function defaultMessageKind(status: OrderStatus): WhatsAppMessageKind {
  switch (status) {
    case "approved":
      return "approved";
    case "in_progress":
      return "in_progress";
    case "dispatched":
      return "dispatched";
    case "completed":
      return "completed";
    case "rejected":
    case "cancelled":
      return "declined";
    default:
      return "reminder";
  }
}

export function buildWhatsAppMessage(order: Order, kind: WhatsAppMessageKind) {
  const name = order.customer_name.trim().split(/\s+/)[0] || "there";
  const items = itemPhrase(order);
  const when = formatDeliveryLabel(order.delivery_datetime);
  const total = formatINR(order.total_price);
  const signature = `— ${BUSINESS.name}`;

  switch (kind) {
    case "approved":
      return `Hi ${name}! 🎉 Great news — your order for ${items} on ${when} is confirmed! ✨\nTotal: ${total}\nWe can't wait to bake this for you. 💛\n${signature}`;
    case "in_progress":
      return `Hi ${name}! 👩‍🍳 Your order for ${items} is in the kitchen right now — the warm, buttery kind of progress. 🧁✨\nWe'll message you the moment it's ready. 💛\n${signature}`;
    case "dispatched":
      return `Hi ${name}! 🛵✨ Your order for ${items} is on its way today!\nTotal: ${total}\nGet ready for something delicious. 🎂💛\n${signature}`;
    case "completed":
      return `Hi ${name}! 💛 Hope you're enjoying every bite of your ${items} 🎂✨\nThank you for letting ${BUSINESS.name} be part of your moment. We'd love to hear how it was! 🙏\n${signature}`;
    case "reminder":
      return `Hi ${name}! 🌸 Just a friendly reminder about your order for ${items}, planned for ${when}.\nReply here if you'd like to change anything. 💛\n${signature}`;
    case "declined":
      return `Hi ${name}! 💛 Thank you so much for thinking of ${BUSINESS.name}. I'm really sorry — I can't take the order for ${items} on ${when}.\nCould we find another date that works for you? 🙏\n${signature}`;
  }
}

export function buildWhatsAppUrl(order: Order, kind: WhatsAppMessageKind) {
  const phone = normalizeWhatsAppPhone(order.customer_phone);
  const message = buildWhatsAppMessage(order, kind);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function whatsappShareUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export interface CustomerOrderMessageInput {
  customerName: string;
  customerPhone: string;
  deliveryLabel: string;
  notes: string;
  lines: Array<{ name: string; variantLabel: string; quantity: number; unitPrice: number }>;
  subtotal: number;
}

export function buildCustomerOrderMessage(input: CustomerOrderMessageInput) {
  const items = input.lines
    .map(
      (line) =>
        `• ${line.quantity}× ${line.name} (${line.variantLabel}) — ${formatINR(line.unitPrice * line.quantity)}`,
    )
    .join("\n");
  const parts = [
    `Hi ${BUSINESS.ownerFirstName}! 👋 I'd love to place an order. 🎂✨`,
    "",
    items,
    "",
    `Estimated total: ${formatINR(input.subtotal)}`,
    `Preferred time: ${input.deliveryLabel}`,
    `Name: ${input.customerName}`,
    `My WhatsApp: ${input.customerPhone}`,
  ];
  if (input.notes.trim()) parts.push(`Notes: ${input.notes.trim()}`);
  parts.push("", `Sent with love from ${BUSINESS.name} 💛`);
  return parts.join("\n");
}

export function buildCustomerOrderUrl(message: string) {
  const phone = BUSINESS.whatsapp;
  const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}
