"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Boxes,
  CalendarDays,
  Check,
  ChefHat,
  ChevronRight,
  Clock,
  MessageCircle,
  Plus,
  ShoppingBasket,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, SectionHeading } from "@/components/admin/shell";
import { Avatar, Button, EmptyState, buttonStyles } from "@/components/ui";
import {
  cn,
  firstName,
  formatDateShort,
  formatDay,
  formatDeliveryLabel,
  formatINR,
  formatLongDate,
  formatMonthShort,
  formatRelative,
  formatTime,
  isTodayDelivery,
} from "@/lib/admin-format";
import { getPeriodRange, summarizeFinance } from "@/lib/finance";
import { INGREDIENT_STATUS_META, SOURCE_META } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

function sourceIcon(order: Order) {
  if (order.order_source === "whatsapp_ocr") return <MessageCircle className="h-3 w-3" aria-hidden />;
  if (order.order_source === "web_request") return <Sparkles className="h-3 w-3" aria-hidden />;
  return <Clock className="h-3 w-3" aria-hidden />;
}

function PendingCard({ order, onApprove, busy }: { order: Order; onApprove: (order: Order) => void; busy: boolean }) {
  const first = order.items_json[0];
  const rest = order.items_json.slice(1);
  const extraCount = rest.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <article className="flex h-full flex-col rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-2.5">
        <Avatar name={order.customer_name} size="sm" tone="warm" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-display text-[1.08rem] font-semibold text-ink">{order.customer_name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
            {sourceIcon(order)}
            {SOURCE_META[order.order_source].label} · {formatRelative(order.created_at)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display text-[1.12rem] font-semibold leading-snug text-ink">
            {first ? first.name : "Custom order"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {first ? `${first.variant_label} × ${first.quantity}` : "See notes"}
            {extraCount > 0 ? ` · +${extraCount} more` : ""}
          </p>
        </div>
        <p className="shrink-0 font-display text-[1.3rem] font-semibold leading-none text-ink">{formatINR(order.total_price)}</p>
      </div>

      {order.notes ? (
        <p className="mt-3 line-clamp-2 rounded-2xl bg-paper-warm px-3.5 py-2.5 text-[13px] leading-relaxed text-muted ring-1 ring-line/60">
          {order.notes}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
          <CalendarDays className="h-3.5 w-3.5 text-brand" aria-hidden />
          {formatDeliveryLabel(order.delivery_datetime)}
        </span>
        {order.customer_phone ? <span>· {order.customer_phone}</span> : null}
      </div>

      <div className="mt-auto flex items-center gap-2 pt-4">
        <Link
          href={`/admin/orders/${order.id}`}
          className={buttonStyles({ variant: "secondary", size: "md", className: "flex-1 justify-center rounded-2xl px-3 text-[13px]" })}
        >
          Details
        </Link>
        <Button className="flex-1 rounded-2xl px-3 text-[13px]" loading={busy} onClick={() => onApprove(order)}>
          {!busy ? <Check className="h-4 w-4" aria-hidden /> : null}
          {busy ? "Approving…" : "Approve"}
        </Button>
      </div>
    </article>
  );
}

function QueueRow({ order }: { order: Order }) {
  const today = isTodayDelivery(order.delivery_datetime);
  return (
    <Link
      href={`/admin/orders/${order.id}`}
      className="group grid grid-cols-[46px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3.5 transition hover:bg-paper-warm sm:gap-4 sm:px-5"
    >
      <div
        className={cn(
          "flex h-[52px] w-[46px] flex-col items-center justify-center rounded-2xl leading-none",
          today ? "bg-brand text-white shadow-[0_10px_20px_-12px_rgba(200,75,44,0.8)]" : "bg-cream text-ink",
        )}
      >
        <span className={cn("text-[9px] font-bold uppercase tracking-[0.12em]", today ? "text-white/70" : "text-faint")}>
          {formatMonthShort(order.delivery_datetime)}
        </span>
        <span className="mt-1 font-display text-[1.45rem] font-semibold">{formatDay(order.delivery_datetime)}</span>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate font-display text-[1.05rem] font-semibold leading-tight text-ink">{order.customer_name}</p>
          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", order.status === "in_progress" ? "bg-brand-soft text-brand-dark" : "bg-sage-soft text-sage")}>
            {order.status === "in_progress" ? "In progress" : "Approved"}
          </span>
        </div>
        <p className="mt-1 truncate text-xs text-muted">
          {order.items_json.map((item) => `${item.name} (${item.variant_label}) × ${item.quantity}`).join(" · ")}
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
          <Clock className="h-3 w-3 text-brand/70" aria-hidden />
          {today ? "Today" : formatDateShort(order.delivery_datetime)}, {formatTime(order.delivery_datetime)}
        </p>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3">
        <span className="text-sm font-semibold tabular-nums text-ink">{formatINR(order.total_price)}</span>
        <ChevronRight className="h-4 w-4 text-faint transition group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
      </div>
    </Link>
  );
}

export function AdminDashboard() {
  const { user, orders, ingredients, expenses, updateOrder } = useStore();
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);
  const pending = useMemo(
    () =>
      orders
        .filter((order) => order.status === "pending")
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
    [orders],
  );
  const queue = useMemo(
    () =>
      orders
        .filter((order) => order.status === "approved" || order.status === "in_progress")
        .sort((a, b) => new Date(a.delivery_datetime).getTime() - new Date(b.delivery_datetime).getTime()),
    [orders],
  );
  const stockIssues = useMemo(
    () =>
      ingredients
        .filter((item) => item.status !== "in_stock")
        .sort((a, b) => (a.status === "out" ? -1 : 1) - (b.status === "out" ? -1 : 1)),
    [ingredients],
  );
  const monthRange = useMemo(() => getPeriodRange("month", now), [now]);
  const finance = useMemo(
    () => summarizeFinance(orders, expenses, monthRange),
    [orders, expenses, monthRange],
  );

  async function handleApprove(order: Order) {
    setApprovingId(order.id);
    try {
      await updateOrder(order.id, { status: "approved" });
      const approvedOrder = { ...order, status: "approved" as const };
      toast.success(`${firstName(order.customer_name)}'s order is approved.`, {
        description: "Send the WhatsApp confirmation while it's fresh.",
        duration: 6500,
        action: {
          label: "Notify on WhatsApp",
          onClick: () => {
            window.open(buildWhatsAppUrl(approvedOrder, "approved"), "_blank", "noopener,noreferrer");
          },
        },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't approve the order. Try again.");
    } finally {
      setApprovingId(null);
    }
  }

  const monthName = monthRange.label.split(" ")[0];

  return (
    <>
      <AdminPageHeader
        title={`Welcome back, ${firstName(user?.name ?? "Uma")}.`}
        subtitle={formatLongDate(now)}
        actions={
          <>
            <Link href="/admin/orders/new?mode=ocr" className={buttonStyles({ variant: "secondary", size: "md", className: "rounded-full" })}>
              <MessageCircle className="h-4 w-4 text-sage" aria-hidden />
              <span className="hidden sm:inline">Import screenshot</span>
              <span className="sm:hidden">Screenshot</span>
            </Link>
            <Link href="/admin/orders/new" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
              <Plus className="h-4 w-4" aria-hidden />
              New order
            </Link>
          </>
        }
      />

      <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.62fr)_minmax(300px,1fr)] xl:items-start">
        <div className="min-w-0 space-y-8">
          {/* Waiting for your OK */}
          <section>
            <SectionHeading
              title="Waiting for your OK"
              count={pending.length}
              action={
                pending.length > 4 ? (
                  <Link href="/admin/orders?tab=pending" className={buttonStyles({ variant: "ghost", size: "sm", className: "rounded-full" })}>
                    All requests
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                ) : undefined
              }
            />
            {pending.length === 0 ? (
              <div className="flex items-center gap-3.5 rounded-[1.6rem] border border-line/80 bg-paper px-4 py-4 shadow-card sm:px-5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-soft text-sage">
                  <Check className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[1.15rem] font-semibold text-ink">No new requests.</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                    Website requests land here the moment a customer sends one.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2">
                {pending.slice(0, 4).map((order) => (
                  <PendingCard key={order.id} order={order} onApprove={handleApprove} busy={approvingId === order.id} />
                ))}
              </div>
            )}
          </section>

          {/* In the kitchen */}
          <section>
            <SectionHeading title="In the kitchen" count={queue.length} />
            {queue.length === 0 ? (
              <EmptyState
                icon={ChefHat}
                compact
                title="Nothing on the baking queue yet"
                description="Approve a request, or add a phone or WhatsApp order to get the calendar moving."
                action={
                  <Link href="/admin/orders/new" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
                    <Plus className="h-4 w-4" aria-hidden />
                    Add an order
                  </Link>
                }
              />
            ) : (
              <div className="overflow-hidden rounded-[1.6rem] border border-line/80 bg-paper shadow-card">
                <div className="divide-y divide-line/70">
                  {queue.slice(0, 6).map((order) => (
                    <QueueRow key={order.id} order={order} />
                  ))}
                </div>
                {queue.length > 6 ? (
                  <Link
                    href="/admin/orders?tab=upcoming"
                    className="flex items-center justify-center gap-1.5 border-t border-line/70 px-4 py-3.5 text-[13px] font-semibold text-brand transition hover:bg-brand-soft/40"
                  >
                    See {queue.length - 6} more
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                ) : null}
              </div>
            )}
          </section>
        </div>

        {/* Side column */}
        <aside className="min-w-0 space-y-5">
          {/* Stock */}
          <section className="rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[1.35rem] font-semibold leading-tight text-ink">Stock</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  {stockIssues.length === 0
                    ? "Everything is stocked."
                    : `${stockIssues.length} ${stockIssues.length === 1 ? "item needs" : "items need"} a top-up.`}
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                  stockIssues.length > 0 ? "bg-amber-soft text-amber" : "bg-sage-soft text-sage",
                )}
              >
                <Boxes className="h-5 w-5" aria-hidden />
              </span>
            </div>

            {stockIssues.length > 0 ? (
              <ul className="mt-3 divide-y divide-line/60">
                {stockIssues.slice(0, 4).map((item) => {
                  const meta = INGREDIENT_STATUS_META[item.status];
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-2.5">
                      <span className={cn("h-2 w-2 shrink-0 rounded-full", meta.dotClassName)} aria-hidden />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{item.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted">{meta.label} · {item.quantity_text}</span>
                    </li>
                  );
                })}
                {stockIssues.length > 4 ? (
                  <li className="py-2.5 text-xs text-faint">+{stockIssues.length - 4} more on the shopping list</li>
                ) : null}
              </ul>
            ) : (
              <p className="mt-4 rounded-2xl bg-sage-soft/60 px-3.5 py-3 text-[13px] leading-relaxed text-sage">
                Nothing is running low. You&apos;re ready for the next bake.
              </p>
            )}

            <Link
              href="/admin/inventory?tab=shopping"
              className={buttonStyles({ variant: "secondary", size: "md", className: "mt-4 w-full rounded-2xl" })}
            >
              <ShoppingBasket className="h-4 w-4 text-amber" aria-hidden />
              Open shopping list
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </section>

          {/* This month's money */}
          <section className="relative overflow-hidden rounded-[1.6rem] bg-espresso p-5 text-paper shadow-lift">
            <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-brand/25 blur-3xl" aria-hidden />
            <div className="relative">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-gold">Money · {monthName}</p>
                  <p className="mt-1 text-xs text-paper/45">From dispatched &amp; completed orders</p>
                </div>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/[0.07] text-gold ring-1 ring-white/10">
                  <Wallet className="h-5 w-5" aria-hidden />
                </span>
              </div>

              <p className="mt-4 font-display text-[2.5rem] font-semibold leading-none tracking-[-0.03em]">{formatINR(finance.revenue)}</p>
              <div className="mt-4 flex items-center gap-2 text-sm">
                <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", finance.estimatedProfit >= 0 ? "bg-sage/25 text-[#b6dbc3]" : "bg-[#b23c2d]/25 text-[#f3b8b0]")}>
                  <TrendingUp className="h-3.5 w-3.5" aria-hidden />
                  {formatINR(finance.estimatedProfit)} est. profit
                </span>
                <span className="text-xs text-paper/45">{finance.margin.toFixed(0)}% margin</span>
              </div>

              <div className="mt-5 space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-paper/55">
                    <span>Estimated order costs</span>
                    <span className="font-semibold text-paper/85">{formatINR(finance.estimatedOrderCosts)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#e98962]"
                      style={{ width: `${Math.min(100, finance.revenue > 0 ? (finance.estimatedOrderCosts / finance.revenue) * 100 : 0)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-paper/55">
                    <span>Expenses logged</span>
                    <span className="font-semibold text-paper/85">{formatINR(finance.loggedExpenses)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gold"
                      style={{ width: `${Math.min(100, finance.revenue > 0 ? (finance.loggedExpenses / finance.revenue) * 100 : 0)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5">
                <Link href="/admin/finances" className={buttonStyles({ variant: "secondary", size: "md", className: "flex-1 rounded-2xl border-white/15 bg-white/[0.07] text-paper shadow-none hover:border-white/25 hover:bg-white/[0.12]" })}>
                  Open money
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link href="/admin/finances?add=expense" aria-label="Add expense" className={buttonStyles({ size: "icon", className: "rounded-2xl bg-gold text-espresso hover:bg-[#e5b562]" })}>
                  <Plus className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
