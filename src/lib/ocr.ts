import { z } from "zod";
import type { ParsedOrder } from "./types";

/**
 * JSON Schema passed to Gemini via responseJsonSchema. Kept deliberately small
 * and strict so the model cannot return prose or unexpected keys.
 */
export const PARSED_ORDER_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "customer_name",
    "phone",
    "items",
    "delivery_date",
    "delivery_time",
    "custom_notes",
    "quoted_price",
    "confidence",
  ],
  properties: {
    customer_name: {
      type: ["string", "null"],
      description: "Customer or contact name exactly as visible in the chat or header.",
    },
    phone: {
      type: ["string", "null"],
      description: "Phone number visible in the chat, digits only if possible. Null if not visible.",
    },
    items: {
      type: "array",
      maxItems: 10,
      description: "Every baked good or product the customer is ordering or confirming.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["item_name", "quantity_or_weight", "quantity", "notes"],
        properties: {
          item_name: { type: "string", description: "Item name as written in the chat." },
          quantity_or_weight: {
            type: "string",
            description: "Weight or pack size mentioned, e.g. '1 kg', '2 boxes', 'box of 6'.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            description: "Number of units ordered. Weight in kg is not a unit count; 1 kg cake = 1.",
          },
          notes: { type: ["string", "null"], description: "Item-specific customization, if any." },
        },
      },
    },
    delivery_date: {
      type: ["string", "null"],
      description: "Requested delivery or pickup date resolved to YYYY-MM-DD. Null if not stated or unclear.",
    },
    delivery_time: {
      type: ["string", "null"],
      description: "Requested delivery or pickup time in 24-hour HH:mm. Null if not stated.",
    },
    custom_notes: {
      type: ["string", "null"],
      description:
        "All customization, cake message, dietary requests, delivery instructions and other important context, verbatim where possible.",
    },
    quoted_price: {
      type: ["number", "null"],
      description: "Total amount quoted or agreed in INR as a plain number. Null if no total is visible.",
    },
    confidence: {
      type: "string",
      enum: ["high", "medium", "low"],
      description: "How confident you are in the extraction.",
    },
  },
} as const;

export const parsedOrderSchema = z.object({
  customer_name: z.string().trim().min(1).nullable().catch(null),
  phone: z.string().trim().min(1).nullable().catch(null),
  items: z
    .array(
      z.object({
        item_name: z.string().trim().min(1),
        quantity_or_weight: z.string().trim().catch("").default(""),
        quantity: z.coerce.number().int().min(1).max(100).catch(1).default(1),
        notes: z.string().trim().nullable().catch(null).optional(),
      }),
    )
    .max(10)
    .catch([]),
  delivery_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .catch(null),
  delivery_time: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .catch(null),
  custom_notes: z.string().trim().nullable().catch(null),
  quoted_price: z.coerce.number().min(0).max(10_000_000).nullable().catch(null),
  confidence: z.enum(["high", "medium", "low"]).catch("medium"),
});

export function buildOcrPrompt(now = new Date(), timeZone = "Asia/Kolkata") {
  const dateLabel = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const timeLabel = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long" }).format(now);

  return `You extract a structured order from ONE WhatsApp chat screenshot for a small home bakery in India.

Current date and time in ${timeZone}: ${weekday}, ${dateLabel}, ${timeLabel}.

Rules:
1. Read only what is visible in the image. Never invent names, prices, dates or items.
2. Use null for any missing scalar field and [] when no ordered items are visible.
3. customer_name: prefer the contact name in the chat header; otherwise a name clearly mentioned in the conversation. If the header is a phone number only, use the name mentioned in the chat if present.
4. phone: extract a visible phone number as digits (keep leading + if shown). Do not guess digits.
5. items: list every product being ordered or confirmed. Ignore products that are merely being asked about ("do you have...?") unless the customer clearly orders/confirms them. Keep item_name close to the chat wording. quantity_or_weight should copy the weight/size/pack wording (e.g. "1 kg", "box of 6", "2 boxes"). quantity is the number of units: a 1 kg cake is quantity 1; "2 boxes of brownies" is quantity 2.
6. delivery_date: resolve phrases like "tomorrow", "Saturday", "25th", "next Friday" using today's date above. Return YYYY-MM-DD only. If no date is stated or it is ambiguous, return null. Do not default to today.
7. delivery_time: return 24-hour HH:mm only if a time is stated or unambiguous (e.g. "5 pm" -> "17:00", "evening" -> null). Do not guess.
8. quoted_price: the total amount the customer and bakery agreed or that the bakery quoted, in INR as a number without symbols or commas (e.g. "₹1,650" -> 1650). If only a per-item price is visible and no total, return null. If multiple numbers exist, prefer the final agreed total.
9. custom_notes: capture cake message/writing, flavour or dietary requests, theme/colour, delivery instructions and anything the kitchen must know. Preserve the customer's wording. Null if nothing relevant.
10. confidence: high when customer, items, date and price are clear; medium when some fields are missing or require interpretation; low when the image is blurry or the conversation is ambiguous.

Return JSON only, matching the schema.`;
}

export function createDemoParsedOrder(now = new Date()): ParsedOrder {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const date = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(
    tomorrow.getDate(),
  ).padStart(2, "0")}`;
  return {
    customer_name: "Nisha Patel",
    phone: "98450 12345",
    items: [
      { item_name: "Belgian chocolate cake", quantity_or_weight: "1 kg", quantity: 1, notes: null },
      { item_name: "Butter croissants", quantity_or_weight: "box of 8", quantity: 1, notes: null },
    ],
    delivery_date: date,
    delivery_time: "17:00",
    custom_notes:
      "Please write 'Happy Birthday, Aarav' on the cake. Less sugar if possible. Deliver to Indiranagar.",
    quoted_price: 2330,
    confidence: "high",
  };
}
