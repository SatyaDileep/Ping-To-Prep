"use client";

import { MessageSquare, Phone } from "lucide-react";

export function callablePhone(phone: string) {
  return phone.replace(/\D/g, "").length >= 10;
}

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** Phone icon that opens the dialler. Hidden when there is no usable number. */
export function OrderPhoneIcon({ name, phone }: { name: string; phone: string }) {
  if (!callablePhone(phone)) return null;
  return (
    <a
      href={telHref(phone)}
      aria-label={`Call ${name}`}
      title={phone}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full glass-chip text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <Phone className="h-3.5 w-3.5" aria-hidden />
    </a>
  );
}

/** Customer note tucked behind a message icon button. */
export function OrderNote({ notes }: { notes: string }) {
  if (!notes.trim()) return null;
  return (
    <details className="mt-1.5">
      <summary
        aria-label="Show customer note"
        title="Customer note"
        className="inline-flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full glass-chip text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [&::-webkit-details-marker]:hidden"
      >
        <MessageSquare className="h-3.5 w-3.5" aria-hidden />
      </summary>
      <p className="mt-2 flex items-start gap-2 rounded-2xl bg-amber-soft/45 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink ring-1 ring-line/50">
        <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand/70" aria-hidden />
        <span className="whitespace-pre-line">{notes}</span>
      </p>
    </details>
  );
}
