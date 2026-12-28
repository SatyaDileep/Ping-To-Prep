"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogOut, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Avatar, Button, Sheet } from "@/components/ui";
import { getAiUsage, resetAiUsage, type AiUsageStats } from "@/lib/ai-usage";
import { DEMO_DATA_KEY } from "@/lib/config";
import { formatRelative } from "@/lib/format";
import { useStore } from "@/lib/store";

export function OwnerMenuButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { user, signOut, mode } = useStore();
  const [open, setOpen] = useState(false);
  const [usage, setUsage] = useState<AiUsageStats>(() => getAiUsage());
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

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      setOpen(false);
      toast.success("Signed out.");
      router.push("/login");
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
          aria-label="Account and AI usage"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line/80 bg-white/90 pl-1 pr-2.5 text-xs font-semibold text-ink shadow-xs transition hover:bg-white active:scale-95"
        >
          <Avatar name={user.name} src={user.avatar_url} size="sm" className="h-7 w-7 text-[11px]" />
          <span className="max-w-[72px] truncate">{user.name.split(" ")[0]}</span>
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
              {totalCalls} AI {totalCalls === 1 ? "call" : "calls"} · Settings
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

          {/* AI usage stats */}
          <div className="rounded-2xl border border-line/70 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                Gemini API Usage
              </p>
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold tabular-nums text-brand-dark">
                {totalCalls} total
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-cream/60 p-2.5">
                <p className="font-display text-xl font-semibold tabular-nums text-ink">{usage.voiceParses}</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">Voice</p>
              </div>
              <div className="rounded-xl bg-cream/60 p-2.5">
                <p className="font-display text-xl font-semibold tabular-nums text-ink">{usage.whatsappDrafts}</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">WhatsApp</p>
              </div>
              <div className="rounded-xl bg-cream/60 p-2.5">
                <p className="font-display text-xl font-semibold tabular-nums text-ink">{usage.assistantQueries}</p>
                <p className="mt-0.5 text-[10.5px] font-medium text-muted">Assistant</p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted">
              <span>{usage.lastUsedAt ? `Last used ${formatRelative(usage.lastUsedAt)}` : "No AI calls recorded yet"}</span>
              {totalCalls > 0 ? (
                <button
                  type="button"
                  onClick={() => setUsage(resetAiUsage())}
                  className="font-semibold text-brand hover:underline"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-1">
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
