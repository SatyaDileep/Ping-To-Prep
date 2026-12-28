"use client";

import { useState } from "react";
import { MapPin, MoreVertical, Phone, ReceiptText, Send, StickyNote, XCircle } from "lucide-react";
import { WhatsAppIcon } from "@/components/admin/whatsapp-button";
import { Sheet } from "@/components/ui";
import { cn } from "@/lib/format";
import type { Order } from "@/lib/types";
import { buildWhatsAppUrl, defaultMessageKind, type WhatsAppMessageKind } from "@/lib/whatsapp";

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
