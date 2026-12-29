import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import {
  PARSED_ORDER_JSON_SCHEMA,
  buildOcrPrompt,
  buildVoicePrompt,
  createDemoParsedOrder,
  parsedOrderSchema,
} from "@/lib/ocr";
import { PROFILE } from "@/lib/config";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 45;

export async function GET() {
  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  return NextResponse.json(
    { ai: Boolean(apiKey) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

const ALLOWED_AUDIO_BASE_TYPES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/aac",
]);

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

function normalizeMime(raw: string) {
  return raw.split(";")[0]?.trim().toLowerCase() ?? "";
}

async function authorizeAdmin() {
  if (!isSupabaseConfigured) return { ok: true as const };

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Server auth is not configured." }, { status: 503 }),
    };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Please sign in as the bakery owner." }, { status: 401 }),
    };
  }

  const { data: role, error: roleError } = await supabase.rpc("get_my_role");
  if (roleError || role !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Only the bakery owner can parse orders." }, { status: 403 }),
    };
  }
  return { ok: true as const, user };
}

export async function POST(request: Request) {
  const auth = await authorizeAdmin();
  if (!auth.ok) return auth.response;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Send audio or transcript as multipart form data." }, { status: 400 });
  }

  const audio = form.get("audio");
  const image = form.get("image");
  const transcriptRaw = form.get("transcript");
  const menuRaw = form.get("menu");
  const requestedDemo = form.get("demo") === "true";

  const hasAudio = audio instanceof File && audio.size > 0;
  const hasImage = image instanceof File && image.size > 0;
  const transcript = typeof transcriptRaw === "string" ? transcriptRaw.trim() : "";
  const menuNames =
    typeof menuRaw === "string"
      ? menuRaw
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, 40)
      : [];

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const model = (process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite").trim();

  if (!hasAudio && !hasImage && !transcript) {
    if (!isSupabaseConfigured && requestedDemo) {
      return NextResponse.json({
        data: createDemoParsedOrder(),
        meta: { source: "demo_sample", model: null },
      });
    }
    return NextResponse.json({ error: "Record a voice note or enter a note to parse." }, { status: 400 });
  }

  if (hasAudio && audio instanceof File) {
    if (audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json({ error: "That voice note is too long. Keep it under 10 MB." }, { status: 413 });
    }
    const baseMime = normalizeMime(audio.type);
    if (!ALLOWED_AUDIO_BASE_TYPES.has(baseMime)) {
      return NextResponse.json({ error: "Unsupported audio format." }, { status: 415 });
    }
  }

  if (hasImage && image instanceof File) {
    if (image.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "That image is too large. Please use an image under 6 MB." }, { status: 413 });
    }
    const baseMime = normalizeMime(image.type);
    if (!ALLOWED_IMAGE_TYPES.has(baseMime)) {
      return NextResponse.json({ error: "Unsupported image format." }, { status: 415 });
    }
  }

  if (!apiKey) {
    // Signal the client to use its built-in live transcript parser cleanly.
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured; use local transcript parsing." },
      { status: 503 },
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

    if (hasAudio && audio instanceof File) {
      const buffer = Buffer.from(await audio.arrayBuffer());
      const baseMime = normalizeMime(audio.type);
      const mimeType = baseMime === "audio/mp3" ? "audio/mpeg" : baseMime === "audio/x-m4a" ? "audio/mp4" : baseMime;
      parts.push({ inlineData: { mimeType, data: buffer.toString("base64") } });
      parts.push({ text: buildVoicePrompt(menuNames, transcript) });
    } else if (hasImage && image instanceof File) {
      const buffer = Buffer.from(await image.arrayBuffer());
      const baseMime = normalizeMime(image.type);
      parts.push({
        inlineData: { mimeType: baseMime === "image/jpg" ? "image/jpeg" : baseMime, data: buffer.toString("base64") },
      });
      parts.push({ text: buildOcrPrompt(menuNames, transcript, new Date(), "Asia/Kolkata", PROFILE.aiContext.businessKind) });
    } else {
      parts.push({ text: buildVoicePrompt(menuNames, transcript) });
    }

    const result = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: PARSED_ORDER_JSON_SCHEMA,
        temperature: 0.1,
        maxOutputTokens: 2048,
      },
    });

    const text = (result.text ?? "").trim();
    if (!text) throw new Error("The model returned an empty response.");
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    const raw = JSON.parse(cleaned) as unknown;
    const parsed = parsedOrderSchema.parse(raw);

    const metaUsage = result.usageMetadata;
    const usage = metaUsage
      ? {
          promptTokens: metaUsage.promptTokenCount ?? 0,
          outputTokens: metaUsage.candidatesTokenCount ?? 0,
          totalTokens: metaUsage.totalTokenCount ?? 0,
        }
      : undefined;

    return NextResponse.json({
      data: parsed,
      meta: { source: "gemini", model, usage },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    const isRateLimited = /\b429\b|RESOURCE_EXHAUSTED|quota/i.test(message);
    console.error("[parse-order] extraction failed:", message);
    return NextResponse.json(
      {
        error: isRateLimited
          ? "Gemini API rate limit reached. Try again shortly."
          : "Couldn't process that voice note right now. Review or edit the text below and try again.",
        rateLimited: isRateLimited,
      },
      { status: isRateLimited ? 429 : 502 },
    );
  }
}
