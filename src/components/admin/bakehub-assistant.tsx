"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, LoaderCircle, Mic, Send, Sparkles, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button, Sheet } from "@/components/ui";
import { recordAiLimitHit, recordAiUsage, type GeminiTokenUsage } from "@/lib/ai-usage";
import { deliveryDayKey } from "@/lib/admin-format";
import { BUSINESS, PROFILE } from "@/lib/config";
import { cn, formatINR, formatTime, toDateInput } from "@/lib/format";
import { useStore } from "@/lib/store";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  action?: { type: "mark_all_in_stock" } | { type: "link"; href: string; label: string };
}

export function BakehubAssistantButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { orders, ingredients, expenses, updateIngredientStatus } = useStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [markingStock, setMarkingStock] = useState(false);

  const snapshot = useMemo(() => {
    const todayKey = toDateInput(new Date());
    const todayOrders = orders
      .filter(
        (order) =>
          deliveryDayKey(order.delivery_datetime) === todayKey &&
          order.status !== "completed" &&
          order.status !== "cancelled" &&
          order.status !== "rejected",
      )
      .sort((a, b) => new Date(a.delivery_datetime).getTime() - new Date(b.delivery_datetime).getTime());

    const pendingRequests = orders.filter(
      (order) => order.status === "pending" && order.order_source === "web_request",
    );
    const leads = orders.filter(
      (order) => order.status === "pending" && order.order_source !== "web_request",
    );
    const lowStock = ingredients.filter((item) => item.status === "low" || item.status === "out");

    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthRevenue = orders
      .filter(
        (order) =>
          (order.status === "dispatched" || order.status === "completed") &&
          order.delivery_datetime.startsWith(monthPrefix),
      )
      .reduce((sum, order) => sum + order.total_price, 0);
    const monthExpenses = expenses
      .filter((expense) => expense.expense_date.startsWith(monthPrefix))
      .reduce((sum, expense) => sum + expense.amount, 0);

    const nextOrder = todayOrders[0];
    const nextDueLabel = nextOrder ? formatTime(nextOrder.delivery_datetime) : "";

    return {
      todayOrders,
      pendingRequests,
      leads,
      lowStock,
      monthRevenue,
      monthExpenses,
      monthProfit: monthRevenue - monthExpenses,
      nextDueLabel,
    };
  }, [orders, ingredients, expenses]);

  const greetingText = useMemo(() => {
    const lines: string[] = [];
    lines.push(`Hi ${BUSINESS.ownerFirstName} — quick catch-up:`);
    if (snapshot.todayOrders.length > 0) {
      lines.push(
        `• ${snapshot.todayOrders.length} ${snapshot.todayOrders.length === 1 ? "order" : "orders"} due today — first by ${snapshot.nextDueLabel}.`,
      );
    } else {
      lines.push("• No active orders due today.");
    }
    if (snapshot.pendingRequests.length > 0) {
      lines.push(
        `• ${snapshot.pendingRequests.length} new ${snapshot.pendingRequests.length === 1 ? "request" : "requests"} waiting for approval.`,
      );
    }
    if (snapshot.lowStock.length > 0) {
      const preview = snapshot.lowStock
        .slice(0, 3)
        .map((item) => item.name)
        .join(", ");
      lines.push(
        `• Shopping list: ${snapshot.lowStock.length} low/out (${preview}${snapshot.lowStock.length > 3 ? "…" : ""}).`,
      );
    } else {
      lines.push(`• ${PROFILE.vocab.stockLabel} looks good.`);
    }
    return lines.join("\n");
  }, [snapshot]);

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Voice playback isn't supported on this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[•]/g, ""));
    utterance.lang = "en-IN";
    window.speechSynthesis.speak(utterance);
  }

  async function handleMarkAllInStock() {
    if (snapshot.lowStock.length === 0) return;
    setMarkingStock(true);
    try {
      await Promise.all(
        snapshot.lowStock.map((item) => updateIngredientStatus(item.id, "in_stock")),
      );
      toast.success("Shopping list marked back in stock.");
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: `Done! Marked ${snapshot.lowStock.length} item${snapshot.lowStock.length === 1 ? "" : "s"} as in stock.`,
        },
      ]);
    } catch {
      toast.error("Couldn't update stock right now.");
    } finally {
      setMarkingStock(false);
    }
  }

  function handleQuick(kind: "today" | "stock" | "requests" | "money") {
    const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (kind === "today") {
      const text =
        snapshot.todayOrders.length === 0
          ? "No active orders due today — great time to prep ahead or update the menu."
          : snapshot.todayOrders
              .slice(0, 5)
              .map(
                (order, i) =>
                  `${i + 1}. ${formatTime(order.delivery_datetime)} — ${order.items_json.map((it) => `${it.quantity}× ${it.name}`).join(", ")}`,
              )
              .join("\n");
      setMessages((prev) => [
        ...prev,
        { id: id(), role: "user", text: "Today's plan" },
        {
          id: id(),
          role: "assistant",
          text,
          action: { type: "link", href: "/admin/orders", label: "Open Orders" },
        },
      ]);
      return;
    }

    if (kind === "stock") {
      const text =
        snapshot.lowStock.length === 0
          ? `Everything in your ${PROFILE.vocab.stockLabel.toLowerCase()} is currently marked In Stock.`
          : `Low / out items:\n${snapshot.lowStock.map((item) => `• ${item.name} (${item.status === "out" ? "Out" : "Low"})`).join("\n")}\n\nGot them already? I can mark them back in stock.`;
      setMessages((prev) => [
        ...prev,
        { id: id(), role: "user", text: "Shopping list" },
        {
          id: id(),
          role: "assistant",
          text,
          action:
            snapshot.lowStock.length > 0
              ? { type: "mark_all_in_stock" }
              : { type: "link", href: "/admin/inventory", label: "Open Stock" },
        },
      ]);
      return;
    }

    if (kind === "requests") {
      const text =
        snapshot.pendingRequests.length === 0 && snapshot.leads.length === 0
          ? "All caught up — no pending requests or leads right now."
          : `You have ${snapshot.pendingRequests.length} new request${snapshot.pendingRequests.length === 1 ? "" : "s"} and ${snapshot.leads.length} lead${snapshot.leads.length === 1 ? "" : "s"}.`;
      setMessages((prev) => [
        ...prev,
        { id: id(), role: "user", text: "Pending requests" },
        {
          id: id(),
          role: "assistant",
          text,
          action: { type: "link", href: "/admin/orders", label: "Review Requests" },
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      { id: id(), role: "user", text: "Money snapshot" },
      {
        id: id(),
        role: "assistant",
        text: `This month so far:\n• Revenue: ${formatINR(snapshot.monthRevenue)}\n• Expenses: ${formatINR(snapshot.monthExpenses)}\n• Net profit: ${formatINR(snapshot.monthProfit)}`,
        action: { type: "link", href: "/admin/finances", label: "Open Money" },
      },
    ]);
  }

  async function handleAsk(textOverride?: string) {
    const question = (textOverride ?? input).trim();
    if (!question || busy) return;
    setInput("");
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text: question };
    setMessages((prev) => [...prev, userMsg]);
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          summary: {
            todayCount: snapshot.todayOrders.length,
            nextDueLabel: snapshot.nextDueLabel,
            pendingRequests: snapshot.pendingRequests.length,
            leadsCount: snapshot.leads.length,
            lowStockItems: snapshot.lowStock.map((item) => item.name),
            monthRevenue: snapshot.monthRevenue,
            monthExpenses: snapshot.monthExpenses,
            monthProfit: snapshot.monthProfit,
          },
        }),
      });
      if (!response.ok) {
        if (response.status === 429) recordAiLimitHit();
        throw new Error("Assistant unavailable");
      }
      const data = (await response.json()) as { reply: string; usage?: GeminiTokenUsage };
      recordAiUsage("assistantQueries", data.usage);
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: data.reply },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: greetingText,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function handleVoice() {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error("Voice input isn't supported on this browser.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-IN";
    setListening(true);
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) void handleAsk(spoken);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Bakehub Assistant catch-up"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line/80 bg-white text-brand shadow-xs transition hover:bg-brand-soft active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Sparkles className="h-4 w-4" aria-hidden />
        </button>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setOpen(true)}
          className="h-9 shrink-0 rounded-full px-3.5 text-xs"
        >
          <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
          Catch up
        </Button>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Bakehub Assistant" size="md">
        <div className="space-y-4">
          {/* Instant deterministic catch-up card */}
          <div className="rounded-2xl bg-brand-soft/60 p-4 text-[13.5px] leading-relaxed text-ink ring-1 ring-brand/15">
            <div className="flex items-start justify-between gap-2">
              <p className="whitespace-pre-line">{greetingText}</p>
              <button
                type="button"
                aria-label="Read summary aloud"
                onClick={() => speakText(greetingText)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-brand transition hover:bg-white"
              >
                <Volume2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          {/* Quick-action pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleQuick("today")}
              className="rounded-full border border-line/80 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/40"
            >
              Today&apos;s plan
            </button>
            <button
              type="button"
              onClick={() => handleQuick("stock")}
              className="rounded-full border border-line/80 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/40"
            >
              Shopping list
            </button>
            <button
              type="button"
              onClick={() => handleQuick("requests")}
              className="rounded-full border border-line/80 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/40"
            >
              Pending requests
            </button>
            <button
              type="button"
              onClick={() => handleQuick("money")}
              className="rounded-full border border-line/80 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/40"
            >
              Money snapshot
            </button>
          </div>

          {/* Conversation */}
          {messages.length > 0 ? (
            <div className="max-h-[38vh] space-y-2.5 overflow-y-auto pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                    msg.role === "user"
                      ? "ml-auto max-w-[82%] bg-espresso text-paper"
                      : "mr-auto max-w-[92%] bg-cream text-ink",
                  )}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.role === "assistant" ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {msg.action?.type === "mark_all_in_stock" && snapshot.lowStock.length > 0 ? (
                        <Button
                          size="sm"
                          loading={markingStock}
                          onClick={() => void handleMarkAllInStock()}
                          className="h-7 rounded-full px-3 text-[11px]"
                        >
                          <Check className="h-3 w-3" aria-hidden />
                          Mark all in stock
                        </Button>
                      ) : null}
                      {msg.action?.type === "link" ? (
                        <Link
                          href={msg.action.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex h-7 items-center rounded-full bg-white px-3 text-[11px] font-semibold text-brand ring-1 ring-line/70 hover:bg-brand-soft"
                        >
                          {msg.action.label}
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        aria-label="Read reply aloud"
                        onClick={() => speakText(msg.text)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-white hover:text-brand"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
              {busy ? (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-cream px-3.5 py-2 text-xs text-muted">
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />
                  Thinking…
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Input bar */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleAsk();
            }}
            className="flex items-center gap-2 border-t border-line/70 pt-3"
          >
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask anything about today…"
              className="h-10 min-w-0 flex-1 rounded-full border border-line/80 bg-white px-4 text-sm text-ink placeholder:text-faint focus:border-brand/50 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleVoice}
              aria-label="Speak question"
              className={cn(
                "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition",
                listening
                  ? "border-brand bg-brand text-white animate-pulse"
                  : "border-line/80 bg-white text-muted hover:text-brand",
              )}
            >
              <Mic className="h-4 w-4" aria-hidden />
            </button>
            <Button
              type="submit"
              size="iconSm"
              disabled={!input.trim() || busy}
              aria-label="Send"
              className="h-10 w-10 shrink-0 rounded-full"
            >
              <Send className="h-4 w-4" aria-hidden />
            </Button>
          </form>
        </div>
      </Sheet>
    </>
  );
}
