"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Boxes,
  ChefHat,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LoaderCircle,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Store,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { BakeryMark, BrandMark, BakehubLockup } from "@/components/brand";
import { Avatar, Button, buttonStyles } from "@/components/ui";
import { BUSINESS } from "@/lib/config";
import { deliveryDayKey } from "@/lib/admin-format";
import { cn, pluralize, toDateInput } from "@/lib/format";
import { useStore } from "@/lib/store";

const NAV_ITEMS: Array<{
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}> = [
  { href: "/admin", label: "Today", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/menu", label: "Menu", icon: BookOpen },
  { href: "/admin/inventory", label: "Stock", icon: Boxes },
  { href: "/admin/finances", label: "Money", icon: Wallet },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  if (href === "/admin/orders") {
    return pathname === "/admin/orders" || (pathname.startsWith("/admin/orders/") && pathname !== "/admin/orders/new");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AdminSplash({ label = "Opening the studio…" }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-6 text-center">
      <BrandMark className="h-12 w-12 animate-pulse" />
      <p className="mt-5 font-display text-2xl font-semibold text-ink">{BUSINESS.name}</p>
      <p className="mt-2 flex items-center gap-2 text-sm text-muted">
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
        {label}
      </p>
    </div>
  );
}

function AccessGate({ kind }: { kind: "signed_out" | "forbidden" }) {
  const router = useRouter();
  const { mode, user, signInWithGoogle, signOut } = useStore();
  const [busy, setBusy] = useState(false);

  async function handleGoogle() {
    setBusy(true);
    try {
      await signInWithGoogle("/admin");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Google sign-in could not start.");
      setBusy(false);
    }
  }

  async function handleSwitch() {
    setBusy(true);
    try {
      await signOut();
      router.push("/login?next=/admin");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't sign out.");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <header className="mx-auto flex h-[68px] w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="inline-flex rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40">
          <BakehubLockup markClassName="h-9 w-9" />
        </Link>
        <Link href="/" className={buttonStyles({ variant: "ghost", size: "sm", className: "rounded-full" })}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to storefront
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="relative w-full max-w-lg overflow-hidden rounded-[2.2rem] glass-card p-6 shadow-lift sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand-soft" aria-hidden />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-sage-soft/80" aria-hidden />
          <div className="relative">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-espresso text-gold">
              {kind === "signed_out" ? <Lock className="h-5 w-5" aria-hidden /> : <ShieldCheck className="h-5 w-5" aria-hidden />}
            </span>
            <h1 className="mt-5 font-display text-[2rem] font-semibold leading-[1.05] text-ink sm:text-[2.35rem]">
              {kind === "signed_out" ? "Owner access only." : "Not an owner account."}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">
              {kind === "signed_out"
                ? "Enter your owner password to open the studio."
                : `Signed in as ${user?.email ?? "a customer"}. Use the owner account to continue.`}
            </p>

            {kind === "forbidden" && user ? (
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white/45 px-4 py-3 ring-1 ring-line/70">
                <Avatar name={user.name} src={user.avatar_url} size="sm" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              {mode === "demo" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSwitch()}
                  className={buttonStyles({ variant: "dark", size: "lg", className: "flex-1 rounded-2xl" })}
                >
                  <ChefHat className="h-4 w-4 text-gold" aria-hidden />
                  Owner sign in
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              ) : kind === "signed_out" ? (
                <button
                  type="button"
                  onClick={() => void handleGoogle()}
                  disabled={busy}
                  className={buttonStyles({ size: "lg", className: "flex-1 rounded-2xl" })}
                >
                  {busy ? "Opening Google…" : "Sign in with Google"}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              ) : (
                <Button size="lg" className="flex-1 rounded-2xl" loading={busy} onClick={() => void handleSwitch()}>
                  Switch Google account
                </Button>
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, authLoading, dataError, user, orders, refresh, signOut } = useStore();
  const [signingOut, setSigningOut] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isEditable = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === "TEXTAREA" || tag === "SELECT") return true;
      if (tag === "INPUT") {
        const type = (el as HTMLInputElement).type;
        return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(type);
      }
      return el.isContentEditable;
    };

    const syncViewport = () => {
      const vv = window.visualViewport;
      const isMobile = window.innerWidth < 1024;
      const shrunk = vv ? window.innerHeight - vv.height > 140 : false;
      const focused = isEditable(document.activeElement);
      setKeyboardOpen(isMobile && (shrunk || focused));
    };

    const onFocusIn = (event: FocusEvent) => {
      if (window.innerWidth < 1024 && isEditable(event.target)) {
        setKeyboardOpen(true);
      }
    };
    const onFocusOut = () => {
      window.setTimeout(syncViewport, 80);
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    window.visualViewport?.addEventListener("resize", syncViewport);
    window.addEventListener("resize", syncViewport);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.visualViewport?.removeEventListener("resize", syncViewport);
      window.removeEventListener("resize", syncViewport);
    };
  }, []);

  if (authLoading) return <AdminSplash label="Checking your access…" />;
  if (!user) return <AccessGate kind="signed_out" />;
  if (ready && user.role !== "admin") return <AccessGate kind="forbidden" />;
  if (!ready) return <AdminSplash />;

  const todayKey = toDateInput(new Date());
  const todayCount = orders.filter(
    (order) =>
      deliveryDayKey(order.delivery_datetime) === todayKey &&
      order.status !== "completed" &&
      order.status !== "cancelled" &&
      order.status !== "rejected",
  ).length;
  const pendingCount = orders.filter((order) => order.status === "pending").length;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      toast.success("Signed out of the studio.");
      router.push("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't sign out.");
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-dvh bg-cream">
      {/* Desktop sidebar */}
      <aside className="glass-dark fixed inset-y-3 left-3 z-50 hidden w-[258px] flex-col overflow-hidden rounded-[2rem] px-4 pb-4 pt-5 text-paper lg:flex">
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-brand/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-16 top-10 h-48 w-48 rounded-full bg-gold/15 blur-3xl" aria-hidden />
        <div className="relative flex items-center justify-between px-1">
          <Link href="/admin" className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
            <BakehubLockup tone="paper" markClassName="h-9 w-9" wordClassName="whitespace-nowrap text-[1.18rem]" />
          </Link>
        </div>

        <div className="relative mt-5 flex items-center gap-3 rounded-2xl bg-white/[0.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-white/[0.08]">
          <BakeryMark className="h-10 w-10 text-[1.05rem]" />
          <div className="min-w-0 leading-tight">
            <p className="truncate font-display text-[1.05rem] font-semibold">{BUSINESS.name}</p>
            <p className="mt-1 truncate text-[11px] text-paper/45">{BUSINESS.city} · Home bakery</p>
          </div>
        </div>

        <Link
          href="/admin/orders/new"
          className={buttonStyles({ size: "md", className: "relative mt-5 w-full rounded-2xl" })}
        >
          <Plus className="h-4 w-4" aria-hidden />
          New order
        </Link>

        <nav className="relative mt-6 flex flex-1 flex-col gap-1.5" aria-label="Bakery navigation">
          <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-paper/35">Workspace</p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href, item.exact);
            const badgeCount =
              item.href === "/admin" ? todayCount : item.href === "/admin/orders" ? pendingCount : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex h-11 items-center gap-3 rounded-full pl-3 pr-3 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                  active
                    ? "bg-white/[0.13] text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_22px_-14px_rgba(0,0,0,0.7)]"
                    : "text-paper/55 hover:bg-white/[0.06] hover:text-paper",
                )}
                aria-current={active ? "page" : undefined}
              >
                <span
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-full transition",
                    active ? "bg-brand text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]" : "bg-white/[0.05] text-paper/55 group-hover:text-paper/80",
                  )}
                  aria-hidden
                >
                  <Icon className="h-[15px] w-[15px]" />
                </span>
                <span className="flex-1">{item.label}</span>
                {badgeCount > 0 ? (
                  <span
                    className={cn(
                      "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums",
                      item.href === "/admin" ? "bg-white/15 text-gold" : "bg-brand/90 text-white",
                    )}
                  >
                    {badgeCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="relative mt-4 space-y-2 border-t border-white/10 pt-4">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-paper/55 transition hover:bg-white/[0.045] hover:text-paper"
          >
            <span className="inline-flex items-center gap-2.5">
              <Store className="h-4 w-4" aria-hidden />
              View live storefront
            </span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </Link>

          <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.05] p-2.5 ring-1 ring-white/[0.07]">
            <Avatar name={user.name} src={user.avatar_url} size="sm" tone="warm" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-semibold text-paper">{user.name}</p>
              <p className="mt-0.5 truncate text-[11px] text-paper/40">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-paper/50 transition hover:bg-white/10 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50"
              aria-label="Sign out"
            >
              {signingOut ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <LogOut className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>
      </aside>

      <div ref={scrollContainerRef} className="lg:pl-[270px]">
        <main
          className={cn(
            "mx-auto w-full max-w-[1340px] px-4 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8 xl:px-10",
            pathname === "/admin/orders/new" ? "pb-8" : "pb-[calc(92px+env(safe-area-inset-bottom,0px))]",
          )}
        >
          {dataError ? (
            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#f0c9c3] bg-[#fbe4e1] px-4 py-3 text-[13px] text-[#8f3427] sm:flex-row sm:items-center sm:justify-between">
              <p>
                <span className="font-semibold">We couldn&apos;t refresh your data.</span> {dataError}
              </p>
              <Button variant="secondary" size="sm" className="self-start rounded-full sm:self-auto" onClick={() => void refresh()}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                Try again
              </Button>
            </div>
          ) : null}
          <div key={pathname} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile bottom navigation — centered floating glass pill dock */}
      {pathname === "/admin/orders/new" || keyboardOpen ? null : (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(10px+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-3 lg:hidden">
          <nav
            className="glass-dock pointer-events-auto flex h-[60px] w-full max-w-[440px] items-center gap-1 rounded-full px-2"
            aria-label="Bakery navigation"
          >
            <div className="grid h-full min-w-0 flex-1 grid-cols-5 gap-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item.href, item.exact);
                const badgeCount =
                  item.href === "/admin" ? todayCount : item.href === "/admin/orders" ? pendingCount : 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold leading-none transition-colors duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                      active ? "text-espresso" : "text-muted hover:text-ink",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <span
                      className={cn(
                        "relative inline-flex h-7 w-11 items-center justify-center rounded-full transition-colors duration-150",
                        active ? "bg-brand-soft/90 text-brand shadow-xs" : "bg-transparent",
                      )}
                    >
                      <Icon
                        className="h-[18px] w-[18px]"
                        strokeWidth={active ? 2.25 : 1.85}
                        aria-hidden
                      />
                      {badgeCount > 0 ? (
                        <span
                          className={cn(
                            "absolute -top-0.5 right-1 inline-flex h-[15px] min-w-[15px] items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none tabular-nums ring-2 ring-white/90",
                            item.href === "/admin" ? "bg-espresso text-paper" : "bg-brand text-white",
                          )}
                        >
                          {badgeCount}
                        </span>
                      ) : null}
                    </span>
                    <span className="whitespace-nowrap">{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <span className="mx-0.5 h-7 w-px shrink-0 bg-line-strong/60" aria-hidden />

            {(() => {
              const action =
                pathname === "/admin/menu" || pathname.startsWith("/admin/menu/")
                  ? { href: "/admin/menu?new=1", label: "Add menu item" }
                  : pathname === "/admin/inventory" || pathname.startsWith("/admin/inventory/")
                    ? { href: "/admin/inventory?new=1", label: "Add ingredient" }
                    : pathname === "/admin/finances" || pathname.startsWith("/admin/finances/")
                      ? { href: "/admin/finances?new=1", label: "Log expense" }
                      : { href: "/admin/orders/new", label: "New order" };
              return (
                <Link
                  href={action.href}
                  aria-label={action.label}
                  title={action.label}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#70402b] to-brand text-white shadow-[0_6px_16px_-6px_rgba(91,51,34,0.65)] transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                >
                  <Plus className="h-[20px] w-[20px]" strokeWidth={2.4} aria-hidden />
                </Link>
              );
            })()}
          </nav>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable admin page pieces                                          */
/* ------------------------------------------------------------------ */

export function AdminPageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</p> : null}
        <h1 className="font-display text-[1.95rem] font-semibold leading-[1.06] tracking-[-0.028em] text-ink sm:text-[2.4rem]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function AdminMetric({
  label,
  value,
  hint,
  icon: Icon,
  tone = "paper",
  href,
  footer,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "paper" | "brand" | "dark" | "sage";
  href?: string;
  footer?: ReactNode;
}) {
  const tones = {
    paper: "glass-card text-ink",
    brand: "glass-card border-brand/25 text-ink",
    dark: "glass-dark text-paper",
    sage: "glass-card border-sage/20 text-ink",
  };
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-[11px] font-bold uppercase tracking-[0.14em]", tone === "dark" ? "text-paper/50" : "text-faint")}>{label}</p>
        {Icon ? (
          <span
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-xl",
              tone === "dark" ? "bg-white/10 text-gold" : tone === "brand" ? "bg-white/60 text-brand" : tone === "sage" ? "bg-white/60 text-sage" : "bg-cream text-muted",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] sm:text-[2.2rem]">{value}</p>
      {hint ? (
        <p className={cn("mt-2.5 text-xs leading-relaxed", tone === "dark" ? "text-paper/50" : "text-muted")}>{hint}</p>
      ) : null}
      {footer}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          "group relative block rounded-[1.6rem] border p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:p-5",
          tones[tone],
        )}
      >
        {body}
      </Link>
    );
  }

  return <div className={cn("relative rounded-[1.6rem] border p-4 sm:p-5", tones[tone])}>{body}</div>;
}

export function SectionHeading({
  title,
  subtitle,
  action,
  count,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  count?: number;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-[1.4rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[1.55rem]">{title}</h2>
          {typeof count === "number" ? (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-cream-deep px-1.5 text-[11px] font-bold text-muted">
              {count}
            </span>
          ) : null}
        </div>
        {subtitle ? <p className="mt-1 text-[13px] leading-relaxed text-muted">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PendingBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-dark">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" aria-hidden />
      {pluralize(count, "needs review", "need review")}
    </span>
  );
}
