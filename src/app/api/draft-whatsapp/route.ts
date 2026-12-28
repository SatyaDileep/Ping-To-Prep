import { NextResponse } from "next/server";
import { BUSINESS } from "@/lib/config";

export const maxDuration = 20;

interface DraftRequestBody {
  kind?: string;
  items?: string[];
  deliveryLabel?: string;
  notes?: string;
  tone?: "warm" | "playful" | "short";
  includeReview?: boolean;
}

const TONE_GUIDE: Record<"warm" | "playful" | "short", string> = {
  warm: "Warm, genuine home-baker tone. Add one tiny cozy detail about the kitchen, oven, or packing. Invite any special requests if appropriate.",
  playful: "Light, cheerful, slightly playful tone with one fun line about brownies/cravings. Keep it natural and not cheesy.",
  short: "Crisp and friendly in 1-2 short sentences with just the update and delivery timing.",
};

const KIND_CONTEXT: Record<string, string> = {
  received: "Order request has been received and we'll confirm shortly.",
  approved: "Order is confirmed and locked in for baking.",
  in_progress: "Order is currently in the oven / being baked fresh right now.",
  dispatched: "Order is freshly packed and out for delivery / ready for pickup.",
  completed: "Order has been delivered / picked up. Thank them warmly.",
  reminder: "Friendly reminder about their upcoming order delivery/pickup.",
  custom: "Friendly general update about their order.",
};

export async function POST(request: Request) {
  let body: DraftRequestBody;
  try {
    body = (await request.json()) as DraftRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const model = (process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite").trim();

  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured." },
      { status: 503 },
    );
  }

  const kind = typeof body.kind === "string" && body.kind in KIND_CONTEXT ? body.kind : "custom";
  const tone = body.tone === "playful" || body.tone === "short" ? body.tone : "warm";
  const items = Array.isArray(body.items)
    ? body.items.map((item) => String(item).trim()).filter(Boolean).slice(0, 8)
    : [];
  const deliveryLabel = typeof body.deliveryLabel === "string" ? body.deliveryLabel.trim().slice(0, 120) : "";
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 240) : "";
  const includeReview = Boolean(body.includeReview && BUSINESS.googleReviewUrl);

  // Privacy: never send customer name, phone number, or order cost/price to Gemini.
  const prompt = [
    `You write short WhatsApp status updates for "${BUSINESS.name}", a small-batch home bakery.`,
    `Tone: ${TONE_GUIDE[tone]}`,
    `Stage: ${KIND_CONTEXT[kind]}`,
    items.length > 0 ? `Items: ${items.join(", ")}` : "Items: a fresh homemade bake box",
    deliveryLabel ? `Delivery / pickup timing: ${deliveryLabel}` : "",
    notes ? `Special note from order: ${notes}` : "",
    "Rules:",
    "- Address the customer literally as {{NAME}} (exact placeholder token). Do not invent any name.",
    "- Keep it to 2-3 short lines max (easy to read in a WhatsApp notification).",
    "- Do NOT mention any price, total, ₹, rupees, or phone number.",
    "- Use at most 1-2 simple emojis.",
    "- Return ONLY the message text, no quotes or extra commentary.",
    includeReview
      ? "- End with a brief warm invite to leave a 5-star Google review using the placeholder {{REVIEW_URL}}."
      : "- Do not include any links or review requests.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: tone === "playful" ? 0.9 : 0.7,
          maxOutputTokens: 220,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error("[draft-whatsapp] generation failed:", errorText.slice(0, 300));
      if (response.status === 429) {
        return NextResponse.json({ error: "Gemini API rate limit reached.", rateLimited: true }, { status: 429 });
      }
      return NextResponse.json({ error: "Could not draft message right now." }, { status: 502 });
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";

    if (!rawText) {
      return NextResponse.json({ error: "Empty draft returned." }, { status: 502 });
    }

    const usage = data.usageMetadata
      ? {
          promptTokens: data.usageMetadata.promptTokenCount ?? 0,
          outputTokens: data.usageMetadata.candidatesTokenCount ?? 0,
          totalTokens: data.usageMetadata.totalTokenCount ?? 0,
        }
      : undefined;

    return NextResponse.json({ message: rawText, usage });
  } catch (error) {
    console.error("[draft-whatsapp] error:", error);
    return NextResponse.json({ error: "Could not draft message right now." }, { status: 500 });
  }
}
