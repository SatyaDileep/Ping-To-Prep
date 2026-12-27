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
  PackageCheck,
  Plus,
  Quote,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/shell";
import { Button, EmptyState, StatusPill, buttonStyles } from "@/components/ui";
import {
  DELIVERY_PRIORITY_META,
  cn,
  deliveryDayKey,
  deliveryPriority,
  firstName,
  formatDayLabel,
  formatINR,
  formatLongDate,
  formatTime,
  formatRelative,
} from "@/lib/admin-format";
import { toDateInput as dateInput } from "@/lib/format";
import { INGREDIENT_STATUS_META, ORDER_FLOW } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string; icon: typeof Check }>> = {
  pending: { status: "approved", label: "Approve", icon: Check },
  approved: { status: "in_progress", label: "Start baking", icon: ChefHat },
  in_progress: { status: "dispatched", label: "Mark dispatched", icon: Send },
  dispatched: { status: "completed", label: "Mark completed", icon: PackageCheck },
};

function shiftDay(dayKey: string, days: number) {
  const [year, month, day] = dayKey.split("-").map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return dateInput(date);
}

function Pipeline({ status }: { status: OrderStatus }) {
  const currentIndex = ORDER_FLOW.indexOf(status);
  const next = NEXT_STEP[status];
  return (
    <div className="flex items-center gap-0.5" aria-hidden>
      {ORDER_FLOW.map((step, index) => {
        const reached = currentIndex >= index;
        const current = currentIndex === index;
        return (
          <span key={step} className="inline-flex items-center">
            <span
              className={cn(
                "h-2 w-2 rounded-full transition-colors duration-300",
                current
                  ? "bg-brand ring-4 ring-brand/15"
                  : reached
                    ? "bg-brand/70"
                    : "bg-line-strong",
              )}
            />
            {index < ORDER_FLOW.length - 1 ? (
              <span className={cn("h-px w-3.5", reached ? "bg-brand/50" : "bg-line-strong/70")} />
            ) : null}
          </span>
        );
      })}
      <span className="ml-2 text-[11px] font-semibold text-muted">{next ? `Next: ${next.label}` : "Done"}</span>
    </div>
  );
}

function OrderCard({
  order,
  busy,
  onAdvance,
}: {
  order: Order;
  busy: boolean;
  onAdvance: (order: Order, status: OrderStatus) => void;
}) {
  const priority = deliveryPriority(order.delivery_datetime);
  const priorityMeta = DELIVERY_PRIORITY_META[priority];
  const next = NEXT_STEP[order.status];
  const isCompleted = order.status === "completed";
  const time = formatTime(order.delivery_datetime);

  return (
    <article
      className={cn(
        "group relative animate-rise overflow-hidden rounded-[1.5rem] border border-line/80 bg-paper shadow-card transition duration-200 hover:shadow-lift",
        isCompleted && "opacity-80",
      )}
    >
      <span
        className={cn("absolute inset-y-0 left-0 w-1.5", isCompleted ? "bg-sage" : priorityMeta.barClassName)}
        aria-hidden
      />
      <div className="p-4 pl-5 sm:p-5 sm:pl-6">
        <div className="flex items-start gap-3.5">
          {/* Time block */}
          <div
            className={cn(
              "flex h-[58px] w-[64px] shrink-0 flex-col items-center justify-center rounded-2xl leading-none",
              isCompleted ? "bg-sage-soft text-sage" : priority === "later" ? "bg-cream text-ink" : priorityMeta.className,
            )}
          >
            <span className="text-[9px] font-bold uppercase tracking-[0.12em] opacity-70">Due</span>
            <span className="mt-1.5 font-display text-[1.1rem] font-semibold">{time}</span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                href={`/admin/orders/${order.id}`}
                className="truncate font-display text-[1.2rem] font-semibold leading-tight text-ink transition hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                {order.customer_name}
              </Link>
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]", priorityMeta.className)}>
                {priorityMeta.label}
              </span>
              <StatusPill status={order.status} showDot={false} className="px-2 py-0.5 text-[10px]" />
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {order.customer_phone || "No phone saved"}
              {order.notes ? " · " : ""}
              <span className="text-faint">{formatRelative(order.created_at)}</span>
            </p>
          </div>

          <p className="shrink-0 font-display text-[1.25rem] font-semibold leading-none tabular-nums text-ink">
            {formatINR(order.total_price)}
          </p>
        </div>

        {/* Items */}
        <ul className="mt-3.5 space-y-1 rounded-2xl bg-paper-warm px-3.5 py-2.5 ring-1 ring-line/60">
          {order.items_json.map((item, index) => (
            <li key={`${item.name}-${index}`} className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate text-ink">
                <span className="font-semibold">{item.name}</span>
                <span className="text-muted">
                  {" "}
                  · {item.variant_label} × {item.quantity}
                </span>
              </span>
              <span className="shrink-0 tabular-nums text-muted">{formatINR(item.unit_price * item.quantity)}</span>
            </li>
          ))}
        </ul>

        {order.notes ? (
          <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <Quote className="mt-0.5 h-3 w-3 shrink-0 text-brand/60" aria-hidden />
            <span className="line-clamp-2">{order.notes}</span>
          </p>
        ) : null}

        <div className="mt-3.5 flex flex-col gap-3 border-t border-line/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <Pipeline status={order.status} />
          <div className="flex items-center gap-2">
            {next ? (
              <Button
                size="sm"
                className="flex-1 rounded-full px-4 sm:flex-none"
                loading={busy}
                onClick={() => onAdvance(order, next.status)}
              >
                {!busy ? <next.icon className="h-3.5 w-3.5" aria-hidden /> : null}
                {next.label}
              </Button>
            ) : null}
            <Link
              href={`/admin/orders/${order.id}`}
              className={buttonStyles({ variant: "ghost", size: "sm", className: "rounded-full text-muted" })}
            >
              Open
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function AdminDashboard() {
  const { user, orders, ingredients, updateOrder } = useStore();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => dateInput(new Date()));

  const todayKey = dateInput(now);
  const tomorrowKey = shiftDay(todayKey, 1);

  const dayOrders = useMemo(() => {
    const list = orders.filter(
      (order) =>
        deliveryDayKey(order.delivery_datetime) === selectedDay &&
        order.status !== "rejected" &&
        order.status !== "cancelled",
    );
    return list.sort((a, b) => {
      const doneA = a.status === "completed" ? 1 : 0;
      const doneB = b.status === "completed" ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      return new Date(a.delivery_datetime).getTime() - new Date(b.delivery_datetime).getTime();
    });
  }, [orders, selectedDay]);

  const pendingElsewhere = useMemo(
    () =>
      orders.filter(
        (order) => order.status === "pending" && deliveryDayKey(order.delivery_datetime) !== selectedDay,
      ).length,
    [orders, selectedDay],
  );

  const stockIssues = useMemo(
    () =>
      ingredients
        .filter((item) => item.status !== "in_stock")
        .sort((a, b) => (a.status === "out" ? -1 : 1) - (b.status === "out" ? -1 : 1)),
    [ingredients],
  );

  const daySummary = useMemo(() => {
    const active = dayOrders.filter((order) => order.status !== "completed");
    const bakes = active.reduce(
      (sum, order) => sum + order.items_json.reduce((count, item) => count + item.quantity, 0),
      0,
    );
    return {
      active: active.length,
      bakes,
      nextTime: active.length > 0 ? formatTime(active[0].delivery_datetime) : null,
    };
  }, [dayOrders]);

  async function advance(order: Order, status: OrderStatus) {
    setBusyId(order.id);
    try {
      await updateOrder(order.id, { status });
      const next = { ...order, status };
      const kind =
        status === "approved"
          ? "approved"
          : status === "in_progress"
            ? "in_progress"
            : status === "dispatched"
              ? "dispatched"
              : "completed";
      const message =
        status === "approved"
          ? `${firstName(order.customer_name)}'s order is approved.`
          : status === "in_progress"
            ? `Started baking ${firstName(order.customer_name)}'s order.`
            : status === "dispatched"
              ? `${firstName(order.customer_name)}'s order is on the way.`
              : `${firstName(order.customer_name)}'s order is complete.`;
      toast.success(message, {
        description: "Send the WhatsApp update while it's fresh.",
        duration: 6500,
        action: {
          label: "Notify on WhatsApp",
          onClick: () => {
            window.open(buildWhatsAppUrl(next, kind), "_blank", "noopener,noreferrer");
          },
        },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the order. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  const dayLabel = formatDayLabel(selectedDay);

  return (
    <>
      <AdminPageHeader
        eyebrow="Owner studio"
        title={`Hello, ${firstName(user?.name ?? "Uma")}.`}
        subtitle={`${formatLongDate(now)} · Let's see what needs baking.`}
        actions={
          <Link
            href={`/admin/orders/new?date=${selectedDay}`}
            className={buttonStyles({ size: "md", className: "rounded-full px-5" })}
          >
            <Plus className="h-4 w-4" aria-hidden />
            New order
          </Link>
        }
      />

      {/* Day picker */}
      <section className="mt-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: todayKey, label: "Today" },
              { key: tomorrowKey, label: "Tomorrow" },
            ].map((chip) => {
              const active = selectedDay === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setSelectedDay(chip.key)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    active
                      ? "border-espresso bg-espresso text-paper shadow-[0_8px_18px_-10px_rgba(34,27,22,0.6)]"
                      : "border-line bg-paper text-muted hover:border-line-strong hover:text-ink",
                  )}
                >
                  {chip.label === "Today" ? (
                    <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-[#f08a72]" : "bg-[#c44a38]")} aria-hidden />
                  ) : (
                    <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-gold" : "bg-[#d6962f]")} aria-hidden />
                  )}
                  {chip.label}
                </button>
              );
            })}

            <label className="relative inline-flex h-10 items-center gap-2 rounded-full border border-line bg-paper pl-3.5 pr-2 text-[13px] font-semibold text-muted transition focus-within:border-brand/55 focus-within:ring-4 focus-within:ring-brand/10 hover:border-line-strong hover:text-ink">
              <CalendarDays className="h-4 w-4 text-brand" aria-hidden />
              <span className="sr-only">Pick a delivery date</span>
              <input
                type="date"
                value={selectedDay}
                onChange={(event) => {
                  if (event.target.value) setSelectedDay(event.target.value);
                }}
                className="h-9 max-w-[132px] bg-transparent text-[13px] font-semibold text-ink outline-none"
              />
            </label>
          </div>

          <p className="text-[13px] text-muted">
            <span className="font-display text-[1.35rem] font-semibold text-ink">{dayOrders.length}</span>{" "}
            {dayOrders.length === 1 ? "order" : "orders"} for{" "}
            <span className="font-semibold text-ink">{dayLabel.toLowerCase()}</span> ·{" "}
            <span className="font-semibold text-ink">{daySummary.bakes}</span>{" "}
            {daySummary.bakes === 1 ? "bake" : "bakes"}
            {daySummary.nextTime ? ` · first due ${daySummary.nextTime}` : ""}
          </p>
        </div>
      </section>

      {pendingElsewhere > 0 ? (
        <Link
          href="/admin/orders?tab=pending"
          className="mt-4 flex animate-rise items-center justify-between gap-3 rounded-2xl border border-[#f0d9a9] bg-[#fbf3e3] px-4 py-3 text-[13px] text-[#745213] transition hover:bg-[#f8edd7]"
        >
          <span>
            <span className="font-semibold">
              {pendingElsewhere} {pendingElsewhere === 1 ? "request needs" : "requests need"} approval
            </span>{" "}
            on other days.
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
            Review
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </span>
        </Link>
      ) : null}

      {/* Orders for the selected day */}
      <div className="mt-5">
        {dayOrders.length === 0 ? (
          <EmptyState
            icon={ChefHat}
            title={`Nothing to bake for ${dayLabel.toLowerCase()}.`}
            description="Create an order for this day, or pick another date above to see what is coming next."
            action={
              <Link
                href={`/admin/orders/new?date=${selectedDay}`}
                className={buttonStyles({ size: "md", className: "rounded-full px-5" })}
              >
                <Plus className="h-4 w-4" aria-hidden />
                Add an order
              </Link>
            }
          />
        ) : (
          <div className="space-y-3.5">
            {dayOrders.map((order, index) => (
              <div key={order.id} style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}>
                <OrderCard order={order} busy={busyId === order.id} onAdvance={advance} />
              </div>
            ))}
          </div>
        )}
      </div>

      {stockIssues.length > 0 ? (
        <Link
          href="/admin/inventory?tab=shopping"
          className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-line/80 bg-paper px-4 py-3 text-[13px] shadow-card transition hover:border-line-strong"
        >
          <Boxes className="h-4 w-4 shrink-0 text-amber" aria-hidden />
          <span className="font-semibold text-ink">
            {stockIssues.length} {stockIssues.length === 1 ? "stock item needs" : "stock items need"} a top-up:
          </span>
          <span className="min-w-0 flex-1 truncate text-muted">
            {stockIssues
              .slice(0, 3)
              .map((item) => `${item.name} (${INGREDIENT_STATUS_META[item.status].label.toLowerCase()})`)
              .join(" · ")}
            {stockIssues.length > 3 ? ` · +${stockIssues.length - 3} more` : ""}
          </span>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 font-semibold text-brand">
            Shopping list
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </span>
        </Link>
      ) : null}

      {/* Context hint for the selected day */}
      {dayOrders.length > 0 ? (
        <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-faint">
          <span className="h-1.5 w-1.5 rounded-full bg-[#c44a38]" aria-hidden /> Today is high priority
          <span className="mx-1">·</span>
          <span className="h-1.5 w-1.5 rounded-full bg-[#d6962f]" aria-hidden /> Tomorrow is amber
        </p>
      ) : null}
    </>
  );
}
