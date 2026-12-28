import { cn } from "./format";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "dark"
  | "sage"
  | "danger"
  | "danger-ghost"
  | "whatsapp"
  | "soft";

export type ButtonSize = "sm" | "md" | "lg" | "icon" | "iconSm";

const buttonBase =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:pointer-events-none disabled:opacity-45 active:scale-[0.975]";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-b from-[#d65a39] to-brand text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_12px_24px_-10px_rgba(200,75,44,0.68)] hover:from-brand hover:to-brand-dark",
  secondary:
    "border border-white/75 bg-white/55 text-ink backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_3px_rgba(34,27,22,0.06)] hover:border-white hover:bg-white/80",
  ghost: "text-muted hover:bg-white/55 hover:text-ink hover:backdrop-blur-lg",
  dark:
    "border border-white/10 bg-gradient-to-b from-espresso-soft to-espresso text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_14px_28px_-14px_rgba(31,25,21,0.7)] hover:from-espresso-soft hover:to-espresso-soft",
  sage:
    "bg-gradient-to-b from-[#4a7d63] to-sage text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_12px_24px_-10px_rgba(63,108,85,0.62)] hover:from-sage hover:to-[#345c47]",
  danger: "bg-gradient-to-b from-[#c04535] to-[#b23c2d] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] hover:to-[#992f21]",
  "danger-ghost": "text-[#a33a2c] hover:bg-[#fbe4e1]/80",
  whatsapp:
    "bg-gradient-to-b from-[#25a163] to-[#1f8f55] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_12px_24px_-10px_rgba(31,143,85,0.68)] hover:from-[#1f8f55] hover:to-[#187848]",
  soft: "border border-white/70 bg-brand-soft/80 text-brand-dark backdrop-blur-lg hover:bg-brand-soft",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-9 rounded-xl px-3.5 text-[13px]",
  md: "h-11 rounded-2xl px-4 text-sm",
  lg: "h-12 rounded-2xl px-5 text-[15px]",
  icon: "h-11 w-11 rounded-2xl",
  iconSm: "h-9 w-9 rounded-xl",
};

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}
