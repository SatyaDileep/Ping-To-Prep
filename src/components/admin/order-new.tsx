"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CircleAlert,
  Clock,
  ImagePlus,
  Keyboard,
  LoaderCircle,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/shell";
import { OrderForm, type FormLine, type OrderFormInitial } from "@/components/admin/order-form";
import { Button, buttonStyles } from "@/components/ui";
import { cn, formatINR, toDateInput } from "@/lib/format";
import { matchParsedItemToMenu } from "@/lib/ocr-match";
import { useStore } from "@/lib/store";
import type { MenuItem, ParsedOrder } from "@/lib/types";

type EntryMode = "manual" | "ocr";
type OcrPhase = "idle" | "scanning" | "done" | "error";

const SCAN_STEPS = [
  "Reading the chat…",
  "Finding the bakes…",
  "Matching sizes & dates…",
  "Checking the quoted total…",
];

const OCR_ACCEPT = "image/png,image/jpeg,image/webp,image/heic,image/heif";

function dateAfter(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInput(date);
}

function buildInitialFromParsed(parsed: ParsedOrder, menu: MenuItem[]): OrderFormInitial {
  const lines: FormLine[] = parsed.items.map((item, index) => {
    const match = matchParsedItemToMenu(item, menu);
    const quantity = Math.max(1, Math.min(100, Math.round(item.quantity || 1)));
    if (match.menuItem && match.variant) {
      return {
        key: `ocr-${index}`,
        menu_item_id: match.menuItem.id,
        name: match.menuItem.name,
        variant_label: match.variant.label,
        quantity,
        unit_price: match.variant.selling_price,
        unit_cost: match.variant.base_estimated_cost ?? 0,
      };
    }
    return {
      key: `ocr-${index}`,
      menu_item_id: null,
      name: item.item_name,
      variant_label: item.quantity_or_weight || "Custom",
      quantity,
      unit_price: 0,
      unit_cost: 0,
    };
  });

  const noteParts: string[] = [];
  if (parsed.custom_notes?.trim()) noteParts.push(parsed.custom_notes.trim());
  parsed.items.forEach((item) => {
    if (item.notes?.trim()) noteParts.push(`${item.item_name}: ${item.notes.trim()}`);
  });

  const date =
    parsed.delivery_date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.delivery_date)
      ? parsed.delivery_date
      : dateAfter(1);
  const time =
    parsed.delivery_time && /^\d{2}:\d{2}$/.test(parsed.delivery_time) ? parsed.delivery_time : "17:00";

  return {
    customer_name: parsed.customer_name ?? "",
    customer_phone: parsed.phone ?? "",
    date,
    time,
    notes: noteParts.join("\n").slice(0, 800),
    lines,
    totalOverride: parsed.quoted_price !== null ? parsed.quoted_price : null,
    extraCost: 0,
    status: "pending",
  };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("decode_failed"));
    image.src = src;
  });
}

async function prepareScreenshot(file: File): Promise<{ file: File; previewUrl: string }> {
  const originalUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(originalUrl);
    const longest = Math.max(image.naturalWidth, image.naturalHeight);
    const needsResize = longest > 1400;
    const needsReencode =
      file.size > 2.2 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type);
    if (!needsResize && !needsReencode && file.size <= 6 * 1024 * 1024) {
      return { file, previewUrl: originalUrl };
    }

    const scale = Math.min(1, 1400 / Math.max(1, longest));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return { file, previewUrl: originalUrl };
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) return { file, previewUrl: originalUrl };
    URL.revokeObjectURL(originalUrl);
    return {
      file: new File([blob], "screenshot.jpg", { type: "image/jpeg" }),
      previewUrl: URL.createObjectURL(blob),
    };
  } catch {
    if (file.size > 6 * 1024 * 1024) {
      URL.revokeObjectURL(originalUrl);
      throw new Error("That screenshot is too large to read. Please use an image under 6 MB (PNG or JPG works best).");
    }
    return { file, previewUrl: originalUrl };
  }
}

function SampleChatMock({ dimmed = false }: { dimmed?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-[1.8rem] bg-[#0b141a] p-3 shadow-card">
      <div className="rounded-[1.3rem] bg-[#111b21]">
        <div className="flex items-center gap-2.5 border-b border-white/[0.06] px-3 py-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#c84b2c] text-xs font-bold text-white">
            NP
          </span>
          <div className="leading-tight">
            <p className="text-[13px] font-semibold text-[#e9edef]">Nisha Patel</p>
            <p className="text-[10px] text-[#8696a0]">online</p>
          </div>
          <span className="ml-auto text-[10px] font-medium text-[#8696a0]">WhatsApp</span>
        </div>

        <div className="space-y-2 px-3 py-3.5 text-[12.5px] leading-relaxed">
          <div className="max-w-[88%] rounded-2xl rounded-tl-md bg-[#202c33] px-3 py-2 text-[#e9edef]">
            Hi Maya! Can I order a Belgian chocolate cake (1 kg) for tomorrow at 5 pm? 🎂
            <span className="ml-1.5 text-[9px] text-[#8696a0]">10:41 AM</span>
          </div>
          <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-md bg-[#005c4b] px-3 py-2 text-[#e9edef]">
            Of course! That&apos;s ₹1,650. Anything else?
            <span className="ml-1.5 text-[9px] text-[#c7d6d2]/70">10:42 AM</span>
          </div>
          <div className="max-w-[88%] rounded-2xl rounded-tl-md bg-[#202c33] px-3 py-2 text-[#e9edef]">
            Yes — a box of 8 butter croissants too, please. Write &ldquo;Happy Birthday, Aarav&rdquo; on the cake. Less sugar
            if possible, deliver to Indiranagar 😊
            <span className="ml-1.5 text-[9px] text-[#8696a0]">10:43 AM</span>
          </div>
          <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-md bg-[#005c4b] px-3 py-2 text-[#e9edef]">
            Done — ₹2,330 total. See you tomorrow at 5!
            <span className="ml-1.5 text-[9px] text-[#c7d6d2]/70">10:44 AM</span>
          </div>
        </div>
      </div>
      {dimmed ? (
        <div className="absolute inset-0 bg-[#0b141a]/55 backdrop-blur-[1px]" aria-hidden>
          <span className="animate-scan absolute inset-x-5 h-[2px] rounded-full bg-[#53bdeb] shadow-[0_0_18px_4px_rgba(83,189,235,0.65)]" />
        </div>
      ) : null}
    </div>
  );
}

function ScanningPanel({
  previewUrl,
  sample,
  stepIndex,
}: {
  previewUrl: string | null;
  sample: boolean;
  stepIndex: number;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center">
      <div className="relative mx-auto w-full max-w-[340px]">
        {sample ? (
          <SampleChatMock dimmed />
        ) : (
          <div className="relative overflow-hidden rounded-[1.8rem] border border-line bg-espresso p-2 shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl ?? undefined} alt="Uploaded chat screenshot" className="max-h-[440px] w-full rounded-[1.3rem] object-contain" />
            <div className="absolute inset-2 overflow-hidden rounded-[1.3rem]" aria-hidden>
              <div className="absolute inset-0 bg-espresso/40" />
              <span className="animate-scan absolute inset-x-4 h-[2px] rounded-full bg-[#53bdeb] shadow-[0_0_18px_4px_rgba(83,189,235,0.65)]" />
            </div>
          </div>
        )}
      </div>

      <div>
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
        </span>
        <h2 className="mt-4 font-display text-[1.9rem] font-semibold leading-tight text-ink sm:text-[2.2rem]">
          Reading your screenshot…
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          Proof is pulling out the customer, bakes, date and agreed total. You&apos;ll get an editable form — never an
          auto-saved order.
        </p>
        <ul className="mt-6 space-y-2.5" aria-live="polite">
          {SCAN_STEPS.map((step, index) => {
            const state = index < stepIndex ? "done" : index === stepIndex ? "active" : "upcoming";
            return (
              <li
                key={step}
                className={cn(
                  "flex items-center gap-3 text-sm transition-all duration-300",
                  state === "active" ? "font-semibold text-ink" : state === "done" ? "text-sage" : "text-faint",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px]",
                    state === "done"
                      ? "bg-sage text-white"
                      : state === "active"
                        ? "bg-brand text-white"
                        : "bg-cream-deep text-faint",
                  )}
                >
                  {state === "done" ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> : index + 1}
                </span>
                {step}
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-xs text-faint">This usually takes 5–10 seconds.</p>
      </div>
    </div>
  );
}

function confidenceMeta(confidence: ParsedOrder["confidence"]) {
  if (confidence === "high") return { label: "High confidence", className: "bg-sage-soft text-sage" };
  if (confidence === "medium") return { label: "Medium confidence", className: "bg-amber-soft text-amber" };
  return { label: "Low confidence — check closely", className: "bg-[#fbe4e1] text-[#a33a2c]" };
}

export function OrderNew() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mode, menu } = useStore();

  const [entryMode, setEntryMode] = useState<EntryMode>(() =>
    searchParams.get("mode") === "ocr" ? "ocr" : "manual",
  );
  const [phase, setPhase] = useState<OcrPhase>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [samplePreview, setSamplePreview] = useState(false);
  const [parsed, setParsed] = useState<ParsedOrder | null>(null);
  const [meta, setMeta] = useState<{ source: string; model: string | null } | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [scanStep, setScanStep] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const lastFileRef = useRef<File | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase !== "scanning") return;
    setScanStep(0);
    const timer = window.setInterval(() => {
      setScanStep((step) => Math.min(step + 1, SCAN_STEPS.length - 1));
    }, 1100);
    return () => window.clearInterval(timer);
  }, [phase]);

  const initial = useMemo<OrderFormInitial | undefined>(
    () => (parsed ? buildInitialFromParsed(parsed, menu) : undefined),
    [parsed, menu],
  );

  function setPreview(nextUrl: string | null) {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  }

  async function runOcr(file: File | null, options: { sample?: boolean } = {}) {
    setPhase("scanning");
    setOcrError(null);
    setParsed(null);
    setMeta(null);
    const body = new FormData();
    if (file) body.append("image", file);
    if (options.sample) body.append("demo", "true");

    try {
      const [response] = await Promise.all([
        fetch("/api/parse-order", { method: "POST", body }),
        new Promise((resolve) => window.setTimeout(resolve, options.sample ? 1650 : 1100)),
      ]);
      const payload = (await response.json().catch(() => ({}))) as {
        data?: ParsedOrder;
        meta?: { source: string; model: string | null };
        error?: string;
      };
      if (!response.ok || !payload.data) {
        throw new Error(payload.error || "We couldn't read that screenshot. Try a clearer image or enter the order manually.");
      }
      setParsed(payload.data);
      setMeta(payload.meta ?? null);
      setPhase("done");
      setFormKey((key) => key + 1);
      toast.success("Screenshot read — review the pre-filled order.", {
        description: "Nothing is saved until you press Save order.",
      });
    } catch (error) {
      setOcrError(
        error instanceof Error
          ? error.message
          : "We couldn't read that screenshot. Try a clearer image or enter the order manually.",
      );
      setPhase("error");
    }
  }

  async function handleFile(file: File | undefined | null) {
    if (!file) return;
    const looksLikeImage =
      file.type.startsWith("image/") || /\.(png|jpe?g|webp|heic|heif)$/i.test(file.name);
    if (!looksLikeImage) {
      toast.error("That doesn't look like an image.", {
        description: "Upload a screenshot as PNG, JPG or WEBP.",
      });
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("That file is over 25 MB.", {
        description: "Please crop the screenshot to the chat and try again.",
      });
      return;
    }

    setEntryMode("ocr");
    setSamplePreview(false);
    try {
      const prepared = await prepareScreenshot(file);
      lastFileRef.current = prepared.file;
      setPreview(prepared.previewUrl);
      await runOcr(prepared.file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That screenshot couldn't be read.");
    }
  }

  function handleSample() {
    setEntryMode("ocr");
    lastFileRef.current = null;
    setPreview(null);
    setSamplePreview(true);
    void runOcr(null, { sample: true });
  }

  function resetOcr() {
    if (phase === "scanning") return;
    setPreview(null);
    setSamplePreview(false);
    setParsed(null);
    setMeta(null);
    setOcrError(null);
    lastFileRef.current = null;
    setPhase("idle");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function retryOcr() {
    if (samplePreview) {
      void runOcr(null, { sample: true });
      return;
    }
    if (lastFileRef.current) {
      void runOcr(lastFileRef.current);
      return;
    }
    resetOcr();
  }

  function openManual() {
    resetOcr();
    setEntryMode("manual");
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    if (phase === "scanning") return;
    const file = event.dataTransfer.files?.[0];
    void handleFile(file);
  }

  const sourceLabel =
    meta?.source === "gemini"
      ? `Gemini${meta.model ? ` · ${meta.model}` : ""}`
      : meta?.source === "demo_sample"
        ? "Demo sample chat"
        : "AI extraction";

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        eyebrow="New order"
        title="Capture an order while the chat is fresh."
        subtitle="Type it in yourself, or drop in a WhatsApp screenshot and let Proof pre-fill the form. Nothing is saved until you confirm."
        actions={
          <Link
            href="/admin/orders"
            className={buttonStyles({ variant: "secondary", size: "md", className: "rounded-full" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            All orders
          </Link>
        }
      />

      {/* Entry mode selector */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2" role="tablist" aria-label="How do you want to add the order?">
        <button
          type="button"
          role="tab"
          aria-selected={entryMode === "manual"}
          disabled={phase === "scanning"}
          onClick={() => setEntryMode("manual")}
          className={cn(
            "flex items-start gap-3.5 rounded-[1.5rem] border p-4 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60",
            entryMode === "manual"
              ? "border-espresso bg-paper shadow-card ring-1 ring-espresso"
              : "border-line/80 bg-paper/60 hover:border-line-strong hover:bg-paper",
          )}
        >
          <span
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition",
              entryMode === "manual" ? "bg-espresso text-gold" : "bg-cream text-muted",
            )}
          >
            <Keyboard className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 font-display text-[1.2rem] font-semibold leading-tight text-ink">
              Quick entry
              <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-sage">
                Fastest
              </span>
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-muted">
              Type an order from a call or chat. Saves straight to your board.
            </span>
          </span>
          <span
            className={cn(
              "mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition",
              entryMode === "manual" ? "border-espresso bg-espresso text-paper" : "border-line-strong text-transparent",
            )}
            aria-hidden
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={entryMode === "ocr"}
          disabled={phase === "scanning"}
          onClick={() => setEntryMode("ocr")}
          className={cn(
            "flex items-start gap-3.5 rounded-[1.5rem] border p-4 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60",
            entryMode === "ocr"
              ? "border-espresso bg-paper shadow-card ring-1 ring-espresso"
              : "border-line/80 bg-paper/60 hover:border-line-strong hover:bg-paper",
          )}
        >
          <span
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition",
              entryMode === "ocr" ? "bg-brand text-white" : "bg-cream text-muted",
            )}
          >
            <MessageCircle className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 font-display text-[1.2rem] font-semibold leading-tight text-ink">
              WhatsApp screenshot
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-brand-dark">
                AI pre-fill
              </span>
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-muted">
              Drop a chat screenshot. Proof fills the form for you to check &amp; confirm.
            </span>
          </span>
          <span
            className={cn(
              "mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition",
              entryMode === "ocr" ? "border-espresso bg-espresso text-paper" : "border-line-strong text-transparent",
            )}
            aria-hidden
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        </button>
      </div>

      {entryMode === "manual" ? (
        <div className="mt-6">
          <OrderForm
            key="manual"
            source="manual"
            defaultStatus="approved"
            onSaved={(order) => router.push(`/admin/orders/${order.id}`)}
            onCancel={() => router.push("/admin/orders")}
            cancelLabel="Back to orders"
            saveLabel="Save order"
          />
        </div>
      ) : (
        <div className="mt-6">
          <input
            ref={fileInputRef}
            type="file"
            accept={OCR_ACCEPT}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              void handleFile(file);
              event.target.value = "";
            }}
          />

          {phase === "idle" ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <div
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={(event) => {
                  if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                  setDragActive(false);
                }}
                onDrop={onDrop}
                className={cn(
                  "flex flex-col items-center justify-center rounded-[1.8rem] border-2 border-dashed px-5 py-10 text-center transition-all duration-200 sm:px-8 sm:py-12",
                  dragActive
                    ? "border-brand bg-brand-soft/50 shadow-card"
                    : "border-line-strong bg-paper/70 hover:border-brand/45 hover:bg-paper",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-16 w-16 items-center justify-center rounded-[1.3rem] transition-transform duration-200",
                    dragActive ? "scale-110 bg-brand text-white" : "bg-brand-soft text-brand",
                  )}
                >
                  {dragActive ? <Upload className="h-7 w-7" aria-hidden /> : <ImagePlus className="h-7 w-7" aria-hidden />}
                </span>
                <h2 className="mt-5 font-display text-[1.65rem] font-semibold leading-tight text-ink">
                  {dragActive ? "Drop it right here." : "Drop a WhatsApp screenshot."}
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                  Proof reads the chat and pre-fills an editable order — customer, bakes, date and agreed total.
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <Button size="lg" className="rounded-full px-6" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="h-4 w-4" aria-hidden />
                    Choose screenshot
                  </Button>
                  {mode === "demo" ? (
                    <Button variant="secondary" size="lg" className="rounded-full" onClick={handleSample}>
                      <Sparkles className="h-4 w-4 text-brand" aria-hidden />
                      Try a sample chat
                    </Button>
                  ) : null}
                </div>

                <p className="mt-4 text-[11px] text-faint">
                  PNG, JPG or WEBP · large images are resized automatically · under 6 MB
                </p>
                {mode === "demo" ? (
                  <p className="mt-1.5 text-[11px] font-medium text-amber">
                    Demo mode returns a sample extraction — no API key needed.
                  </p>
                ) : null}
              </div>

              <aside className="rounded-[1.8rem] border border-line/80 bg-paper p-5 shadow-card sm:p-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">For a clean read</p>
                <h3 className="mt-1.5 font-display text-[1.35rem] font-semibold leading-tight text-ink">
                  What makes a good screenshot?
                </h3>
                <ul className="mt-4 space-y-3">
                  {[
                    "Include the chat header so the customer's name comes through.",
                    "Capture the messages where the items, date and price are agreed.",
                    "Crop out unrelated chats and status bars for a faster read.",
                    "One order per screenshot — Proof handles up to 10 items.",
                  ].map((tip) => (
                    <li key={tip} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted">
                      <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden />
                      </span>
                      {tip}
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-espresso px-3.5 py-3 text-xs leading-relaxed text-paper/70">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
                  <p>
                    <span className="font-semibold text-paper">Never auto-saved.</span> Extraction only pre-fills the
                    form. You review and press Save.
                  </p>
                </div>
              </aside>
            </div>
          ) : null}

          {phase === "scanning" ? (
            <div className="rounded-[1.8rem] border border-line/80 bg-paper p-5 shadow-card sm:p-7">
              <ScanningPanel previewUrl={previewUrl} sample={samplePreview} stepIndex={scanStep} />
            </div>
          ) : null}

          {phase === "error" ? (
            <div className="rounded-[1.8rem] border border-[#f0c9c3] bg-paper p-6 text-center shadow-card sm:p-10">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fbe4e1] text-[#a33a2c]">
                <CircleAlert className="h-6 w-6" aria-hidden />
              </span>
              <h2 className="mt-4 font-display text-[1.7rem] font-semibold leading-tight text-ink">
                We couldn&apos;t read that one.
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{ocrError}</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <Button size="lg" className="rounded-full px-5" onClick={retryOcr}>
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  Try again
                </Button>
                <Button variant="secondary" size="lg" className="rounded-full" onClick={resetOcr}>
                  <ImagePlus className="h-4 w-4" aria-hidden />
                  Use another screenshot
                </Button>
                <Button variant="ghost" size="lg" className="rounded-full" onClick={openManual}>
                  <Keyboard className="h-4 w-4" aria-hidden />
                  Enter it manually
                </Button>
              </div>
            </div>
          ) : null}

          {phase === "done" && parsed && initial ? (
            <>
              {/* Extraction result bar */}
              <div className="rounded-[1.8rem] border border-line/80 bg-paper p-4 shadow-card sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-espresso">
                    {samplePreview ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#0b141a] text-[#e9edef]">
                        <MessageCircle className="h-6 w-6 text-[#25d366]" aria-hidden />
                        <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#8696a0]">
                          Sample chat
                        </span>
                      </div>
                    ) : previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewUrl} alt="Parsed screenshot thumbnail" className="h-full w-full object-cover" />
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-1 text-[11px] font-semibold text-sage">
                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                        Extraction ready
                      </span>
                      <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", confidenceMeta(parsed.confidence).className)}>
                        {confidenceMeta(parsed.confidence).label}
                      </span>
                      <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-semibold text-muted">
                        {sourceLabel}
                      </span>
                    </div>
                    <h2 className="mt-2.5 font-display text-[1.4rem] font-semibold leading-tight text-ink">
                      Review the pre-filled order below.
                    </h2>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">
                      Matched {parsed.items.filter((item) => matchParsedItemToMenu(item, menu).menuItem).length} of{" "}
                      {parsed.items.length} items to your menu
                      {parsed.quoted_price !== null ? ` · quoted at ${formatINR(parsed.quoted_price)}` : ""}. Fix
                      anything that looks off — nothing is saved until you press Save order.
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                    <Button variant="secondary" size="sm" className="rounded-full" onClick={resetOcr}>
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden />
                      Another screenshot
                    </Button>
                    <Button variant="ghost" size="sm" className="rounded-full" onClick={openManual}>
                      <Keyboard className="h-3.5 w-3.5" aria-hidden />
                      Switch to quick entry
                    </Button>
                  </div>
                </div>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#f0d9a9] bg-[#fbf3e3] px-3.5 py-3 text-xs leading-relaxed text-[#745213]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <p>
                    <span className="font-semibold">AI pre-fill, never auto-save.</span> Confirm the customer, each bake,
                    the delivery time and the total before saving.
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <OrderForm
                  key={formKey}
                  source="whatsapp_ocr"
                  defaultStatus="pending"
                  initial={initial}
                  onSaved={(order) => router.push(`/admin/orders/${order.id}`)}
                  onCancel={resetOcr}
                  cancelLabel="Discard draft"
                  saveLabel="Save order"
                />
              </div>
            </>
          ) : null}

          {phase === "idle" ? (
            <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-faint">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              In demo mode the sample chat shows exactly what the AI fills — no key, no network.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
