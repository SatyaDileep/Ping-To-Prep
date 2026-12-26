import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { BrandMark } from "@/components/brand";
import { buttonStyles } from "@/lib/button-styles";
import { BUSINESS } from "@/lib/config";

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-cream px-5 py-12">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-soft/80 blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-amber-soft/70 blur-2xl" aria-hidden />

      <div className="relative w-full max-w-lg rounded-[2.2rem] border border-line/80 bg-paper p-7 text-center shadow-lift sm:p-10">
        <div className="flex items-center justify-center gap-2.5">
          <BrandMark className="h-10 w-10" />
          <span className="font-display text-[1.6rem] font-semibold leading-none tracking-[-0.035em] text-ink">Proof</span>
        </div>

        <p className="mt-8 font-display text-[5rem] font-semibold leading-none tracking-[-0.05em] text-brand/25" aria-hidden>
          404
        </p>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-brand">Page not found</p>
        <h1 className="mt-2 font-display text-[2rem] font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-[2.3rem]">
          This page isn&apos;t on the menu.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          The link may be old, or the page may have moved. Everything you need — today&apos;s bakes, your orders and the
          owner studio — is a tap away.
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href="/" className={buttonStyles({ size: "lg", className: "rounded-2xl sm:px-6" })}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Browse the menu
          </Link>
          <Link href="/orders" className={buttonStyles({ variant: "secondary", size: "lg", className: "rounded-2xl sm:px-6" })}>
            <Search className="h-4 w-4" aria-hidden />
            Your orders
          </Link>
        </div>

        <p className="mt-6 text-[11px] text-faint">
          {BUSINESS.name} · {BUSINESS.city}
        </p>
      </div>
    </main>
  );
}
