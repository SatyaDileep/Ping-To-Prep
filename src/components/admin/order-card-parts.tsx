"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChefHat,
  ChevronRight,
  Clock,
  MapPin,
  MoreVertical,
  PackageCheck,
  Phone,
  ReceiptText,
  Send,
  StickyNote,
  XCircle,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/admin/whatsapp-button";
import { Avatar, Button, Sheet, StatusPill, buttonStyles } from "@/components/ui";
import { DELIVERY_PRIORITY_META, deliveryPriority, formatTime } from "@/lib/admin-format";
import { cn, formatDeliveryLabel, formatINR } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import { buildWhatsAppUrl, defaultMessageKind, type WhatsAppMessageKind } from "@/lib/whatsapp";

export const NEXT_ORDER_STEP: Partial<
  Record<OrderStatus, { status: OrderStatus; label: string; icon: typeof Check }>
> = {
  pending: { status: "approved", label: "Confirm", icon: Check },
  approved: { status: "in_progress", label: "Start baking", icon: ChefHat },
  in_progress: { status: "dispatched", label: "Dispatch", icon: Send },
  dispatched: { status: "completed", label: "Complete", icon: PackageCheck },
};

export const ORDER_WA_KIND: Partial<Record<OrderStatus, WhatsAppMessageKind>> = {
  approved: "approved",
  in_progress: "in_progress",
  dispatched: "dispatched",
  completed: "completed",
};

export function callablePhone(phone: string) {
  return phone.replace(/\D/g, "").length >= 10;
}

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export const ORDER_ICON_BUTTON =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line/70 bg-white/70 text-muted transition-colors hover:border-line-strong hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";

/** Phone icon that opens the dialler. Hidden when there is no usable number. */
export function OrderPhoneIcon({ name, phone, className }: { name: string; phone: string; className?: string }) {
  if (!callablePhone(phone)) return null;
  return (
    <a href={telHref(phone)} aria-label={`Call ${name}`} title={phone} className={cn(ORDER_ICON_BUTTON, className)}>
      <Phone className="h-3.5 w-3.5" aria-hidden />
    </a>
  );
}

/** Icon-only WhatsApp shortcut without redundant "WA" text. */
export function OrderWhatsAppIcon({
  order,
  kind,
  className,
}: {
  order: Order;
  kind?: WhatsAppMessageKind;
  className?: string;
}) {
  if (!callablePhone(order.customer_phone)) return null;
  const resolvedKind = kind ?? defaultMessageKind(order.status);
  return (
    <a
      href={buildWhatsAppUrl(order, resolvedKind)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Message ${order.customer_name} on WhatsApp`}
      title="Message on WhatsApp"
      className={cn(
        ORDER_ICON_BUTTON,
        "border-[#25D366]/30 bg-[#e7f8ee] text-[#15803d] hover:border-[#25D366]/60 hover:bg-[#d7f3e2] hover:text-[#116530]",
        className,
      )}
    >
      <WhatsAppIcon className="h-3.5 w-3.5" />
    </a>
  );
}

/**
 * Customer note opened in a centered modal / mobile sheet so inline cards
 * never expand or distort layout.
 */
export function OrderNote({
  notes,
  customerName,
  className,
}: {
  notes: string;
  customerName?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const trimmed = notes.trim();
  if (!trimmed) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Show customer note"
        title="Customer note"
        className={cn(ORDER_ICON_BUTTON, "text-amber hover:text-ink", className)}
      >
        <StickyNote className="h-3.5 w-3.5" aria-hidden />
      </button>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        eyebrow="Customer note"
        title={customerName ? customerName : "Order note"}
      >
        <div className="rounded-2xl bg-amber-soft/50 px-4 py-3.5 text-[14px] leading-relaxed text-ink ring-1 ring-line/60">
          <p className="whitespace-pre-line">{trimmed}</p>
        </div>
      </Sheet>
    </>
  );
}

/**
 * 3-dot order actions menu rendered in a clean modal/sheet for mobile ease:
 * - Send status update (WhatsApp)
 * - Request address / live location (WhatsApp)
 * - Request payment screenshot (WhatsApp)
 * - Cancel order
 */
export function OrderActionsMenu({
  order,
  onCancel,
  cancelling = false,
  className,
}: {
  order: Order;
  onCancel?: () => void;
  cancelling?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const canCancel =
    Boolean(onCancel) &&
    order.status !== "completed" &&
    order.status !== "cancelled" &&
    order.status !== "rejected";
  const hasPhone = callablePhone(order.customer_phone);

  const statusKind = defaultMessageKind(order.status);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`More actions for ${order.customer_name}`}
        title="More actions"
        className={cn(ORDER_ICON_BUTTON, className)}
      >
        <MoreVertical className="h-3.5 w-3.5" aria-hidden />
      </button>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        eyebrow="Quick actions"
        title={order.customer_name}
      >
        <div className="space-y-2">
          {hasPhone ? (
            <>
              <a
                href={buildWhatsAppUrl(order, statusKind)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white/75 px-4 py-3 text-sm font-semibold text-ink transition hover:bg-cream"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e7f8ee] text-[#15803d]">
                  <Send className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="leading-tight">Send status update</p>
                  <p className="mt-0.5 text-xs font-normal text-muted">Open WhatsApp with current order update</p>
                </div>
              </a>

              <a
                href={buildWhatsAppUrl(order, "address_request")}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white/75 px-4 py-3 text-sm font-semibold text-ink transition hover:bg-cream"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky/70 text-[#275478]">
                  <MapPin className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="leading-tight">Request address location</p>
                  <p className="mt-0.5 text-xs font-normal text-muted">Ask for delivery address or live pin</p>
                </div>
              </a>

              <a
                href={buildWhatsAppUrl(order, "payment_screenshot")}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white/75 px-4 py-3 text-sm font-semibold text-ink transition hover:bg-cream"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber">
                  <ReceiptText className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="leading-tight">Request payment screenshot</p>
                  <p className="mt-0.5 text-xs font-normal text-muted">Ask customer to share payment proof</p>
                </div>
              </a>
            </>
          ) : (
            <p className="rounded-2xl bg-cream px-4 py-3 text-xs text-muted">
              Add a valid phone number on this order to enable WhatsApp quick actions.
            </p>
          )}

          {canCancel ? (
            <button
              type="button"
              disabled={cancelling}
              onClick={() => {
                setOpen(false);
                onCancel?.();
              }}
              className="flex w-full items-center gap-3 rounded-2xl border border-[#f0c9c3] bg-[#fbe4e1]/70 px-4 py-3 text-left text-sm font-semibold text-[#8f3427] transition hover:bg-[#fbe4e1] disabled:opacity-50"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 text-[#8f3427]">
                <XCircle className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="leading-tight">{cancelling ? "Cancelling…" : "Cancel order"}</p>
                <p className="mt-0.5 text-xs font-normal text-[#8f3427]/80">Mark this order as cancelled</p>
              </div>
            </button>
          ) : null}
        </div>
      </Sheet>
    </>
  );
}

/**
 * Shared order card used across both Today and Orders views so layout,
 * spacing, icons, and quick actions stay consistent everywhere.
 */
export function OrderCard({
  order,
  busy = false,
  variant = "today",
  onAdvance,
}: {
  order: Order;
  busy?: boolean;
  variant?: "today" | "orders";
  onAdvance: (order: Order, status: OrderStatus) => void;
}) {
  const priority = deliveryPriority(order.delivery_datetime);
  const priorityMeta = DELIVERY_PRIORITY_META[priority];
  const next = NEXT_ORDER_STEP[order.status];
  const isCompleted = order.status === "completed";
  const isClosed = order.status === "cancelled" || order.status === "rejected";
  const isToday = variant === "today";
  const whenLabel = isToday ? formatTime(order.delivery_datetime) : formatDeliveryLabel(order.delivery_datetime);
  const priceLabel = order.status === "pending" && order.total_price === 0 ? "TBD" : formatINR(order.total_price);

  return (
    <article
      className={cn(
        "overflow-hidden rounded-[1.5rem] glass-card transition-shadow duration-200 hover:shadow-lift",
        (isCompleted || isClosed) && "opacity-75",
      )}
    >
      <div className={isToday ? "p-4 sm:p-5" : "p-3.5 sm:p-4"}>
        {/* Top row: Status + time/date + quick icons */}
        <div className="flex flex-nowrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <StatusPill status={order.status} className="shrink-0" />
            <span
              className={cn(
                "inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums",
                isCompleted || isClosed || priority === "later" ? "bg-cream text-muted" : priorityMeta.className,
              )}
            >
              <Clock className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden />
              <span className="truncate">{whenLabel}</span>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <OrderPhoneIcon name={order.customer_name} phone={order.customer_phone} />
            <OrderWhatsAppIcon order={order} kind={ORDER_WA_KIND[order.status]} />
            <OrderActionsMenu
              order={order}
              cancelling={busy}
              onCancel={() => onAdvance(order, "cancelled")}
            />
          </div>
        </div>

        {/* Name row */}
        <div className={cn("flex items-center gap-3", isToday ? "mt-3.5" : "mt-3")}>
          <Avatar name={order.customer_name} size="md" tone={order.status === "pending" ? "warm" : "sage"} />
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <Link
              href={`/admin/orders/${order.id}`}
              className="truncate font-display text-[1.2rem] font-semibold leading-tight text-ink transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:text-[1.25rem]"
            >
              {order.customer_name}
            </Link>
            <OrderNote notes={order.notes} customerName={order.customer_name} />
          </div>
          <p className="shrink-0 font-display text-[1.25rem] font-semibold leading-none tabular-nums text-ink sm:text-[1.3rem]">
            {priceLabel}
          </p>
        </div>

        {/* Items list */}
        {order.items_json.length > 0 ? (
          isToday ? (
            <ul className="mt-3 space-y-1.5 rounded-2xl bg-white/45 px-3.5 py-2.5 text-[13px] text-ink ring-1 ring-line/60">
              {order.items_json.map((item, index) => (
                <li key={`${item.name}-${index}`} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    <span className="font-semibold">{item.name}</span>
                    <span className="text-muted"> · {item.variant_label}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-muted">× {item.quantity}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 truncate rounded-xl bg-white/45 px-3 py-2 text-[12.5px] text-ink ring-1 ring-line/60">
              {order.items_json.map((item) => `${item.quantity}× ${item.name}`).join(" · ")}
            </p>
          )
        ) : order.notes ? (
          <p className="mt-2.5 line-clamp-2 rounded-2xl bg-amber-soft/50 px-3.5 py-2 text-[13px] leading-relaxed text-ink">
            {order.notes}
          </p>
        ) : null}

        {/* Action row */}
        <div className={cn("flex items-center gap-2 border-t border-line/70", isToday ? "mt-4 pt-3.5" : "mt-3 pt-2.5")}>
          {next ? (
            <Button
              size={isToday ? "md" : "sm"}
              className={cn("rounded-full", isToday ? "flex-1 sm:flex-none sm:px-5" : "px-4")}
              loading={busy}
              onClick={() => onAdvance(order, next.status)}
            >
              {!busy ? <next.icon className="h-3.5 w-3.5" aria-hidden /> : null}
              {next.label}
            </Button>
          ) : null}
          <Link
            href={`/admin/orders/${order.id}`}
            aria-label="Open order"
            className={buttonStyles({
              variant: "secondary",
              size: "iconSm",
              className: "ml-auto h-8 w-8 rounded-full text-muted",
            })}
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
