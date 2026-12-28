"use client";

import Image from "next/image";
import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ChevronDown,
  Inbox,
  LoaderCircle,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn, initials } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/status";
import type { OrderStatus } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

import { buttonStyles, type ButtonSize, type ButtonVariant } from "@/lib/button-styles";

export { buttonStyles };
export type { ButtonSize, ButtonVariant };

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Form controls                                                       */
/* ------------------------------------------------------------------ */

const controlBase =
  "glass-input w-full rounded-2xl text-[15px] text-ink placeholder:text-faint transition duration-200 focus:border-brand/55 focus:outline-none focus:ring-4 focus:ring-brand/12 disabled:cursor-not-allowed disabled:opacity-60";

export function Input({
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      className={cn(
        controlBase,
        "h-12 px-4",
        invalid && "border-[#c25a4a] focus:border-[#c25a4a] focus:ring-[#c25a4a]/10",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn(
        controlBase,
        "min-h-[104px] resize-y px-4 py-3 leading-relaxed",
        invalid && "border-[#c25a4a] focus:border-[#c25a4a] focus:ring-[#c25a4a]/10",
        className,
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  invalid,
  children,
  wrapperClassName,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  invalid?: boolean;
  wrapperClassName?: string;
}) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <select
        className={cn(
          controlBase,
          "h-12 appearance-none py-0 pl-4 pr-10",
          invalid && "border-[#c25a4a] focus:border-[#c25a4a] focus:ring-[#c25a4a]/10",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-semibold text-ink">{label}</span>
        {optional ? <span className="text-[11px] font-medium text-faint">Optional</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#a33a2c]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-relaxed text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small display pieces                                                */
/* ------------------------------------------------------------------ */

type BadgeTone = "neutral" | "brand" | "sage" | "amber" | "sky" | "berry" | "outline";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-[#efe9e1] text-[#5f5348]",
  brand: "bg-brand-soft text-brand-dark",
  sage: "bg-sage-soft text-sage",
  amber: "bg-amber-soft text-amber",
  sky: "bg-sky text-[#2e5f88]",
  berry: "bg-berry-soft text-berry",
  outline: "glass-chip text-muted",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/60 px-2.5 py-1 text-[11px] font-semibold leading-none tracking-[0.01em] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-md",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({
  status,
  className,
  showDot = true,
}: {
  status: OrderStatus;
  className?: string;
  showDot?: boolean;
}) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none",
        meta.className,
        className,
      )}
    >
      {showDot ? <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClassName)} /> : null}
      {meta.label}
    </span>
  );
}

const avatarSizes = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
};

export function Avatar({
  name,
  src,
  size = "md",
  className,
  tone = "warm",
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof avatarSizes;
  className?: string;
  tone?: "warm" | "sage" | "berry" | "ink";
}) {
  const tones = {
    warm: "bg-brand-soft text-brand-dark",
    sage: "bg-sage-soft text-sage",
    berry: "bg-berry-soft text-berry",
    ink: "bg-espresso text-paper",
  };
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-cover bg-center font-semibold",
        avatarSizes[size],
        tones[tone],
        className,
      )}
      style={src ? { backgroundImage: `url("${src}")` } : undefined}
      aria-label={name}
    >
      {!src ? initials(name) : null}
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 disabled:opacity-50",
        checked ? "bg-sage" : "bg-[#d7cec2]",
        className,
      )}
    >
      <span
        className={cn(
          "inline-block h-5 w-5 rounded-full bg-white shadow-[0_2px_5px_rgba(34,27,22,0.25)] transition-transform duration-200",
          checked ? "translate-x-[25px]" : "translate-x-[3px]",
        )}
      />
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-2xl", className)} aria-hidden />;
}

export function EmptyState({
  icon: Icon = Inbox,
  illustration,
  title,
  description,
  action,
  className,
  compact,
}: {
  icon?: LucideIcon;
  illustration?: { src: string; alt?: string };
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed border-line-strong/80 bg-white/35 px-6 text-center",
        compact ? "py-8" : "py-10 sm:py-12",
        className,
      )}
    >
      {illustration ? (
        <div className={cn("animate-settle mb-2 flex items-center justify-center", compact ? "h-24 w-24" : "h-32 w-32 sm:h-36 sm:w-36")}>
          <Image
            src={illustration.src}
            alt={illustration.alt ?? ""}
            width={144}
            height={144}
            unoptimized
            className="h-full w-full select-none object-contain mix-blend-multiply"
          />
        </div>
      ) : (
        <span className="glass-chip mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl text-brand">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      )}
      <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sheet / dialog                                                      */
/* ------------------------------------------------------------------ */

const sheetSizes = {
  sm: "sm:max-w-md",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-3xl",
};

export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  description,
  children,
  footer,
  size = "md",
  bodyClassName,
  headerExtra,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: keyof typeof sheetSizes;
  bodyClassName?: string;
  headerExtra?: ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", handleKeyDown);
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 30);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(focusTimer);
      previousFocus?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex h-dvh items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 animate-fade-in cursor-default bg-espresso/35 backdrop-blur-md"
        onClick={onClose}
        tabIndex={-1}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "glass-nav relative z-10 flex max-h-[90dvh] w-full animate-sheet-up flex-col overflow-hidden rounded-t-[2.25rem] outline-none sm:max-h-[86dvh] sm:animate-scale-in sm:rounded-[2.25rem]",
          sheetSizes[size],
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line-strong sm:hidden" aria-hidden />
        <header className="flex shrink-0 items-start justify-between gap-4 px-5 pb-4 pt-3 sm:px-7 sm:pb-5 sm:pt-6">
          <div className="min-w-0">
            {eyebrow ? (
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                {eyebrow}
              </div>
            ) : null}
            <h2 id={titleId} className="font-display text-[1.35rem] font-semibold leading-tight text-ink sm:text-[1.55rem]">
              {title}
            </h2>
            {description ? (
              <div className="mt-1.5 text-[13px] leading-relaxed text-muted sm:text-sm">{description}</div>
            ) : null}
            {headerExtra}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-ink/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <X className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </header>

        <div className={cn("thin-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-7", bodyClassName)}>
          {children}
        </div>

        {footer ? (
          <footer className="shrink-0 border-t border-line/80 bg-paper/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 sm:px-7 sm:pb-5">
            {footer}
          </footer>
        ) : (
          <div className="h-[env(safe-area-inset-bottom)] shrink-0 sm:hidden" aria-hidden />
        )}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Keep it",
  loading = false,
  tone = "danger",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  tone?: "danger" | "primary";
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            className="flex-1"
            loading={loading}
            onClick={() => void onConfirm()}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3 rounded-2xl bg-[#fbe4e1]/60 p-4 text-sm leading-relaxed text-[#7d3329]">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <p>This action can&apos;t be undone. Take a breath and make sure you&apos;re ready.</p>
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Segmented control                                                   */
/* ------------------------------------------------------------------ */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = "md",
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string; icon?: LucideIcon }>;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "glass-soft inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1 no-scrollbar",
        className,
      )}
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              size === "md" ? "h-9 px-3.5 text-[13px]" : "h-8 px-3 text-xs",
              active
                ? "bg-espresso text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_8px_18px_-10px_rgba(31,25,21,0.6)]"
                : "text-muted hover:bg-white/55 hover:text-ink",
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
