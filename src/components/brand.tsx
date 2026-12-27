import { BUSINESS } from "@/lib/config";
import { cn } from "@/lib/format";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9 shrink-0", className)} role="img" aria-label={BUSINESS.name}>
      <rect width="40" height="40" rx="12" fill="#C84B2C" />
      <path
        d="M13.2 10.8v10.4c0 4.3 2.9 7.2 6.8 7.2s6.8-2.9 6.8-7.2V10.8"
        fill="none"
        stroke="#FFFDF9"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="29.6" cy="29.2" r="2.2" fill="#D7A349" />
    </svg>
  );
}

export function ProofLockup({
  className,
  markClassName,
  wordClassName,
  tone = "ink",
}: {
  className?: string;
  markClassName?: string;
  wordClassName?: string;
  tone?: "ink" | "paper";
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark className={markClassName} />
      <span
        className={cn(
          "font-display text-[1.35rem] font-semibold leading-none tracking-[-0.035em]",
          tone === "paper" ? "text-paper" : "text-ink",
          wordClassName,
        )}
      >
        {BUSINESS.name}
      </span>
    </span>
  );
}

export function BakeryMark({
  className,
  tone = "brand",
}: {
  className?: string;
  tone?: "brand" | "paper" | "dark";
}) {
  const tones = {
    brand: "bg-brand text-white",
    paper: "bg-paper text-brand ring-1 ring-line",
    dark: "bg-espresso text-paper",
  };
  return (
    <span
      className={cn(
        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-[1.25rem] font-semibold leading-none",
        tones[tone],
        className,
      )}
      aria-hidden
    >
      {BUSINESS.name.charAt(0)}
    </span>
  );
}

export function BusinessName({ className, tone = "ink" }: { className?: string; tone?: "ink" | "paper" }) {
  return (
    <span className={cn("flex flex-col leading-none", className)}>
      <span
        className={cn(
          "font-display text-[1.15rem] font-semibold tracking-[-0.025em] sm:text-[1.25rem]",
          tone === "paper" ? "text-paper" : "text-ink",
        )}
      >
        {BUSINESS.name}
      </span>
      <span
        className={cn(
          "mt-1 text-[9px] font-bold uppercase tracking-[0.22em]",
          tone === "paper" ? "text-paper/45" : "text-faint",
        )}
      >
        {BUSINESS.city} · Est. with love
      </span>
    </span>
  );
}
