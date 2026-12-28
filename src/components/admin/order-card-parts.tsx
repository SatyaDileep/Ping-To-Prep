"use client";

import { MessageSquare, Phone } from "lucide-react";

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
 * Customer note tucked behind a message icon.
 * Uses `display: contents` so the icon sits in the card's name row and the
 * opened note wraps onto its own full-width line below it.
 */
export function OrderNote({ notes }: { notes: string }) {
  if (!notes.trim()) return null;
  return (
    <details className="contents">
      <summary
        aria-label="Show customer note"
        title="Customer note"
        className={`${ICON_BUTTON} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
      >
        <MessageSquare className="h-3.5 w-3.5" aria-hidden />
      </summary>
      <p className="mt-1 w-full basis-full rounded-xl bg-amber-soft/45 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink ring-1 ring-line/50">
        <span className="whitespace-pre-line">{notes}</span>
      </p>
    </details>
  );
}
