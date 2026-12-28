import { NextResponse } from "next/server";
import { BUSINESS, PROFILE } from "@/lib/config";

export const maxDuration = 20;

interface AssistantRequestBody {
  question?: string;
  summary?: {
    todayCount?: number;
    nextDueLabel?: string;
    pendingRequests?: number;
    leadsCount?: number;
    lowStockItems?: string[];
    monthRevenue?: number;
    monthExpenses?: number;
    monthProfit?: number;
  };
}

export async function POST(request: Request) {
  let body: AssistantRequestBody;
  try {
    body = (await request.json()) as AssistantRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim().slice(0, 400) : "";
  if (!question) {
    return NextResponse.json({ error: "Question is required." }, { status: 400 });
  }

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const model = (process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite").trim();
  if (!apiKey) {
    return NextResponse.json({ error: "GEMINI_API_KEY is not configured." }, { status: 503 });
  }

  const s = body.summary ?? {};
  // Privacy: only anonymized operational counts/totals are sent — never phone numbers or full customer names.
  const contextLines = [
    `Orders due today: ${s.todayCount ?? 0}`,
    s.nextDueLabel ? `Next due: ${s.nextDueLabel}` : "",
    `Pending web requests: ${s.pendingRequests ?? 0}`,
    `Probable leads: ${s.leadsCount ?? 0}`,
    Array.isArray(s.lowStockItems) && s.lowStockItems.length > 0
      ? `Low / out of stock ingredients: ${s.lowStockItems.slice(0, 12).join(", ")}`
      : "Low / out of stock ingredients: none",
    typeof s.monthRevenue === "number" ? `This month revenue: ₹${Math.round(s.monthRevenue)}` : "",
    typeof s.monthExpenses === "number" ? `This month expenses: ₹${Math.round(s.monthExpenses)}` : "",
    typeof s.monthProfit === "number" ? `This month net profit: ₹${Math.round(s.monthProfit)}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = [
    `You are the calm, concise daily assistant for "${BUSINESS.name}", ${PROFILE.aiContext.businessKind} run by ${BUSINESS.ownerFirstName}.`,
    "Use ONLY the snapshot below to answer. Keep answers to 2-4 short lines, warm and practical.",
    "Do not invent orders or prices. Do not use markdown tables.",
    "",
    "Current snapshot:",
    contextLines,
    "",
    `Owner's question: ${question}`,
  ].join("\n");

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
          temperature: 0.5,
          maxOutputTokens: 240,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error("[assistant] generation failed:", errorText.slice(0, 300));
      if (response.status === 429) {
        return NextResponse.json({ error: "Gemini API rate limit reached.", rateLimited: true }, { status: 429 });
      }
      return NextResponse.json({ error: "Assistant is temporarily unavailable." }, { status: 502 });
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
    if (!reply) {
      return NextResponse.json({ error: "Empty reply returned." }, { status: 502 });
    }

    const usage = data.usageMetadata
      ? {
          promptTokens: data.usageMetadata.promptTokenCount ?? 0,
          outputTokens: data.usageMetadata.candidatesTokenCount ?? 0,
          totalTokens: data.usageMetadata.totalTokenCount ?? 0,
        }
      : undefined;

    return NextResponse.json({ reply, usage });
  } catch (error) {
    console.error("[assistant] error:", error);
    return NextResponse.json({ error: "Assistant is temporarily unavailable." }, { status: 500 });
  }
}
