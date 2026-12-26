"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  MessageCircle,
  Quote,
  Sparkles,
} from "lucide-react";
import { PublicHeader } from "@/components/shop/chrome";
import { GoogleIcon } from "@/components/shop/chrome";
import { Avatar, EmptyState, Skeleton, StatusPill, buttonStyles } from "@/components/ui";
import { cn, formatDeliveryLabel, formatINR, formatRelative, pluralize, shortOrderId } from "@/lib/format";
import { ACTIVE_STATUSES, ORDER_FLOW, ORDER_STATUS_META } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";

type OrderFilter = "active" | "past";

const STEP_LABELS = ["Requested", "Approved", "Baking", "On the way", "Delivered"];

function statusCopy(order: Order) {
  switch (order.status) {
    case "pending":
      return "Waiting for Uma to review your request. She usually replies within a few hours.";
    case "approved":
      return "Confirmed and on the baking schedule. Uma will message you on WhatsApp before delivery.";
    case "in_progress":
      return "Your bake is in the kitchen now. The next update will arrive on WhatsApp.";
    case "dispatched":
      return "Out for delivery or ready for pickup — check WhatsApp for the exact details.";
    case "completed":
      return "Delivered and wrapped up. We hope every bite was worth it.";
    default:
      return "";
  }
}

function OrderProgress({ order }: { order: Order }) {
  if (!ORDER_FLOW.includes(order.status)) {
    const cancelled = order.status === "cancelled";
    return (
      <div
        className={cn(
          "mt-4 rounded-2xl px-4 py-3 text-[13px] leading-relaxed",
          cancelled ? "bg-[#f0ebe5] text-muted" : "bg-[#fbe4e1] text-[#8f3427]",
        )}
      >
        <span className="font-semibold">{ORDER_STATUS_META[order.status].label}.</span>{" "}
        {cancelled
          ? "This order was cancelled. If plans changed, Uma would love to bake for you another day."
          : "Uma couldn't take this order this time. You can send a fresh request for another date."}
      </div>
    );
  }

  const currentIndex = ORDER_FLOW.indexOf(order.status as OrderStatus);
  return (
    <div className="mt-5">
      <div className="flex items-start">
        {STEP_LABELS.map((label, index) => {
          const reached = index <= currentIndex;
          const active = index === currentIndex;
          const isFinal = index === STEP_LABELS.length - 1;
          return (
            <div key={label} className="relative flex flex-1 flex-col items-center text-center">
              {index < STEP_LABELS.length - 1 ? (
                <span
                  className={cn(
                    "absolute left-[calc(50%+15px)] right-[calc(-50%+15px)] top-[11px] h-[2px] rounded-full transition-colors",
                    index < currentIndex ? "bg-sage" : "bg-line-strong/70",
                  )}
                  aria-hidden
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 inline-flex h-[24px] w-[24px] items-center justify-center rounded-full border-2 transition-all",
                  reached && (active && !isFinal ? "border-brand bg-brand text-white" : "border-sage bg-sage text-white"),
                  !reached && "border-line-strong bg-paper text-transparent",
                )}
                aria-hidden
              >
                {reached && (active && !isFinal ? (
                  <span className="h-2 w-2 rounded-full bg-white" />
                ) : (
                  <Check className="h-3 w-3" strokeWidth={3} />
                ))}
              </span>
              <span
                className={cn(
                  "mt-2 max-w-[72px] text-[10.5px] font-semibold leading-tight sm:max-w-none sm:text-[11.5px]",
                  active ? "text-ink" : reached ? "text-sage" : "text-faint",
                )}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-paper-warm px-3.5 py-2.5 text-[13px] leading-relaxed text-muted ring-1 ring-line/60">
        {order.status === "pending" ? (
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" aria-hidden />
        ) : (
          <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" aria-hidden />
        )}
        {statusCopy(order)}
      </p>
    </div>
  );
}

function CustomerOrderCard({ order, imageFor }: { order: Order; imageFor: (menuItemId: string | null) => string | null }) {
  return (
    <article className="animate-rise rounded-[1.75rem] border border-line/80 bg-paper p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <StatusPill status={order.status} />
          <span className="text-xs font-semibold text-faint">#{shortOrderId(order.id)}</span>
        </div>
        <span className="text-xs text-faint">Requested {formatRelative(order.created_at)}</span>
      </div>

      <div className="mt-4 space-y-3">
        {order.items_json.map((item, index) => {
          const image = imageFor(item.menu_item_id);
          return (
            <div key={`${item.menu_item_id ?? item.name}-${index}`} className="flex items-center gap-3.5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-cream-deep">
                {image ? (
                  <Image src={image} alt="" fill sizes="56px" className="object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center font-display text-xl text-brand/50">
                    {item.name.charAt(0)}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[1.08rem] font-semibold leading-snug text-ink">{item.name}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {item.variant_label} · Qty {item.quantity}
                </p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                {formatINR(item.unit_price * item.quantity)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-2.5 rounded-2xl bg-cream/70 p-3.5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper text-brand shadow-sm">
            <CalendarDays className="h-4 w-4" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">Preferred delivery</p>
            <p className="mt-1 text-sm font-semibold text-ink">{formatDeliveryLabel(order.delivery_datetime)}</p>
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-line/70 pt-2.5 sm:block sm:border-0 sm:pt-0 sm:text-right">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">Estimated total</span>
          <p className="font-display text-[1.45rem] font-semibold leading-none text-ink sm:mt-1">
            {formatINR(order.total_price)}
          </p>
        </div>
      </div>

      {order.notes ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-line/70 px-3.5 py-3 text-[13px] leading-relaxed text-muted">
          <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand/70" aria-hidden />
          <p>{order.notes}</p>
        </div>
      ) : null}

      <OrderProgress order={order} />
    </article>
  );
}

export function OrdersView() {
  const { mode, ready, authLoading, user, orders, menu } = useStore();
  const [filter, setFilter] = useState<OrderFilter>("active");

  // Arriving here from the checkout sheet should always start at the top of the page.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const imageByMenuId = useMemo(() => {
    const map = new Map<string, string | null>();
    menu.forEach((item) => map.set(item.id, item.image_url));
    return map;
  }, [menu]);

  const sorted = useMemo(
    () => [...orders].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [orders],
  );
  const activeOrders = sorted.filter((order) => ACTIVE_STATUSES.includes(order.status));
  const pastOrders = sorted.filter((order) => !ACTIVE_STATUSES.includes(order.status));
  const shown = filter === "active" ? activeOrders : pastOrders;

  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-4 pb-10 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">Your orders</p>
            <h1 className="mt-2.5 font-display text-[2.2rem] font-semibold leading-[1.03] text-ink sm:text-[2.75rem]">
              Every bake, in one calm place.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-[15px]">
              Follow each request from the first tap to the WhatsApp confirmation — no scrolling back through chats.
            </p>
          </div>
          {user ? (
            <Link href="/" className={buttonStyles({ variant: "secondary", size: "md", className: "shrink-0 self-start rounded-full sm:self-auto" })}>
              <Sparkles className="h-4 w-4 text-brand" aria-hidden />
              Order something new
            </Link>
          ) : null}
        </div>

        {authLoading || !ready ? (
          <div className="mt-8 space-y-4">
            <Skeleton className="h-11 w-56 rounded-full" />
            <Skeleton className="h-72 w-full rounded-[1.75rem]" />
            <Skeleton className="h-72 w-full rounded-[1.75rem]" />
          </div>
        ) : !user ? (
          <div className="relative mt-8 overflow-hidden rounded-[2rem] border border-line/80 bg-paper p-6 shadow-card sm:p-10">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-soft" aria-hidden />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-sage-soft" aria-hidden />
            <div className="relative max-w-lg">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-espresso text-gold">
                <ClipboardList className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="mt-5 font-display text-[1.8rem] font-semibold leading-tight text-ink sm:text-[2rem]">
                Sign in to see your orders.
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-[15px]">
                Your requests and their live status live here — private to you and the bakery. Use the same Google
                account you used to send your request.
              </p>
              <Link
                href="/login?next=/orders"
                className={buttonStyles({ variant: "dark", size: "lg", className: "mt-6 rounded-full px-6" })}
              >
                <GoogleIcon />
                Sign in to view orders
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <p className="mt-3 text-xs text-muted">
                {mode === "demo" ? "Sign in to see status updates and your order history." : "We only use your name, email and photo."}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 bg-paper/70 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar name={user.name} src={user.avatar_url} size="sm" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>
              <span className="text-xs font-medium text-muted">
                {pluralize(activeOrders.length, "active request")} · {pluralize(pastOrders.length, "past order")}
              </span>
            </div>

            <div className="mt-6 flex items-center gap-1.5 border-b border-line/80 pb-px" role="tablist" aria-label="Order filters">
              {(
                [
                  { id: "active" as const, label: "Active", count: activeOrders.length },
                  { id: "past" as const, label: "Past orders", count: pastOrders.length },
                ]
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={cn(
                      "relative inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                      active ? "text-ink" : "text-muted hover:text-ink",
                    )}
                  >
                    {tab.label}
                    <span
                      className={cn(
                        "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold",
                        active ? "bg-espresso text-paper" : "bg-cream-deep text-muted",
                      )}
                    >
                      {tab.count}
                    </span>
                    {active ? <span className="absolute inset-x-3 -bottom-px h-[2.5px] rounded-full bg-brand" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>

            {shown.length === 0 ? (
              filter === "active" ? (
                <EmptyState
                  icon={Sparkles}
                  className="mt-6"
                  title="No active requests right now"
                  description="When you send an order request from the menu, it will appear here so you can follow every step."
                  action={
                    <Link href="/" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
                      Browse the menu
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  }
                />
              ) : (
                <EmptyState
                  icon={ClipboardList}
                  className="mt-6"
                  title="No past orders yet"
                  description="Once an order is delivered, it will settle here with its full history."
                />
              )
            ) : (
              <div className="mt-5 space-y-4">
                {shown.map((order) => (
                  <CustomerOrderCard
                    key={order.id}
                    order={order}
                    imageFor={(menuItemId) => (menuItemId ? imageByMenuId.get(menuItemId) ?? null : null)}
                  />
                ))}
              </div>
            )}

            <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-faint">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden />
              Order updates are also sent to your WhatsApp number.
            </p>
          </>
        )}
      </main>
    </>
  );
}
