import { BUSINESS } from "./config";
import { formatDeliveryLabel, formatINR } from "./format";
import type { Order, OrderStatus } from "./types";

export type WhatsAppMessageKind =
  | "approved"
  | "in_progress"
  | "dispatched"
  | "completed"
  | "reminder"
  | "declined"
  | "address_request"
  | "payment_screenshot";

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

function encodeWhatsAppText(text: string) {
  return encodeURIComponent(text.normalize("NFC"));
}

export function buildWhatsAppMessage(order: Order, kind: WhatsAppMessageKind) {
  const name = order.customer_name.trim().split(/\s+/)[0] || "there";
  const items = itemPhrase(order);
  const when = formatDeliveryLabel(order.delivery_datetime);
  const total = formatINR(order.total_price);
  const signature = `- ${BUSINESS.name}`;

  switch (kind) {
    case "approved":
      return `Hi ${name}! 🎉 Great news - your order for ${items} on ${when} is confirmed! ✨\nTotal: ${total}\nWe can't wait to bake this for you. 💛\n${signature}`;
    case "in_progress":
      return `Hi ${name}! 🧁 Your order for ${items} is baking right now - warm, buttery progress in the kitchen! ✨\nWe'll message you the moment it's ready. 💛\n${signature}`;
    case "dispatched":
      return `Hi ${name}! 🛵✨ Your order for ${items} is on its way today!\nTotal: ${total}\nGet ready for something delicious. 🎂💛\n${signature}`;
    case "completed":
      return `Hi ${name}! 💛 Hope you're enjoying every bite of your ${items}! 🎂✨\nThank you for letting ${BUSINESS.name} be part of your moment. We'd love to hear how it was! 🙏\n${signature}`;
    case "reminder":
      return `Hi ${name}! 🌸 Just a friendly reminder about your order for ${items}, planned for ${when}.\nReply here if you'd like to change anything. 💛\n${signature}`;
    case "declined":
      return `Hi ${name}! 💛 Thank you so much for thinking of ${BUSINESS.name}. I'm really sorry - I can't take the order for ${items} on ${when}.\nCould we find another date that works for you? 🙏\n${signature}`;
    case "address_request":
      return `Hi ${name}! 📍 Could you please share your delivery address or live location on WhatsApp for your order (${items}, ${when})?\nThank you! 💛\n${signature}`;
    case "payment_screenshot":
      return `Hi ${name}! 🧾 Could you please share the payment screenshot of ${total} for your order (${items})?\nOnce confirmed, we'll get everything ready for ${when}! ✨\n${signature}`;
  }
}

export function buildWhatsAppUrl(order: Order, kind: WhatsAppMessageKind) {
  const phone = normalizeWhatsAppPhone(order.customer_phone);
  const message = buildWhatsAppMessage(order, kind);
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeWhatsAppText(message)}`;
}

export function whatsappShareUrl(text: string) {
  return `https://api.whatsapp.com/send?text=${encodeWhatsAppText(text)}`;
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
        `• ${line.quantity}x ${line.name} (${line.variantLabel}) - ${formatINR(line.unitPrice * line.quantity)}`,
    )
    .join("\n");
  const parts = [
    `Hi ${BUSINESS.ownerFirstName}! I'd like to place an order from *${BUSINESS.name}* 🧁:`,
    "",
    items,
    "",
    `*Total:* ${formatINR(input.subtotal)}`,
    `*By when:* ${input.deliveryLabel}`,
    `*Name:* ${input.customerName}`,
    `*Phone:* ${input.customerPhone}`,
  ];
  if (input.notes.trim()) parts.push(`*Notes:* ${input.notes.trim()}`);
  parts.push("", "Please confirm if this works. Thanks! 🙏");
  return parts.join("\n");
}

export function buildCustomerOrderUrl(message: string) {
  const phone = normalizeWhatsAppPhone(BUSINESS.whatsapp || "919032015506");
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeWhatsAppText(message)}`;
}
