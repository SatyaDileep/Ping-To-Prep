"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChefHat,
  ChevronRight,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { OrderCard } from "@/components/admin/order-card-parts";
import { AdminPageHeader } from "@/components/admin/shell";
import { EmptyState, buttonStyles } from "@/components/ui";
import {
  cn,
  deliveryDayKey,
  firstName,
  formatDayLabel,
  formatLongDate,
} from "@/lib/admin-format";
import { toDateInput as dateInput } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

function shiftDay(dayKey: string, days: number) {
  const [year, month, day] = dayKey.split("-").map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return dateInput(date);
}

export function AdminDashboard() {
  const { user, orders, updateOrder } = useStore();
  const searchParams = useSearchParams();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => {
    const dateParam = searchParams.get("date");
    return dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : dateInput(now);
  });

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
          ? `${firstName(order.customer_name)}'s order approved.`
          : status === "in_progress"
            ? `Baking ${firstName(order.customer_name)}'s order.`
            : status === "dispatched"
              ? `${firstName(order.customer_name)}'s order dispatched.`
              : `${firstName(order.customer_name)}'s order completed.`;
      toast.success(message, {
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
        title={`Hello, ${firstName(user?.name ?? "Uma")}.`}
        subtitle={formatLongDate(now)}
      />

      {/* Day picker */}
      <section className="mt-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="glass-nav flex w-full min-w-0 items-center justify-between gap-0.5 rounded-full p-1.5 sm:w-fit sm:justify-start sm:gap-1">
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
                    "inline-flex h-9 items-center rounded-full px-3 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:px-4",
                    active ? "bg-espresso text-paper" : "text-muted hover:bg-cream hover:text-ink",
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
            <label className="inline-flex h-9 min-w-0 cursor-pointer items-center gap-1.5 rounded-full px-1.5 text-[13px] font-semibold text-muted transition hover:bg-cream hover:text-ink focus-within:ring-2 focus-within:ring-brand/40 sm:px-3">
              <CalendarDays className="h-4 w-4 shrink-0 text-brand" aria-hidden />
              <span className="sr-only">Pick a delivery date</span>
              <input
                type="date"
                min={todayKey}
                value={selectedDay}
                onChange={(event) => {
                  const next = event.target.value;
                  if (!next) return;
                  if (next < todayKey) {
                    setSelectedDay(todayKey);
                    toast.error("Choose today or an upcoming date.");
                    return;
                  }
                  setSelectedDay(next);
                }}
                className="w-[88px] appearance-none bg-transparent text-[13px] font-semibold text-ink outline-none sm:w-[108px] [&::-webkit-calendar-picker-indicator]:hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => setSelectedDay(shiftDay(selectedDay, 1))}
              aria-label="Next day"
              className="inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:w-9"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </section>

      {/* Orders for the selected day */}
      <div className="mt-5">
        {dayOrders.length === 0 ? (
          <EmptyState
            icon={ChefHat}
            illustration={{ src: "/images/ui/empty-kitchen.webp", alt: "Wooden rolling pin, whisk, and cocoa bowl" }}
            title={`Nothing for ${dayLabel.toLowerCase()}.`}
            action={
              <Link
                href={`/admin/orders/new?date=${selectedDay}`}
                className={buttonStyles({ size: "md", className: "rounded-full px-5" })}
              >
                <Plus className="h-4 w-4" aria-hidden />
                New order
              </Link>
            }
          />
        ) : (
          <div className="space-y-3.5">
            {dayOrders.map((order) => (
              <OrderCard key={order.id} order={order} busy={busyId === order.id} onAdvance={advance} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
