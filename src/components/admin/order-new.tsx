"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Keyboard,
  LoaderCircle,
  MessageSquareText,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/shell";
import { OrderForm, type FormLine, type OrderFormInitial } from "@/components/admin/order-form";
import { Button, buttonStyles } from "@/components/ui";
import { recordAiLimitHit, recordAiUsage, type GeminiTokenUsage } from "@/lib/ai-usage";
import { cn, formatINR, toDateInput } from "@/lib/format";
import { matchParsedItemToMenu } from "@/lib/ocr-match";
import { useStore } from "@/lib/store";
import type { MenuItem, ParsedOrder } from "@/lib/types";
import { parseOrderFromTranscript } from "@/lib/voice-order";

type EntryMode = "voice" | "chat" | "manual";
type LangCode = "en-IN" | "hi-IN" | "te-IN";

const LANG_OPTIONS: Array<{ code: LangCode; label: string }> = [
  { code: "en-IN", label: "EN" },
  { code: "hi-IN", label: "HI" },
  { code: "te-IN", label: "TE" },
];

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function dateAfter(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInput(date);
}

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function buildInitialFromParsed(parsed: ParsedOrder, menu: MenuItem[]): OrderFormInitial {
  const lines: FormLine[] = parsed.items.map((item, index) => {
    const match = matchParsedItemToMenu(item, menu);
    const quantity = Math.max(1, Math.min(100, Math.round(item.quantity || 1)));
    if (match.menuItem && match.variant) {
      return {
        key: `voice-${index}`,
        menu_item_id: match.menuItem.id,
        name: match.menuItem.name,
        variant_label: match.variant.label,
        quantity,
        unit_price: match.variant.selling_price,
        unit_cost: match.variant.base_estimated_cost ?? 0,
      };
    }
    return {
      key: `voice-${index}`,
      menu_item_id: null,
      name: item.item_name,
      variant_label: item.quantity_or_weight || "Standard",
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
    status: parsed.is_lead ? "pending" : "approved",
  };
}

function preferredAudioMime() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/ogg"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export function OrderNew() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { menu } = useStore();

  const dateParam = searchParams.get("date");
  const modeParam = searchParams.get("mode");
  const [entryMode, setEntryMode] = useState<EntryMode>(() => {
    if (modeParam === "manual") return "manual";
    if (modeParam === "chat") return "chat";
    if (modeParam === "voice") return "voice";
    return dateParam ? "manual" : "voice";
  });

  const manualInitial = useMemo<OrderFormInitial | undefined>(() => {
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) return { date: dateParam };
    return undefined;
  }, [dateParam]);

  const [lang, setLang] = useState<LangCode>("en-IN");
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [micHint, setMicHint] = useState<string | null>(null);
  const [chatText, setChatText] = useState("");
  const [chatImage, setChatImage] = useState<File | null>(null);
  const [chatPreviewUrl, setChatPreviewUrl] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedOrder | null>(null);
  const [parsedMeta, setParsedMeta] = useState<"gemini" | "local" | null>(null);
  const [formKey, setFormKey] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const baseTranscriptRef = useRef("");
  const sessionFinalRef = useRef("");
  const interimRef = useRef("");
  const timerRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);
  const unmountedRef = useRef(false);

  const activeMenuNames = useMemo(
    () => menu.filter((item) => !item.is_archived).map((item) => item.name),
    [menu],
  );

  const initial = useMemo<OrderFormInitial | undefined>(
    () => (parsed ? buildInitialFromParsed(parsed, menu) : undefined),
    [parsed, menu],
  );

  useEffect(() => {
    unmountedRef.current = false;
    let active = true;
    fetch("/api/parse-order", { method: "GET", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { ai?: boolean } | null) => {
        if (!active) return;
        setAiAvailable(Boolean(payload?.ai));
      })
      .catch(() => {
        if (active) setAiAvailable(false);
      });
    return () => {
      active = false;
      unmountedRef.current = true;
      cleanupAudioResources();
    };
  }, []);

  function cleanupAudioResources() {
    stoppingRef.current = true;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors after stop
      }
      recognitionRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.onstop = null;
        recorderRef.current.ondataavailable = null;
        recorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  async function runParse(text: string, audioBlob: Blob | null, imageFile: File | null = null) {
    const cleanText = text.trim();
    if (!cleanText && !audioBlob && !imageFile) {
      setMicHint(
        entryMode === "chat"
          ? "Upload a WhatsApp screenshot or paste a chat message first."
          : "Nothing heard. Try speaking closer or type a quick note below.",
      );
      return;
    }

    setParsing(true);
    setMicHint(null);
    let resolved: ParsedOrder | null = null;
    let sourceMeta: "gemini" | "local" = "local";

    // Call server API when Gemini is available (audio, screenshot, or rich text).
    if (aiAvailable !== false && ((audioBlob && audioBlob.size > 0) || imageFile || cleanText.length >= 6)) {
      try {
        const body = new FormData();
        if (audioBlob && audioBlob.size > 0) {
          const ext = audioBlob.type.includes("mp4") ? "m4a" : audioBlob.type.includes("ogg") ? "ogg" : "webm";
          body.append("audio", new File([audioBlob], `voice.${ext}`, { type: audioBlob.type || "audio/webm" }));
        }
        if (imageFile) {
          body.append("image", imageFile);
        }
        if (cleanText) body.append("transcript", cleanText);
        if (activeMenuNames.length > 0) body.append("menu", activeMenuNames.join("\n"));

        const response = await fetch("/api/parse-order", { method: "POST", body });
        if (response.ok) {
          const payload = (await response.json()) as {
            data?: ParsedOrder;
            meta?: { source?: string; usage?: GeminiTokenUsage };
          };
          if (payload.data) {
            resolved = payload.data;
            sourceMeta = payload.meta?.source === "gemini" ? "gemini" : "local";
            if (sourceMeta === "gemini") {
              recordAiUsage("voiceParses", payload.meta?.usage);
            }
          }
        } else if (response.status === 429) {
          recordAiLimitHit();
          toast.error("Gemini rate limit hit. Try again shortly or paste text for local parsing.");
        } else if (response.status === 503) {
          setAiAvailable(false);
        } else if (imageFile) {
          const errPayload = (await response.json().catch(() => null)) as { error?: string } | null;
          setMicHint(errPayload?.error ?? "Couldn't read that screenshot. Try a clearer image or paste the chat text.");
        }
      } catch {
        // Fall through cleanly to local deterministic transcript parser
      }
    }

    if (!resolved) {
      if (!cleanText) {
        setParsing(false);
        if (imageFile) {
          setMicHint(
            aiAvailable === false
              ? "Screenshot reading needs GEMINI_API_KEY configured. Paste the chat text below to parse locally."
              : "Couldn't read details from that screenshot. Try a clearer image or paste the chat text below.",
          );
        } else {
          setMicHint(
            lang === "en-IN"
              ? "Couldn't transcribe audio automatically. Type a quick line below or allow speech recognition."
              : "No transcript captured. For reliable Telugu/Hindi on every phone, add GEMINI_API_KEY in Vercel, or type the note below.",
          );
        }
        return;
      }
      resolved = parseOrderFromTranscript(cleanText, menu);
      sourceMeta = "local";
    }

    setParsed(resolved);
    setParsedMeta(sourceMeta);
    if (resolved.transcript && !cleanText && entryMode === "voice") {
      setTranscript(resolved.transcript);
      baseTranscriptRef.current = resolved.transcript;
    }
    setFormKey((k) => k + 1);
    setParsing(false);
    toast.success(resolved.is_lead ? "Lead draft ready to review." : "Order draft ready to review.");
  }

  function startSpeechRecognitionSession(SpeechCtor: SpeechRecognitionCtor) {
    const recognition = new SpeechCtor();
    recognition.lang = lang;
    // Avoid continuous=true duplication bugs on mobile Chrome; restart cleanly on end while active.
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let sessionFinal = "";
      let live = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        const chunk = (res[0]?.transcript ?? "").trim();
        if (!chunk) continue;
        if (res.isFinal) {
          sessionFinal = sessionFinal ? `${sessionFinal} ${chunk}` : chunk;
        } else {
          live = live ? `${live} ${chunk}` : chunk;
        }
      }
      sessionFinalRef.current = sessionFinal;
      interimRef.current = live;
      const combinedFinal = [baseTranscriptRef.current, sessionFinal].filter(Boolean).join(" ").trim();
      setTranscript(combinedFinal);
      setInterim(live);
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        stoppingRef.current = true;
        setMicHint("Microphone permission denied. Allow mic access in browser settings or type below.");
      } else if (event.error === "audio-capture") {
        stoppingRef.current = true;
        setMicHint("No microphone available. Check device mic or type the note below.");
      } else if (event.error === "language-not-supported") {
        stoppingRef.current = true;
        setMicHint(
          `Your phone browser doesn't support ${lang} speech recognition. Switch to EN, type below, or add GEMINI_API_KEY in Vercel.`,
        );
      } else if (event.error === "network") {
        stoppingRef.current = true;
        setMicHint("Speech service hit a network error. Try again or type the note below.");
      }
      // "no-speech" simply triggers onend where we cleanly restart or stop.
    };

    recognition.onend = () => {
      if (sessionFinalRef.current) {
        baseTranscriptRef.current = [baseTranscriptRef.current, sessionFinalRef.current].filter(Boolean).join(" ").trim();
        sessionFinalRef.current = "";
        setTranscript(baseTranscriptRef.current);
      }
      interimRef.current = "";
      setInterim("");

      if (stoppingRef.current || unmountedRef.current) {
        recognitionRef.current = null;
        return;
      }

      // Restart cleanly for continuous dictation across sentences on mobile browsers.
      try {
        startSpeechRecognitionSession(SpeechCtor);
      } catch {
        recognitionRef.current = null;
        void stopListening();
      }
    };

    recognition.start();
    recognitionRef.current = recognition;
  }

  async function startListening() {
    if (listening || parsing) return;
    stoppingRef.current = false;
    setMicHint(null);
    setInterim("");
    setSeconds(0);
    chunksRef.current = [];
    baseTranscriptRef.current = transcript.trim();
    sessionFinalRef.current = "";
    interimRef.current = "";

    const SpeechCtor = getSpeechRecognitionCtor();
    const canRecord =
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined";

    // IMPORTANT: Never open MediaRecorder and SpeechRecognition at the same time.
    // Dual mic capture stalls/drops results on iOS Safari and many Android browsers.
    const useServerAudio = aiAvailable === true && canRecord;

    if (useServerAudio) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const mime = preferredAudioMime();
        const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
        };
        recorder.start(250);
        recorderRef.current = recorder;
      } catch {
        setMicHint("Microphone access was blocked. Allow mic permission or type the order below.");
        return;
      }
    } else if (SpeechCtor) {
      try {
        startSpeechRecognitionSession(SpeechCtor);
      } catch {
        setMicHint("Couldn't start voice recognition on this browser. Type or paste the note below.");
        return;
      }
    } else {
      setMicHint(
        canRecord
          ? "Live browser speech isn't supported on this phone. Add GEMINI_API_KEY in Vercel for universal audio support, or type below."
          : "Voice recording isn't supported in this browser. Type or paste the note below instead.",
      );
      return;
    }

    setListening(true);
    timerRef.current = window.setInterval(() => {
      setSeconds((s) => {
        if (s >= 59) {
          void stopListening();
          return 60;
        }
        return s + 1;
      });
    }, 1000);
  }

  async function stopListening() {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    setListening(false);

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }

    const combinedText = [baseTranscriptRef.current, sessionFinalRef.current, interimRef.current]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    baseTranscriptRef.current = combinedText;
    sessionFinalRef.current = "";
    interimRef.current = "";
    setTranscript(combinedText);
    setInterim("");

    let audioBlob: Blob | null = null;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      audioBlob = await new Promise<Blob | null>((resolve) => {
        recorder.onstop = () => {
          const blobType = recorder.mimeType || "audio/webm";
          const blob = chunksRef.current.length > 0 ? new Blob(chunksRef.current, { type: blobType }) : null;
          resolve(blob);
        };
        try {
          recorder.stop();
        } catch {
          resolve(null);
        }
      });
    }
    recorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (combinedText || audioBlob) {
      await runParse(combinedText, audioBlob);
    } else if (!micHint) {
      setMicHint(
        lang === "en-IN"
          ? "Nothing heard. Tap the mic and speak clearly, or type below."
          : `Nothing heard in ${lang}. Many phones lack local ${lang} speech packs — switch to EN, type below, or add GEMINI_API_KEY in Vercel.`,
      );
    }
  }

  function clearChatImage() {
    if (chatPreviewUrl) URL.revokeObjectURL(chatPreviewUrl);
    setChatPreviewUrl(null);
    setChatImage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleChatFile(file: File | null) {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      toast.error("Please pick an image under 6 MB.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast.error("Please pick a screenshot image (PNG, JPG, WebP, or HEIC).");
      return;
    }
    if (chatPreviewUrl) URL.revokeObjectURL(chatPreviewUrl);
    setChatImage(file);
    setChatPreviewUrl(URL.createObjectURL(file));
    setMicHint(null);
  }

  function resetVoice() {
    cleanupAudioResources();
    stoppingRef.current = false;
    setListening(false);
    setParsing(false);
    setSeconds(0);
    setTranscript("");
    setInterim("");
    baseTranscriptRef.current = "";
    sessionFinalRef.current = "";
    interimRef.current = "";
    setMicHint(null);
    setParsed(null);
    setParsedMeta(null);
  }

  function resetAllDraft() {
    resetVoice();
    clearChatImage();
    setChatText("");
  }

  const displayedTranscript = interim ? `${transcript} ${interim}`.trim() : transcript;
  const matchedCount = parsed
    ? parsed.items.filter((item) => matchParsedItemToMenu(item, menu).menuItem).length
    : 0;

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New order"
        actions={
          <Link
            href="/admin"
            aria-label="Close"
            className={buttonStyles({ variant: "secondary", size: "iconSm", className: "h-9 w-9 rounded-full" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
        }
      />

      {/* Entry method */}
      <div className="mt-5 inline-flex items-center gap-1 rounded-full bg-cream-deep p-1" role="tablist" aria-label="Entry method">
        <button
          type="button"
          role="tab"
          aria-selected={entryMode === "voice"}
          disabled={parsing}
          onClick={() => {
            if (entryMode !== "voice") {
              setParsed(null);
              setParsedMeta(null);
              setMicHint(null);
            }
            setEntryMode("voice");
          }}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50 sm:px-4",
            entryMode === "voice" ? "bg-paper text-ink shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          <Mic className="h-3.5 w-3.5 text-brand" aria-hidden />
          Voice
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={entryMode === "chat"}
          disabled={listening || parsing}
          onClick={() => {
            if (entryMode !== "chat") {
              resetVoice();
              setParsed(null);
              setParsedMeta(null);
              setMicHint(null);
            }
            setEntryMode("chat");
          }}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50 sm:px-4",
            entryMode === "chat" ? "bg-paper text-ink shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          <MessageSquareText className="h-3.5 w-3.5 text-sage" aria-hidden />
          Chat
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={entryMode === "manual"}
          disabled={listening || parsing}
          onClick={() => {
            resetAllDraft();
            setEntryMode("manual");
          }}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50 sm:px-4",
            entryMode === "manual" ? "bg-paper text-ink shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          <Keyboard className="h-3.5 w-3.5" aria-hidden />
          Manual
        </button>
      </div>

      {entryMode === "manual" ? (
        <div className="mt-5">
          <OrderForm
            key="manual"
            source="manual"
            defaultStatus="approved"
            hasBottomNav={false}
            initial={manualInitial}
            onSaved={(order) =>
              router.push(
                order.status === "pending"
                  ? "/admin/orders?tab=pending"
                  : `/admin?date=${toDateInput(order.delivery_datetime)}`,
              )
            }
            saveLabel="Save order"
          />
        </div>
      ) : (
        <div className="mt-5">
          {!parsed || !initial ? (
            entryMode === "chat" ? (
              <section className="rounded-[1.8rem] glass-card p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-muted">
                    {parsing ? "Reading chat…" : "Screenshot or pasted WhatsApp chat"}
                  </p>
                  <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[10.5px] font-bold text-sage">
                    Never auto-saves
                  </span>
                </div>

                {/* Screenshot picker */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => handleChatFile(event.target.files?.[0] ?? null)}
                />

                {chatPreviewUrl && chatImage ? (
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-white/70 p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview URL */}
                    <img
                      src={chatPreviewUrl}
                      alt="Uploaded WhatsApp chat screenshot preview"
                      className="h-20 w-16 shrink-0 rounded-xl object-cover ring-1 ring-line"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{chatImage.name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {(chatImage.size / 1024).toFixed(0)} KB · processed in memory, never stored
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearChatImage}
                      disabled={parsing}
                      aria-label="Remove screenshot"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-[#fbe4e1] hover:text-[#a33a2c] disabled:opacity-50"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={parsing}
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line-strong bg-white/45 px-4 py-6 text-center transition hover:border-brand/50 hover:bg-white/70 disabled:opacity-60"
                  >
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-sage">
                      <ImagePlus className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="text-sm font-semibold text-ink">Upload WhatsApp screenshot</span>
                    <span className="text-xs text-faint">PNG, JPG, WebP or HEIC · max 6 MB · discarded after parsing</span>
                  </button>
                )}

                {micHint ? (
                  <p className="mt-4 rounded-2xl bg-amber-soft px-3.5 py-2.5 text-xs font-medium text-amber">
                    {micHint}
                  </p>
                ) : null}

                {/* Optional / standalone pasted chat text */}
                <div className="mt-4 space-y-3">
                  <textarea
                    value={chatText}
                    onChange={(event) => setChatText(event.target.value)}
                    disabled={parsing}
                    rows={4}
                    placeholder={"Or paste a WhatsApp thread — e.g.\nAnanya: Can I get 1 kg eggless fudgy brownie for Saturday 4 pm? Less sugar, write Happy Birthday Riya."}
                    aria-label="Pasted WhatsApp chat"
                    className="w-full resize-none rounded-2xl glass-input px-4 py-3 text-[14px] leading-relaxed text-ink placeholder:text-faint focus:border-brand/50 focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />

                  <div className="flex justify-end">
                    <Button
                      size="md"
                      disabled={parsing || (!chatImage && chatText.trim().length < 3)}
                      loading={parsing}
                      onClick={() => void runParse(chatText, null, chatImage)}
                      className="h-10 w-full rounded-full px-5 sm:h-9 sm:w-auto"
                    >
                      {parsing ? "Extracting…" : "Create draft"}
                    </Button>
                  </div>
                </div>
              </section>
            ) : (
            <section className="rounded-[1.8rem] glass-card p-5 sm:p-7">
              {/* Language switcher */}
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-muted">
                  {listening ? `Listening… ${formatTimer(seconds)}` : parsing ? "Creating draft…" : "Tap to speak"}
                </p>
                <div className="inline-flex items-center gap-0.5 rounded-full bg-cream-deep p-0.5" role="radiogroup" aria-label="Spoken language">
                  {LANG_OPTIONS.map((option) => (
                    <button
                      key={option.code}
                      type="button"
                      role="radio"
                      aria-checked={lang === option.code}
                      disabled={listening || parsing}
                      onClick={() => setLang(option.code)}
                      className={cn(
                        "h-7 rounded-full px-2.5 text-[11px] font-bold transition-colors duration-150",
                        lang === option.code ? "bg-paper text-ink shadow-sm" : "text-muted hover:text-ink",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Push-to-talk mic button */}
              <div className="my-7 flex flex-col items-center justify-center">
                <button
                  type="button"
                  disabled={parsing}
                  onClick={() => (listening ? void stopListening() : void startListening())}
                  aria-label={listening ? "Stop recording" : "Start voice recording"}
                  className={cn(
                    "relative inline-flex h-24 w-24 items-center justify-center rounded-full text-white transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 disabled:opacity-60",
                    listening
                      ? "animate-pulse-ring bg-espresso shadow-[0_14px_30px_-10px_rgba(34,22,17,0.7)]"
                      : "bg-gradient-to-b from-[#70402b] to-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_16px_32px_-12px_rgba(91,51,34,0.6)]",
                  )}
                >
                  {parsing ? (
                    <LoaderCircle className="h-9 w-9 animate-spin" aria-hidden />
                  ) : listening ? (
                    <Square className="h-7 w-7 fill-gold text-gold" aria-hidden />
                  ) : (
                    <Mic className="h-9 w-9" aria-hidden />
                  )}
                </button>
                <p className="mt-4 text-xs text-faint">
                  {listening ? "Tap again to finish" : "Orders or word-of-mouth leads · EN / HI / TE"}
                </p>
              </div>

              {micHint ? (
                <p className="mb-4 rounded-2xl bg-amber-soft px-3.5 py-2.5 text-xs font-medium text-amber">
                  {micHint}
                </p>
              ) : null}

              {/* Editable transcript box */}
              <div className="space-y-3">
                <textarea
                  value={displayedTranscript}
                  onChange={(event) => {
                    if (listening) return;
                    setTranscript(event.target.value);
                    baseTranscriptRef.current = event.target.value;
                    sessionFinalRef.current = "";
                  }}
                  readOnly={listening}
                  rows={3}
                  placeholder="Or type/paste a quick note — e.g. Priya wants 2 eggless fudgy brownies tomorrow at 5 pm"
                  aria-label="Voice transcript"
                  className="w-full resize-none rounded-2xl glass-input px-4 py-3 text-[14px] leading-relaxed text-ink placeholder:text-faint focus:border-brand/50 focus:outline-none focus:ring-4 focus:ring-brand/10"
                />

                <div className="flex justify-end">
                  <Button
                    size="md"
                    disabled={listening || parsing || transcript.trim().length < 3}
                    loading={parsing}
                    onClick={() => void runParse(transcript, null)}
                    className="h-10 w-full rounded-full px-5 sm:h-9 sm:w-auto"
                  >
                    Create draft
                  </Button>
                </div>
              </div>
            </section>
            )
          ) : (
            <>
              {/* Compact draft summary */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] glass-card p-4 sm:px-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold",
                        parsed.is_lead ? "bg-amber-soft text-amber" : "bg-sage-soft text-sage",
                      )}
                    >
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                      {parsed.is_lead ? "Lead draft" : "Order draft"}
                    </span>
                    {parsedMeta === "gemini" ? (
                      <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-semibold text-muted">
                        {entryMode === "chat" ? "Extracted" : "Translated"}
                      </span>
                    ) : null}
                    <span className="text-xs text-muted">
                      {matchedCount} matched
                      {parsed.quoted_price !== null ? ` · ${formatINR(parsed.quoted_price)}` : ""}
                    </span>
                  </div>
                  {(parsed.transcript || (entryMode === "chat" ? chatText : transcript)) ? (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
                      “{parsed.transcript || (entryMode === "chat" ? chatText : transcript)}”
                    </p>
                  ) : null}
                </div>
                <Button variant="secondary" size="sm" className="h-9 shrink-0 rounded-full px-3.5" onClick={resetAllDraft}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  Redo
                </Button>
              </div>

              <div className="mt-4">
                <OrderForm
                  key={formKey}
                  source={entryMode === "chat" ? "whatsapp_ocr" : "voice"}
                  defaultStatus={parsed.is_lead ? "pending" : "approved"}
                  hasBottomNav={false}
                  initial={initial}
                  onSaved={(order) =>
                    router.push(
                      order.status === "pending"
                        ? "/admin/orders?tab=pending"
                        : `/admin?date=${toDateInput(order.delivery_datetime)}`,
                    )
                  }
                  saveLabel="Save order"
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
