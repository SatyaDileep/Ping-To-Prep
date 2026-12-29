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
    "is_lead",
    "transcript",
  ],
  properties: {
    customer_name: {
      type: ["string", "null"],
      description: "Customer or contact name mentioned. Null if not stated.",
    },
    phone: {
      type: ["string", "null"],
      description: "Phone number mentioned, digits only if possible. Null if not stated.",
    },
    items: {
      type: "array",
      maxItems: 10,
      description: "Every baked good or product being ordered, requested, or tentatively enquired about.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["item_name", "quantity_or_weight", "quantity", "notes"],
        properties: {
          item_name: { type: "string", description: "Item name translated to English, close to bakery menu wording." },
          quantity_or_weight: {
            type: "string",
            description: "Weight or pack size mentioned, e.g. '500 g', '1 kg', 'box of 6'.",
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
        "All customization, cake message, dietary requests, delivery instructions and word-of-mouth context in English.",
    },
    quoted_price: {
      type: ["number", "null"],
      description: "Total amount quoted or agreed in INR as a plain number. Null if no total is mentioned.",
    },
    confidence: {
      type: "string",
      enum: ["high", "medium", "low"],
      description: "How confident you are in the extraction.",
    },
    is_lead: {
      type: "boolean",
      description:
        "True if this is a probable order, word-of-mouth lead, enquiry, 'maybe', 'might want', or unconfirmed request. False if clearly a confirmed order.",
    },
    transcript: {
      type: ["string", "null"],
      description: "Clean English transcript (translated if spoken in Telugu, Hindi, Tamil, or Hinglish).",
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
  is_lead: z.boolean().catch(false).optional(),
  transcript: z.string().trim().nullable().catch(null).optional(),
});

function dateContext(now: Date, timeZone: string) {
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
  return { dateLabel, timeLabel, weekday };
}

export function buildVoicePrompt(
  menuNames: string[] = [],
  transcriptHint = "",
  now = new Date(),
  timeZone = "Asia/Kolkata",
) {
  const { dateLabel, timeLabel, weekday } = dateContext(now, timeZone);
  const menuBlock =
    menuNames.length > 0 ? `\nCurrent bakery menu items:\n${menuNames.map((name) => `- ${name}`).join("\n")}\n` : "";
  const hintBlock = transcriptHint.trim() ? `\nSpoken text / note:\n"""${transcriptHint.trim()}"""\n` : "";

  return `You transcribe, translate (to English if spoken in Telugu, Hindi, Hinglish, Tamil, or any other Indian language), and extract a structured bakery order OR probable word-of-mouth lead for a small home bakery in Hyderabad, India.

Current date and time in ${timeZone}: ${weekday}, ${dateLabel}, ${timeLabel}.
${menuBlock}${hintBlock}
Rules:
1. Extract only what was spoken or written. Never invent phone numbers, prices, or names.
2. transcript: return a clean, concise English version of what the baker said.
3. is_lead: set true if the baker mentions a lead, probable order, word of mouth, enquiry, "maybe", "might want", "asking", "will confirm", or unconfirmed interest. Set false when it sounds like a firm order.
4. items: list every baked good mentioned (even tentative items for a lead). Match item_name closely to the menu list above when possible (pay special attention to egg vs eggless, fudgy vs cakey, brownie vs blondie). Default quantity to 1 when unstated.
5. delivery_date: resolve phrases like "today", "tomorrow", "day after tomorrow", "Friday", "this weekend" using today's date above. Return YYYY-MM-DD only or null if not stated.
6. delivery_time: return 24-hour HH:mm if stated ("5 pm" -> "17:00", "morning" -> "10:00", "afternoon" -> "14:00", "evening" -> "17:00", "night" -> "19:00"). Null if not stated.
7. quoted_price: total INR amount mentioned as a plain number, or null if not stated.
8. custom_notes: keep dietary requests, flavours, gift/packaging requests, delivery area, cake writing, or lead follow-up context in English.
9. confidence: high when key details are clear; medium if some fields are missing; low if unclear or very brief.

Return JSON only, matching the schema.`;
}

export function buildOcrPrompt(
  menuNames: string[] = [],
  chatHint = "",
  now = new Date(),
  timeZone = "Asia/Kolkata",
  businessKind = "a small made-to-order business",
) {
  const { dateLabel, timeLabel, weekday } = dateContext(now, timeZone);
  const menuBlock =
    menuNames.length > 0 ? `\nCurrent catalog items:\n${menuNames.map((name) => `- ${name}`).join("\n")}\n` : "";
  const hintBlock = chatHint.trim() ? `\nExtra pasted chat text:\n"""${chatHint.trim()}"""\n` : "";

  return `You extract a structured order OR probable lead from ONE WhatsApp chat screenshot (and optional pasted text) for ${businessKind} in India.

Current date and time in ${timeZone}: ${weekday}, ${dateLabel}, ${timeLabel}.
${menuBlock}${hintBlock}
Rules:
1. Read only what is visible in the image or pasted text. Never invent names, prices, dates or items.
2. Use null for any missing scalar field and [] when no ordered items are visible.
3. is_lead: true if the chat is an enquiry/unconfirmed request; false if confirmed.
4. transcript: brief English summary of the order request (translated if in Telugu, Hindi, or Hinglish), or null.
5. customer_name: prefer the contact name in the chat header; otherwise a name clearly mentioned.
6. phone: extract a visible phone number as digits. Do not guess digits.
7. items: list every product being ordered or confirmed. Match item_name closely to the catalog list above when possible.
8. delivery_date: resolve relative dates using today's date above (YYYY-MM-DD).
9. delivery_time: 24-hour HH:mm if unambiguous, else null.
10. quoted_price: total INR as a plain number, or null.
11. custom_notes: preserve custom message, dietary requests, reference details, and delivery instructions.
12. confidence: high/medium/low.

Return JSON only, matching the schema.`;
}

export function createDemoParsedOrder(now = new Date()): ParsedOrder {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const date = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(
    tomorrow.getDate(),
  ).padStart(2, "0")}`;
  return {
    customer_name: "Meera Nair",
    phone: "98860 44521",
    items: [
      { item_name: "Eggless Fudgy Brownie", quantity_or_weight: "500 g", quantity: 2, notes: null },
    ],
    delivery_date: date,
    delivery_time: "17:00",
    custom_notes: "Less sugar.",
    quoted_price: null,
    confidence: "high",
    is_lead: false,
    transcript: "Order for Meera Nair, 2 eggless fudgy brownies tomorrow at 5 pm, phone 98860 44521, less sugar",
  };
}
