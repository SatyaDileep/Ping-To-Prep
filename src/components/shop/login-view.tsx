"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChefHat,
  ClipboardList,
  Lock,
  PackageOpen,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark, ProofLockup } from "@/components/brand";
import { GoogleIcon } from "@/components/shop/chrome";
import { Avatar, buttonStyles } from "@/components/ui";
import { DEMO_USERS } from "@/lib/config";
import { cn } from "@/lib/format";
import { useStore } from "@/lib/store";

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mode, user, authLoading, signInDemo, signInWithGoogle, signOut } = useStore();
  const [busy, setBusy] = useState<"google" | "customer" | "owner" | null>(null);

  const errorCode = searchParams.get("error");
  const rawNext = searchParams.get("next") ?? "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const ownerIntent = next.startsWith("/admin");

  const errorMessage = useMemo(() => {
    if (!errorCode) return null;
    if (errorCode === "not_configured") return "Google sign-in isn't connected yet. Add your Supabase keys to enable it.";
    if (errorCode === "missing_code") return "Google didn't send a sign-in code back. Please try again.";
    return "We couldn't finish signing you in. Please try again in a moment.";
  }, [errorCode]);

  async function handleGoogle() {
    setBusy("google");
    try {
      await signInWithGoogle(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Google sign-in could not start.");
      setBusy(null);
    }
  }

  function handleDemo(role: "customer" | "admin") {
    setBusy(role === "admin" ? "owner" : "customer");
    signInDemo(role);
    const target = role === "admin" ? (ownerIntent ? next : "/admin") : next === "/" || ownerIntent ? "/orders" : next;
    router.push(target);
  }

  async function handleSignOut() {
    try {
      await signOut();
      toast.success("Signed out.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't sign out.");
    }
  }

  const title = ownerIntent ? "Welcome back to the studio." : "Sign in to send your next request.";
  const subtitle = ownerIntent
    ? "The owner studio is private. Sign in with the bakery owner's Google account to see orders, costs and stock."
    : "One tap with Google keeps your requests, live status and order history in one calm place.";

  return (
    <div className="grid min-h-dvh bg-cream lg:grid-cols-[1.02fr_0.98fr]">
      {/* Editorial brand panel */}
      <aside className="relative hidden overflow-hidden bg-espresso text-paper lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-[0.22]" aria-hidden>
          <Image src="/images/menu/hero-cake.jpg" alt="" fill sizes="52vw" priority className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-espresso/70 via-espresso/80 to-espresso" />
        </div>
        <div className="pointer-events-none absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -left-20 bottom-0 h-72 w-72 rounded-full bg-gold/10 blur-3xl" aria-hidden />

        <div className="relative z-10 p-10 xl:p-14">
          <Link href="/" className="inline-flex rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
            <ProofLockup tone="paper" markClassName="h-10 w-10" wordClassName="text-[1.8rem]" />
          </Link>
        </div>

        <div className="relative z-10 max-w-xl p-10 xl:p-14">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">For the people who bake</p>
          <h2 className="mt-4 font-display text-[3.1rem] font-semibold leading-[0.98] tracking-[-0.03em] xl:text-[3.7rem]">
            Run the whole bakery
            <br />
            <span className="font-light italic text-[#f0b39c]">from your pocket.</span>
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-paper/65">
            WhatsApp is where the conversation happens. Proof is where the work gets done — every order, every
            ingredient and every rupee, in one place.
          </p>

          <div className="mt-9 grid gap-3.5">
            {[
              { icon: ClipboardList, text: "Every order in one queue — screenshots, quick entry and website requests." },
              { icon: TrendingUp, text: "See the real margin on each bake before the oven is even on." },
              { icon: PackageOpen, text: "Stock that flags itself low before a bake gets stuck." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.text} className="flex items-center gap-3 text-sm text-paper/80">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-gold ring-1 ring-white/10">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  {item.text}
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 p-10 text-xs text-paper/40 xl:p-14">
          <ShieldCheck className="h-4 w-4 text-sage" aria-hidden />
          Row-level security keeps every customer&apos;s orders private and your cost data owner-only.
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="relative flex min-h-dvh flex-col px-4 py-5 sm:px-8 sm:py-7 lg:px-12 xl:px-20">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-2xl lg:hidden">
            <BrandMark className="h-9 w-9" />
            <span className="font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-ink">Proof</span>
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold text-muted transition hover:bg-ink/[0.05] hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to menu
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-[430px]">
            {authLoading ? (
              <div className="space-y-4">
                <div className="skeleton h-8 w-36 rounded-full" />
                <div className="skeleton h-14 w-full rounded-2xl" />
                <div className="skeleton h-28 w-full rounded-3xl" />
                <div className="skeleton h-12 w-full rounded-2xl" />
              </div>
            ) : user ? (
              <div className="rounded-[2rem] border border-line/80 bg-paper p-6 shadow-card sm:p-8">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-sage">
                  <Check className="h-5 w-5" aria-hidden />
                </span>
                <h1 className="mt-5 font-display text-[1.9rem] font-semibold leading-tight text-ink">
                  You&apos;re already signed in.
                </h1>
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-paper-warm p-3.5 ring-1 ring-line/70">
                  <Avatar name={user.name} src={user.avatar_url} size="md" />
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <span className="ml-auto shrink-0 rounded-full bg-cream px-2.5 py-1 text-[11px] font-semibold capitalize text-muted">
                    {user.role}
                  </span>
                </div>

                {ownerIntent && user.role !== "admin" ? (
                  <div className="mt-4 rounded-2xl border border-[#f0d9a9] bg-[#fbf3e3] px-4 py-3 text-[13px] leading-relaxed text-[#745213]">
                    You&apos;re signed in as a customer. The owner studio needs the bakery owner&apos;s account.
                  </div>
                ) : null}

                <div className="mt-5 space-y-2.5">
                  {user.role === "admin" ? (
                    <Link href="/admin" className={buttonStyles({ size: "lg", className: "w-full rounded-2xl" })}>
                      Open owner studio
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  ) : (
                    <Link href={next !== "/" && !ownerIntent ? next : "/orders"} className={buttonStyles({ size: "lg", className: "w-full rounded-2xl" })}>
                      {next !== "/" && !ownerIntent ? "Continue" : "View my orders"}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  )}
                  <Link href="/" className={buttonStyles({ variant: "secondary", size: "lg", className: "w-full rounded-2xl" })}>
                    Browse the menu
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="h-11 w-full rounded-2xl text-sm font-semibold text-muted transition hover:bg-ink/[0.05] hover:text-ink"
                  >
                    Use a different account
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand shadow-sm ring-1 ring-line">
                  {ownerIntent ? <Lock className="h-3.5 w-3.5" aria-hidden /> : <Sparkles className="h-3.5 w-3.5" aria-hidden />}
                  {ownerIntent ? "Owner studio" : "Customer sign in"}
                </div>
                <h1 className="mt-4 font-display text-[2.25rem] font-semibold leading-[1.04] text-ink sm:text-[2.65rem]">{title}</h1>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">{subtitle}</p>

                {errorMessage ? (
                  <div className="mt-5 rounded-2xl border border-[#f0c9c3] bg-[#fbe4e1] px-4 py-3 text-[13px] leading-relaxed text-[#8f3427]" role="alert">
                    {errorMessage}
                  </div>
                ) : null}

                {mode === "demo" ? (
                  <div className="mt-7">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-faint">Step into the local demo</p>
                      <span className="rounded-full bg-amber-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber">No account needed</span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-muted">
                      Pick a side to explore. Both are fully working previews saved in this browser.
                    </p>

                    <div className="mt-4 space-y-3">
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => handleDemo("customer")}
                        className={cn(
                          "group flex w-full items-center gap-3.5 rounded-[1.5rem] border border-line bg-paper p-4 text-left shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand/35 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60",
                        )}
                      >
                        <Avatar name={DEMO_USERS.customer.name} size="lg" tone="berry" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-[1.15rem] font-semibold leading-tight text-ink">
                            Continue as a customer
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-muted">
                            Aarav Kapoor · browse, request & track orders
                          </span>
                        </span>
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-muted transition group-hover:bg-brand group-hover:text-white">
                          <ArrowRight className="h-4 w-4" aria-hidden />
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => handleDemo("admin")}
                        className="group relative flex w-full items-center gap-3.5 overflow-hidden rounded-[1.5rem] bg-espresso p-4 text-left text-paper shadow-lift transition duration-200 hover:-translate-y-0.5 hover:bg-espresso-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 disabled:opacity-60"
                      >
                        <span className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-brand/30 blur-2xl" aria-hidden />
                        <Avatar name={DEMO_USERS.admin.name} size="lg" tone="warm" className="relative" />
                        <span className="relative min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[1.15rem] font-semibold leading-tight">
                            <span className="whitespace-nowrap">Continue as the owner</span>
                            <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-gold">
                              Full access
                            </span>
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-paper/55">
                            Maya Iyer · orders, menu, stock & money
                          </span>
                        </span>
                        <span className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold transition group-hover:bg-brand group-hover:text-white">
                          <ChefHat className="h-4 w-4" aria-hidden />
                        </span>
                      </button>
                    </div>

                    <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-line/70 bg-paper-warm/70 px-4 py-3 text-xs leading-relaxed text-muted">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" aria-hidden />
                      <p>
                        This project is running in <span className="font-semibold text-ink">local demo mode</span>. Add
                        Supabase + Google keys and this screen becomes a single Google sign-in.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-7">
                    <button
                      type="button"
                      onClick={() => void handleGoogle()}
                      disabled={busy !== null}
                      className={buttonStyles({ variant: "secondary", size: "lg", className: "h-[52px] w-full justify-between rounded-2xl px-5 text-[15px] shadow-card hover:shadow-lift" })}
                    >
                      <span className="inline-flex items-center gap-3">
                        <GoogleIcon className="h-5 w-5" />
                        {busy === "google" ? "Opening Google…" : "Continue with Google"}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted" aria-hidden />
                    </button>
                    <div className="mt-5 grid gap-2.5 text-[13px] text-muted">
                      <span className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-sage" aria-hidden />
                        One account for requests, tracking and history
                      </span>
                      <span className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-sage" aria-hidden />
                        Owner tools unlock only for the bakery&apos;s admin email
                      </span>
                      <span className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-sage" aria-hidden />
                        We never see your Google password
                      </span>
                    </div>
                    <div className="mt-6 rounded-2xl border border-line/70 bg-paper/70 px-4 py-3 text-xs leading-relaxed text-muted">
                      {ownerIntent
                        ? "Use the Google account whose email is listed in the admin_users table. Customers can keep using the same sign-in."
                        : "Your orders are private to you. Signing in is only needed when you send a request or check order status."}
                    </div>
                  </div>
                )}

                <div className="mt-7 flex items-center gap-3 text-xs text-faint">
                  <span className="h-px flex-1 bg-line" aria-hidden />
                  or
                  <span className="h-px flex-1 bg-line" aria-hidden />
                </div>
                <Link href="/" className={buttonStyles({ variant: "ghost", size: "md", className: "mt-3 w-full rounded-full" })}>
                  <Wallet className="h-4 w-4" aria-hidden />
                  Just browsing? Back to the menu
                </Link>
              </>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-faint">
          {mode === "demo" ? "Local demo · " : ""}Protected by Supabase Auth · Built by Proof
        </p>
      </main>
    </div>
  );
}
