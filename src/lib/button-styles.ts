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
    "bg-brand text-white shadow-[0_10px_22px_-10px_rgba(200,75,44,0.65)] hover:bg-brand-dark",
  secondary:
    "border border-line bg-paper text-ink shadow-[0_1px_2px_rgba(34,27,22,0.04)] hover:border-line-strong hover:bg-paper-warm",
  ghost: "text-muted hover:bg-ink/[0.055] hover:text-ink",
  dark: "bg-espresso text-paper hover:bg-espresso-soft",
  sage:
    "bg-sage text-white shadow-[0_10px_22px_-10px_rgba(63,108,85,0.6)] hover:bg-[#345c47]",
  danger: "bg-[#b23c2d] text-white hover:bg-[#992f21]",
  "danger-ghost": "text-[#a33a2c] hover:bg-[#fbe4e1]",
  whatsapp:
    "bg-[#1f8f55] text-white shadow-[0_10px_22px_-10px_rgba(31,143,85,0.65)] hover:bg-[#187848]",
  soft: "bg-brand-soft text-brand-dark hover:bg-[#f6d9cc]",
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
