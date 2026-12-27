import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, WifiOff } from "lucide-react";
import { RetryButton } from "@/components/offline-actions";
import { BrandMark } from "@/components/brand";
import { BUSINESS } from "@/lib/config";
import { buttonStyles } from "@/lib/button-styles";

export const metadata: Metadata = {
  title: "You're offline",
  description: "Reconnect to keep browsing fresh bakes and managing orders.",
};

export default function OfflinePage() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-cream px-5 py-12">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-soft/80 blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-sage-soft/80 blur-2xl" aria-hidden />

      <div className="relative w-full max-w-md rounded-[2.2rem] border border-line/80 bg-paper p-7 text-center shadow-lift sm:p-9">
        <div className="flex items-center justify-center gap-2.5">
          <BrandMark className="h-10 w-10" />
          <span className="font-display text-[1.6rem] font-semibold leading-none tracking-[-0.035em] text-ink">{BUSINESS.name}</span>
        </div>

        <span className="mx-auto mt-7 inline-flex h-16 w-16 items-center justify-center rounded-[1.4rem] bg-brand-soft text-brand">
          <WifiOff className="h-7 w-7" aria-hidden />
        </span>

        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-brand">No connection</p>
        <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
          The oven&apos;s still warm. The internet just stepped out.
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted">
          You&apos;re offline right now. Your bag and any pages you&apos;ve already opened are saved on this device.
          Reconnect to send an order request or manage {BUSINESS.name}.
        </p>

        <div className="mt-7 flex flex-col gap-2.5">
          <RetryButton />
          <Link href="/" className={buttonStyles({ variant: "secondary", size: "lg", className: "w-full rounded-2xl" })}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to the storefront
          </Link>
        </div>

        <p className="mt-5 text-[11px] leading-relaxed text-faint">
          {BUSINESS.name} · {BUSINESS.city}
        </p>
      </div>
    </main>
  );
}
