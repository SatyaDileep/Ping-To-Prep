"use client";

import { useState } from "react";
import { MessageSquare, Phone } from "lucide-react";
import { Sheet } from "@/components/ui";

export function callablePhone(phone: string) {
  return phone.replace(/\D/g, "").length >= 10;
}

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

const ICON_BUTTON =
  "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line/70 bg-white/55 text-muted transition-colors hover:border-line-strong hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";

/** Phone icon that opens the dialler. Hidden when there is no usable number. */
export function OrderPhoneIcon({ name, phone }: { name: string; phone: string }) {
  if (!callablePhone(phone)) return null;
  return (
    <a href={telHref(phone)} aria-label={`Call ${name}`} title={phone} className={ICON_BUTTON}>
      <Phone className="h-3.5 w-3.5" aria-hidden />
    </a>
  );
}

/**
 * Customer note opened in a centered modal / mobile sheet so inline cards
 * never expand or distort layout.
 */
export function OrderNote({ notes, customerName }: { notes: string; customerName?: string }) {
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
        className={ICON_BUTTON}
      >
        <MessageSquare className="h-3.5 w-3.5" aria-hidden />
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
