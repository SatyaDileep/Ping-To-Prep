"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ExternalLink, LoaderCircle, LogOut, Rocket, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Avatar, Button, Sheet } from "@/components/ui";
import { DAILY_CALL_SOFT_LIMIT, getAiUsage, resetAiUsage, type AiUsageStats } from "@/lib/ai-usage";
import { DEMO_DATA_KEY, PLATFORM_ADMIN_EMAIL } from "@/lib/config";
import { cn, formatRelative } from "@/lib/format";
import { useStore } from "@/lib/store";

function formatCompact(value: number) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return String(value);
}

const SSR_SAFE_USAGE: AiUsageStats = {
  voiceParses: 0,
  whatsappDrafts: 0,
  assistantQueries: 0,
  promptTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
  todayDate: "",
  todayCalls: 0,
  todayTokens: 0,
  limitHitCount: 0,
  lastLimitErrorAt: null,
  lastUsedAt: null,
};

export function OwnerMenuButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { user, signOut, mode } = useStore();
  const [open, setOpen] = useState(false);
  const [usage, setUsage] = useState<AiUsageStats>(SSR_SAFE_USAGE);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const sync = () => setUsage(getAiUsage());
    sync();
    window.addEventListener("bakehub:ai-usage-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("bakehub:ai-usage-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [open]);

  if (!user) return null;
  const totalCalls = usage.voiceParses + usage.whatsappDrafts + usage.assistantQueries;
  const dailyPct = Math.min(100, Math.round((usage.todayCalls / DAILY_CALL_SOFT_LIMIT) * 100));
  const isHigh = dailyPct >= 75 || usage.limitHitCount > 0;
  const isCritical = dailyPct >= 90 || usage.limitHitCount > 0;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      setOpen(false);
      toast.success("Signed out.");
      router.push("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't sign out.");
      setSigningOut(false);
    }
  }

  function handleResetDemo() {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(DEMO_DATA_KEY);
    toast.success("Reset to clean slate.");
    window.location.reload();
  }

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Owner account, AI usage and log off"
          className={cn(
            "relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border bg-white shadow-xs transition hover:bg-cream active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
            isCritical ? "border-[#d85442]" : "border-line/80",
          )}
        >
          <span className="pointer-events-none inline-flex">
            <Avatar name={user.name} src={user.avatar_url} size="sm" tone="warm" className="h-7 w-7 text-[11px]" />
          </span>
          {isHigh ? (
            <span
              className={cn(
                "pointer-events-none absolute right-0 top-0 h-2.5 w-2.5 rounded-full ring-2 ring-white",
                isCritical ? "bg-[#d85442]" : "bg-amber",
              )}
              aria-hidden
            />
          ) : null}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center gap-2.5 rounded-2xl bg-white/[0.05] p-2.5 text-left ring-1 ring-white/[0.07] transition hover:bg-white/[0.09]"
        >
          <Avatar name={user.name} src={user.avatar_url} size="sm" tone="warm" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-semibold text-paper">{user.name}</p>
            <p className="mt-0.5 truncate text-[11px] text-paper/45">
              {usage.todayCalls} today · {formatCompact(usage.totalTokens)} tok
            </p>
          </div>
        </button>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Owner & AI Usage" size="sm">
        <div className="space-y-4">
          {/* Owner profile */}
          <div className="flex items-center gap-3 rounded-2xl bg-cream/70 p-3.5 ring-1 ring-line/60">
            <Avatar name={user.name} src={user.avatar_url} size="md" tone="warm" />
            <div className="min-w-0">
              <p className="truncate font-display text-[1.1rem] font-semibold text-ink">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>

          {/* Rate-limit warning if Google returned 429 */}
          {usage.limitHitCount > 0 ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#f0c9c3] bg-[#fbe4e1] p-3 text-xs text-[#8f3427]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <div>
                <p className="font-semibold">Rate limit hit {usage.limitHitCount}×</p>
                <p className="mt-0.5 opacity-90">
                  {usage.lastLimitErrorAt ? `Last hit ${formatRelative(usage.lastLimitErrorAt)}. ` : ""}
                  Check your quota in Google AI Studio.
                </p>
              </div>
            </div>
          ) : null}

          {/* AI usage stats */}
          <div className="rounded-2xl border border-line/70 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                Gemini Usage
              </p>
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold tabular-nums text-brand-dark">
                {totalCalls} total
              </span>
            </div>

            {/* Daily allowance meter */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-ink">Today&apos;s allowance (soft cap)</span>
                <span
                  className={cn(
                    "font-bold tabular-nums",
                    isCritical ? "text-[#a33a2c]" : isHigh ? "text-amber" : "text-muted",
                  )}
                >
                  {usage.todayCalls} / {DAILY_CALL_SOFT_LIMIT} ({dailyPct}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-cream-deep">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    isCritical ? "bg-[#d85442]" : isHigh ? "bg-amber" : "bg-brand",
                  )}
                  style={{ width: `${Math.max(usage.todayCalls > 0 ? 3 : 0, dailyPct)}%` }}
                />
              </div>
            </div>

            {/* Feature counts */}
            <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-cream/60 p-2.5">
                <p className="font-display text-lg font-semibold tabular-nums text-ink">{usage.voiceParses}</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">Voice</p>
              </div>
              <div className="rounded-xl bg-cream/60 p-2.5">
                <p className="font-display text-lg font-semibold tabular-nums text-ink">{usage.whatsappDrafts}</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">WhatsApp</p>
              </div>
              <div className="rounded-xl bg-cream/60 p-2.5">
                <p className="font-display text-lg font-semibold tabular-nums text-ink">{usage.assistantQueries}</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">Assistant</p>
              </div>
            </div>

            {/* Real Google usageMetadata tokens */}
            <div className="mt-3 rounded-xl bg-cream/40 px-3 py-2.5 text-[11.5px]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-ink">Google tokens used</span>
                <span className="font-bold tabular-nums text-brand-dark">
                  {usage.totalTokens.toLocaleString("en-IN")}
                </span>
              </div>
              <p className="mt-0.5 text-[10.5px] text-muted tabular-nums">
                In {usage.promptTokens.toLocaleString("en-IN")} · Out {usage.outputTokens.toLocaleString("en-IN")} · Today{" "}
                {usage.todayTokens.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted">
              <span>{usage.lastUsedAt ? `Last used ${formatRelative(usage.lastUsedAt)}` : "No AI calls recorded yet"}</span>
              {totalCalls > 0 || usage.limitHitCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setUsage(resetAiUsage())}
                  className="font-semibold text-brand hover:underline"
                >
                  Reset
                </button>
              ) : null}
            </div>

            <a
              href="https://aistudio.google.com/usage"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-line/80 bg-cream/50 px-3 py-2 text-xs font-semibold text-ink transition hover:bg-cream"
            >
              View exact quota in Google AI Studio
              <ExternalLink className="h-3.5 w-3.5 text-muted" aria-hidden />
            </a>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-1">
            {mode === "demo" || (PLATFORM_ADMIN_EMAIL && user.email.toLowerCase() === PLATFORM_ADMIN_EMAIL) ? (
              <Link
                href="/admin/requests"
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line/80 bg-cream/60 px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-cream"
              >
                <Rocket className="h-4 w-4 text-brand" aria-hidden />
                Site requests
              </Link>
            ) : null}
            {mode === "demo" ? (
              <Button
                variant="secondary"
                size="md"
                onClick={handleResetDemo}
                className="w-full rounded-2xl"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                Reset demo data to clean slate
              </Button>
            ) : null}
            <Button
              variant="danger-ghost"
              size="md"
              loading={signingOut}
              onClick={() => void handleSignOut()}
              className="w-full rounded-2xl border border-[#f0c9c3]"
            >
              {signingOut ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <LogOut className="h-4 w-4" aria-hidden />}
              Log off
            </Button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
