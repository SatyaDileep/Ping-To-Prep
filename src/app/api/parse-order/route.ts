import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import {
  PARSED_ORDER_JSON_SCHEMA,
  buildOcrPrompt,
  createDemoParsedOrder,
  parsedOrderSchema,
} from "@/lib/ocr";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 45;

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

async function authorizeAdmin() {
  // Local demo mode has no database or real customer data.
  if (!isSupabaseConfigured) return { ok: true as const };

  const supabase = await getSupabaseServerClient();
  if (!supabase) return { ok: false as const, response: NextResponse.json({ error: "Server auth is not configured." }, { status: 503 }) };

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false as const, response: NextResponse.json({ error: "Please sign in as the bakery owner." }, { status: 401 }) };
  }

  const { data: role, error: roleError } = await supabase.rpc("get_my_role");
  if (roleError || role !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Only the bakery owner can import screenshots." }, { status: 403 }),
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
    return NextResponse.json({ error: "Send the screenshot as multipart form data." }, { status: 400 });
  }

  const image = form.get("image");
  const requestedDemo = form.get("demo") === "true";
  const hasImage = image instanceof File && image.size > 0;
  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  const model = (process.env.GEMINI_MODEL ?? "gemini-2.5-flash").trim();

  if (!hasImage) {
    if (!isSupabaseConfigured && requestedDemo) {
      return NextResponse.json({
        data: createDemoParsedOrder(),
        meta: { source: "demo_sample", model: null },
      });
    }
    return NextResponse.json({ error: "Upload a screenshot image to extract an order." }, { status: 400 });
  }

  if (!(image instanceof File)) {
    return NextResponse.json({ error: "The uploaded file could not be read." }, { status: 400 });
  }
  if (image.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "That screenshot is too large. Please use an image under 6 MB." }, { status: 413 });
  }
  const mimeType = image.type.toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
    return NextResponse.json({ error: "Please upload a PNG, JPG, WEBP or HEIC screenshot." }, { status: 415 });
  }

  if (!apiKey) {
    if (!isSupabaseConfigured) {
      return NextResponse.json({
        data: createDemoParsedOrder(),
        meta: { source: "demo_sample", model: null },
      });
    }
    return NextResponse.json(
      { error: "Screenshot parsing is not configured yet. Add GEMINI_API_KEY on the server and try again." },
      { status: 503 },
    );
  }

  try {
    const buffer = Buffer.from(await image.arrayBuffer());
    const data = buffer.toString("base64");
    const ai = new GoogleGenAI({ apiKey });
    const result = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: mimeType === "image/jpg" ? "image/jpeg" : mimeType, data } },
            { text: buildOcrPrompt() },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: PARSED_ORDER_JSON_SCHEMA,
        temperature: 0.1,
        maxOutputTokens: 2048,
      },
    });

    const text = (result.text ?? "").trim();
    if (!text) throw new Error("The vision model returned an empty response.");
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    let raw: unknown;
    try {
      raw = JSON.parse(cleaned);
    } catch {
      throw new Error("The vision model returned invalid JSON.");
    }
    const parsed = parsedOrderSchema.parse(raw);

    return NextResponse.json({
      data: parsed,
      meta: { source: "gemini", model },
    });
  } catch (error) {
    console.error("[parse-order] extraction failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json(
      { error: "We couldn't read that screenshot. Try a clearer image or enter the order manually." },
      { status: 502 },
    );
  }
}
