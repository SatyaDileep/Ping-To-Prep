"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  ChefHat,
  ClipboardList,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { PublicHeader, InstallAppButton, DemoBanner } from "@/components/shop/chrome";
import { Avatar, Button, ConfirmDialog, EmptyState, Skeleton, buttonStyles } from "@/components/ui";
import { BUSINESS } from "@/lib/config";
import { pluralize } from "@/lib/format";
import { usePwa } from "@/lib/pwa";
import { useStore } from "@/lib/store";

export function AccountView() {
  const router = useRouter();
  const { mode, user, ready, authLoading, orders, signInDemo, signOut, resetDemo } = useStore();
  const { isStandalone, canInstall } = usePwa();
  const [switching, setSwitching] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleSignOut() {
    setSwitching(true);
    try {
      await signOut();
      toast.success("Signed out. See you next bake.");
      router.push("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't sign out.");
      setSwitching(false);
    }
  }

  function handleSwitch(role: "admin" | "customer") {
    signInDemo(role);
    toast.success(role === "admin" ? "You're now exploring as the owner." : "You're now exploring as a customer.");
    router.push(role === "admin" ? "/admin" : "/orders");
  }

  async function handleReset() {
    setResetting(true);
    try {
      await resetDemo();
      toast.success("Demo data is fresh again.");
      setResetOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't reset the demo.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-4 pb-10 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">Account</p>
        <h1 className="mt-2.5 font-display text-[2.2rem] font-semibold leading-[1.03] text-ink sm:text-[2.75rem]">
          Your corner of the bakery.
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-[15px]">
          Manage how you sign in, install Proof on your phone, and jump back into your orders.
        </p>

        {authLoading || !ready ? (
          <div className="mt-8 space-y-4">
            <Skeleton className="h-52 w-full rounded-[2rem]" />
            <Skeleton className="h-40 w-full rounded-[2rem]" />
          </div>
        ) : !user ? (
          <div className="mt-8">
            <EmptyState
              icon={User}
              title="You're browsing as a guest"
              description="Sign in to send order requests, follow their status and keep your order history in one place."
              action={
                <Link href="/login?next=/account" className={buttonStyles({ size: "lg", className: "rounded-full px-6" })}>
                  Sign in
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              }
            />
            <div className="mt-4 rounded-3xl border border-line/80 bg-paper p-5 shadow-card">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                    <Smartphone className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ink">Take Proof with you</h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Install it on your home screen for a full-screen, app-like experience.
                    </p>
                  </div>
                </div>
                <InstallAppButton variant="full" className="shrink-0 rounded-full" />
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {mode === "demo" ? <DemoBanner /> : null}

            <section className="relative overflow-hidden rounded-[2rem] border border-line/80 bg-paper p-5 shadow-card sm:p-7">
              <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-soft/70" aria-hidden />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <Avatar name={user.name} src={user.avatar_url} size="xl" tone={user.role === "admin" ? "warm" : "berry"} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-[1.65rem] font-semibold leading-tight text-ink">{user.name}</h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[11px] font-semibold capitalize text-muted">
                        {user.role === "admin" ? <ChefHat className="h-3 w-3 text-brand" aria-hidden /> : <User className="h-3 w-3" aria-hidden />}
                        {user.role === "admin" ? "Owner" : "Customer"}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm text-muted">{user.email}</p>
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {user.role === "admin"
                        ? `${BUSINESS.name} · owner studio access`
                        : `${pluralize(orders.length, "order")} in your history with ${BUSINESS.name}`}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-2.5 sm:w-48">
                  {user.role === "admin" ? (
                    <Link href="/admin" className={buttonStyles({ size: "md", className: "w-full rounded-2xl" })}>
                      <Store className="h-4 w-4" aria-hidden />
                      Owner studio
                    </Link>
                  ) : (
                    <Link href="/orders" className={buttonStyles({ size: "md", className: "w-full rounded-2xl" })}>
                      <ClipboardList className="h-4 w-4" aria-hidden />
                      My orders
                    </Link>
                  )}
                  <Button variant="secondary" className="w-full rounded-2xl" loading={switching} onClick={() => void handleSignOut()}>
                    {!switching ? <LogOut className="h-4 w-4" aria-hidden /> : null}
                    Sign out
                  </Button>
                </div>
              </div>
            </section>

            <div className="grid gap-5 md:grid-cols-2">
              <section className="rounded-[2rem] border border-line/80 bg-paper p-5 shadow-card sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-soft text-sage">
                    <Smartphone className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-semibold leading-tight text-ink">
                      {isStandalone ? "Proof is installed" : "Take Proof with you"}
                    </h2>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                      {isStandalone
                        ? "You're using the installed app — faster launches, full-screen browsing and an app icon on your home screen."
                        : "Add Proof to your home screen for one-tap launches, full-screen browsing and a faster start on mobile data."}
                    </p>
                  </div>
                </div>
                {!isStandalone ? (
                  <div className="mt-4">
                    <InstallAppButton variant="full" className="w-full rounded-2xl" />
                    <p className="mt-2.5 text-xs leading-relaxed text-faint">
                      {canInstall
                        ? "Android Chrome will ask you to confirm — it only takes a tap."
                        : "On Android Chrome, open the ⋮ menu and choose “Install app” or “Add to Home screen”."}
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1.5 text-xs font-semibold text-sage">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                    Installed app · always up to date
                  </div>
                )}
              </section>

              <section className="rounded-[2rem] border border-line/80 bg-paper p-5 shadow-card sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                    <Sparkles className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-semibold leading-tight text-ink">Quick links</h2>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                      Everything you might need, one tap away.
                    </p>
                  </div>
                </div>
                <div className="mt-4 divide-y divide-line/70 overflow-hidden rounded-2xl bg-paper-warm/70 ring-1 ring-line/60">
                  <Link href="/" className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-ink transition hover:bg-paper">
                    Browse the live menu
                    <ArrowRight className="h-4 w-4 text-faint" aria-hidden />
                  </Link>
                  <Link href="/orders" className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-ink transition hover:bg-paper">
                    My orders & live status
                    <ArrowRight className="h-4 w-4 text-faint" aria-hidden />
                  </Link>
                  {user.role === "admin" ? (
                    <Link href="/admin/finances" className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-ink transition hover:bg-paper">
                      Revenue & expenses
                      <ArrowRight className="h-4 w-4 text-faint" aria-hidden />
                    </Link>
                  ) : null}
                </div>
              </section>
            </div>

            {mode === "demo" ? (
              <section className="rounded-[2rem] border border-dashed border-line-strong bg-paper-warm/70 p-5 sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Demo controls</p>
                    <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">Try the other side of the counter.</h2>
                    <p className="mt-1.5 max-w-lg text-[13px] leading-relaxed text-muted">
                      Switch roles instantly. Data, orders and settings stay in this browser; nothing leaves your
                      device.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {user.role === "admin" ? (
                      <Button variant="secondary" size="md" className="rounded-full" onClick={() => handleSwitch("customer")}>
                        <User className="h-4 w-4" aria-hidden />
                        Switch to customer
                      </Button>
                    ) : (
                      <Button variant="dark" size="md" className="rounded-full" onClick={() => handleSwitch("admin")}>
                        <ChefHat className="h-4 w-4 text-gold" aria-hidden />
                        Switch to owner
                      </Button>
                    )}
                    {user.role === "admin" ? (
                      <Button variant="ghost" size="md" className="rounded-full" onClick={() => setResetOpen(true)}>
                        <RotateCcw className="h-4 w-4" aria-hidden />
                        Reset demo data
                      </Button>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        loading={resetting}
        tone="primary"
        title="Reset the demo data?"
        description="Menu items, orders, stock and expenses will return to their original sample state. Your cart and sign-in choice stay as they are."
        confirmLabel="Reset demo data"
        cancelLabel="Keep my changes"
      />
    </>
  );
}
