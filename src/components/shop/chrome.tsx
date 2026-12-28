"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ChefHat,
  Croissant,
  Lock,
  ShoppingCart,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { BakeryMark, BusinessName, ProofLockup } from "@/components/brand";
import { buttonStyles } from "@/components/ui";
import { useCart } from "@/lib/cart";
import { BUSINESS } from "@/lib/config";
import { cn, formatINR, pluralize } from "@/lib/format";
import { usePwa } from "@/lib/pwa";
import { useStore } from "@/lib/store";

export function GoogleIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.47c-.28 1.48-1.12 2.73-2.4 3.57v2.96h3.86c2.26-2.08 3.56-5.15 3.56-8.56Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.86-2.96c-1.07.72-2.45 1.15-4.09 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.32A7.2 7.2 0 0 1 4.89 12c0-.81.14-1.59.38-2.32V6.59H1.29A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.29 5.41l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.59l3.98 3.09C6.22 6.83 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function InstallAppButton({
  variant = "compact",
  className,
}: {
  variant?: "compact" | "full";
  className?: string;
}) {
  const { canInstall, isStandalone, promptInstall } = usePwa();

  if (isStandalone) return null;

  async function handleInstall() {
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      toast.success(`${BUSINESS.name} is installing — look for it on your home screen.`);
    } else if (outcome === "unavailable") {
      toast("Use your browser menu → Add to Home screen to install the app.", {
        description: "On Chrome, tap ⋮ and choose “Install app” or “Add to Home screen”.",
      });
    }
  }

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={() => void handleInstall()}
        className={buttonStyles({ variant: "secondary", size: "md", className })}
      >
        <Smartphone className="h-4 w-4" aria-hidden />
        {canInstall ? "Install app" : "How to install"}
      </button>
    );
  }

  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => void handleInstall()}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-full glass-chip px-2.5 text-xs font-semibold text-ink shadow-sm transition hover:border-line-strong hover:bg-white/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        className,
      )}
      aria-label="Install app"
    >
      <Smartphone className="h-4 w-4 text-brand" aria-hidden />
      <span className="hidden lg:inline">Install app</span>
    </button>
  );
}

export function PublicHeader() {
  const { user } = useStore();
  const [hide, setHide] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const diff = y - lastY;
        if (Math.abs(diff) > 8) {
          setHide(diff > 0 && y > 80);
          lastY = y;
        }
        frame = 0;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 px-3 pt-3 transition-transform duration-300 ease-out will-change-transform sm:px-5",
        hide ? "-translate-y-[130%]" : "translate-y-0",
      )}
    >
      <div className="glass-nav mx-auto flex h-[58px] max-w-6xl items-center justify-between gap-3 rounded-full pl-3 pr-2 sm:pl-4 sm:pr-2.5">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          aria-label={`${BUSINESS.name} home`}
        >
          <BakeryMark className="h-9 w-9 text-[1.05rem] transition-transform duration-300 group-hover:-rotate-6" />
          <BusinessName />
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          {user?.role === "admin" ? (
            <Link
              href="/admin"
              aria-label="Open dashboard"
              className={buttonStyles({ variant: "dark", size: "sm", className: "rounded-full px-3.5" })}
            >
              <ChefHat className="h-4 w-4 text-gold" aria-hidden />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
          ) : (
            <Link
              href="/login"
              aria-label="Owner login"
              title="Owner login"
              className={buttonStyles({ variant: "secondary", size: "sm", className: "rounded-full px-3.5" })}
            >
              <Lock className="h-4 w-4 text-brand" aria-hidden />
              <span className="hidden sm:inline">Owner login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function ShopBottomNav() {
  const pathname = usePathname();
  const { user } = useStore();
  const isAdmin = user?.role === "admin";
  const items = [
    { href: "/", label: "Menu", icon: Croissant, active: pathname === "/" },
    {
      href: isAdmin ? "/admin" : "/login",
      label: isAdmin ? "Dashboard" : "Owner login",
      icon: isAdmin ? ChefHat : Lock,
      active: pathname.startsWith("/login") || pathname.startsWith("/admin"),
    },
  ];

  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-40 px-4 pb-3 md:hidden"
      aria-label="Bakery navigation"
    >
      <div className="glass-nav mx-auto grid h-[60px] max-w-[260px] grid-cols-2 gap-1 rounded-full p-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className={cn(
                "relative flex items-center justify-center gap-2 rounded-full text-[12px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                item.active
                  ? "bg-espresso text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_20px_-12px_rgba(31,25,21,0.7)]"
                  : "text-muted hover:bg-white/60 hover:text-ink",
              )}
              aria-current={item.active ? "page" : undefined}
            >
              <Icon className={cn("h-[19px] w-[19px]", item.active ? "text-gold" : "")} strokeWidth={item.active ? 2.2 : 1.9} aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function CartBar() {
  const pathname = usePathname();
  const { hydrated, count, subtotal, isCheckoutOpen, openCheckout } = useCart();

  if (!hydrated || count === 0 || isCheckoutOpen || pathname !== "/") return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom)+14px)] z-40 px-3 md:bottom-6 md:px-0">
      <div className="glass-pill-dark pointer-events-auto mx-auto flex max-w-lg animate-rise items-center gap-3 rounded-full p-2 pl-3 text-paper">
        <span className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
          <ShoppingCart className="h-5 w-5" aria-hidden />
          <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-espresso">
            {count}
          </span>
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-paper/45">Your order</p>
          <p className="mt-1 truncate text-sm font-semibold">
            {pluralize(count, "item")} <span className="text-paper/35">·</span> {formatINR(subtotal)}
          </p>
        </div>
        <button
          type="button"
          onClick={openCheckout}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-b from-[#d65a39] to-brand px-4 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition hover:from-brand hover:to-brand-dark active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <span className="hidden sm:inline">Review order</span>
          <span className="sm:hidden">Review</span>
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

export function ShopFooter({ year }: { year: number }) {
  const { mode, user } = useStore();
  const showOwnerLink = mode === "demo" || user?.role === "admin";

  return (
    <footer className="mt-20 border-t border-line/70 pb-28 pt-10 md:pb-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <div className="max-w-sm">
          <ProofLockup markClassName="h-8 w-8" wordClassName="text-[1.2rem]" />
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Fresh bakes, made to order in {BUSINESS.city}.
          </p>
          <p className="mt-4 text-xs text-faint">
            © {year} {BUSINESS.name}. Handmade in {BUSINESS.city}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold">
          <Link href="/" className="text-muted transition hover:text-ink">
            Menu
          </Link>
          {user?.role === "admin" ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs text-paper transition hover:bg-espresso-soft"
            >
              <ChefHat className="h-3.5 w-3.5 text-gold" aria-hidden />
              Dashboard
            </Link>
          ) : showOwnerLink ? (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs text-paper transition hover:bg-espresso-soft"
            >
              <Lock className="h-3.5 w-3.5 text-gold" aria-hidden />
              Owner login
            </Link>
          ) : null}
        </div>
      </div>
    </footer>
  );
}


