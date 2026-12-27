"use client";

import { useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChefHat,
  ClipboardCheck,
  LoaderCircle,
  Lock,
  LogOut,
  PackageCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { ProofLockup } from "@/components/brand";
import { GoogleIcon } from "@/components/shop/chrome";
import { Avatar, Field, Input, buttonStyles } from "@/components/ui";
import { BUSINESS, DEMO_USERS, OWNER_LOGIN } from "@/lib/config";
import { useStore } from "@/lib/store";

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mode, user, authLoading, signInDemo, signInOwner, signInWithGoogle, signOut } = useStore();

  const [email, setEmail] = useState(OWNER_LOGIN.email);
  const [password, setPassword] = useState(OWNER_LOGIN.password);
  const [busy, setBusy] = useState<"owner" | "customer" | "google" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const errorCode = searchParams.get("error");
  const rawNext = searchParams.get("next") ?? "/admin";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/admin";

  const errorMessage = useMemo(() => {
    if (formError) return formError;
    if (!errorCode) return null;
    if (errorCode === "not_configured") return "Google sign-in isn't connected yet. Add your Supabase keys to enable it.";
    if (errorCode === "missing_code") return "Google didn't send a sign-in code back. Please try again.";
    return "We couldn't finish signing you in. Please try again in a moment.";
  }, [formError, errorCode]);

  async function handleOwner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError("Enter your owner email and password.");
      return;
    }
    setBusy("owner");
    try {
      await signInOwner(email, password);
      toast.success(`Welcome back, ${BUSINESS.ownerFirstName}.`);
      router.push(next);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "We couldn't sign you in. Please try again.");
      setBusy(null);
    }
  }

  function handleCustomer() {
    setBusy("customer");
    signInDemo("customer");
    router.push("/orders");
  }

  async function handleGoogle() {
    setBusy("google");
    setFormError(null);
    try {
      await signInWithGoogle(next);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Google sign-in could not start.");
      setBusy(null);
    }
  }

  async function handleSignOut() {
    try {
      await signOut();
      toast.success("Signed out.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't sign out.");
    }
  }

  return (
    <div className="grid min-h-dvh bg-cream lg:grid-cols-[1.02fr_0.98fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-espresso text-paper lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-25" aria-hidden>
          <Image src="/images/menu/hero-cake.jpg" alt="" fill sizes="52vw" priority className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-espresso/75 via-espresso/85 to-espresso" />
        </div>
        <div className="pointer-events-none absolute -right-24 top-1/4 h-96 w-96 animate-drift rounded-full bg-brand/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -left-20 bottom-0 h-80 w-80 animate-float rounded-full bg-gold/10 blur-3xl" aria-hidden />

        <div className="relative z-10 p-10 xl:p-14">
          <Link href="/" className="inline-flex rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
            <ProofLockup tone="paper" markClassName="h-10 w-10" wordClassName="text-[1.5rem]" />
          </Link>
        </div>

        <div className="relative z-10 max-w-xl p-10 xl:p-14">
          <p className="animate-rise text-[11px] font-bold uppercase tracking-[0.22em] text-gold">
            {BUSINESS.ownerName}&apos;s owner studio
          </p>
          <h2 className="mt-4 animate-rise font-display text-[3.1rem] font-semibold leading-[0.98] tracking-[-0.03em] xl:text-[3.7rem]">
            Every order, from chat
            <br />
            <span className="font-light italic text-[#f0b39c]">to warm box.</span>
          </h2>
          <p className="mt-5 max-w-md animate-rise text-[15px] leading-relaxed text-paper/65 [animation-delay:80ms]">
            A calmer way to run {BUSINESS.name}. Type an order in seconds, see what needs baking today, and keep every
            rupee in one place.
          </p>

          <div className="mt-9 grid animate-rise gap-3.5 [animation-delay:160ms]">
            {[
              { icon: ClipboardCheck, text: "Type an order in seconds — pick bakes, set the day, done." },
              { icon: PackageCheck, text: "See today's and tomorrow's orders at a glance." },
              { icon: ChefHat, text: "Prices and estimated profit live on your menu." },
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
          <Lock className="h-4 w-4 text-sage" aria-hidden />
          Owner studio for {BUSINESS.ownerName} · {BUSINESS.city}
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="relative flex min-h-dvh flex-col px-4 py-5 sm:px-8 sm:py-7 lg:px-12 xl:px-20">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-2xl lg:hidden">
            <ProofLockup markClassName="h-9 w-9" wordClassName="text-[1.3rem]" />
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
              <div className="animate-rise rounded-[2rem] border border-line/80 bg-paper p-6 shadow-card sm:p-8">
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

                <div className="mt-5 space-y-2.5">
                  {user.role === "admin" ? (
                    <Link href={next} className={buttonStyles({ size: "lg", className: "w-full rounded-2xl" })}>
                      Open owner studio
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  ) : (
                    <Link href="/orders" className={buttonStyles({ size: "lg", className: "w-full rounded-2xl" })}>
                      View my orders
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  )}
                  <Link href="/" className={buttonStyles({ variant: "secondary", size: "lg", className: "w-full rounded-2xl" })}>
                    Browse the menu
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-muted transition hover:bg-ink/[0.05] hover:text-ink"
                  >
                    <LogOut className="h-4 w-4" aria-hidden />
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <div className="animate-rise">
                <div className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand shadow-sm ring-1 ring-line">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  Owner sign in
                </div>
                <h1 className="mt-4 font-display text-[2.25rem] font-semibold leading-[1.04] text-ink sm:text-[2.65rem]">
                  Welcome back, {BUSINESS.ownerFirstName}.
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
                  Step into {BUSINESS.name}&apos;s studio to create orders and see what needs baking today.
                </p>

                {errorMessage ? (
                  <div
                    className="mt-5 rounded-2xl border border-[#f0c9c3] bg-[#fbe4e1] px-4 py-3 text-[13px] leading-relaxed text-[#8f3427]"
                    role="alert"
                  >
                    {errorMessage}
                  </div>
                ) : null}

                <form
                  onSubmit={handleOwner}
                  className="mt-6 rounded-[1.8rem] border border-line/80 bg-paper p-5 shadow-card sm:p-6"
                >
                  <div className="space-y-4">
                    <Field label="Email" htmlFor="owner-email">
                      <Input
                        id="owner-email"
                        type="email"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          setFormError(null);
                        }}
                        autoComplete="username"
                        placeholder="you@bakery.in"
                      />
                    </Field>
                    <Field label="Password" htmlFor="owner-password">
                      <Input
                        id="owner-password"
                        type="password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          setFormError(null);
                        }}
                        autoComplete="current-password"
                        placeholder="Your password"
                      />
                    </Field>
                  </div>

                  <button
                    type="submit"
                    disabled={busy !== null}
                    className={buttonStyles({
                      variant: "dark",
                      size: "lg",
                      className: "mt-5 h-[52px] w-full justify-between rounded-2xl px-5 text-[15px]",
                    })}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {busy === "owner" ? (
                        <LoaderCircle className="h-4 w-4 animate-spin text-gold" aria-hidden />
                      ) : (
                        <ChefHat className="h-4 w-4 text-gold" aria-hidden />
                      )}
                      {busy === "owner" ? "Opening the studio…" : "Open owner studio"}
                    </span>
                    <ArrowRight className="h-4 w-4 text-gold" aria-hidden />
                  </button>

                  <p className="mt-3 text-center text-[11px] leading-relaxed text-faint">
                    {mode === "demo"
                      ? "Demo access is pre-filled. Just tap the button to enter."
                      : "Use the owner email and password for this bakery."}
                  </p>
                </form>

                <div className="mt-6 flex items-center gap-3 text-xs text-faint">
                  <span className="h-px flex-1 bg-line" aria-hidden />
                  or
                  <span className="h-px flex-1 bg-line" aria-hidden />
                </div>

                {mode === "demo" ? (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={handleCustomer}
                    className="group mt-4 flex w-full items-center gap-3.5 rounded-[1.5rem] border border-line bg-paper/70 p-3.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-brand/35 hover:bg-paper hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60"
                  >
                    <Avatar name={DEMO_USERS.customer.name} size="md" tone="berry" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-tight text-ink">Preview as a customer</span>
                      <span className="mt-0.5 block text-xs text-muted">Browse the menu and send an order request</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleGoogle()}
                    disabled={busy !== null}
                    className={buttonStyles({
                      variant: "secondary",
                      size: "lg",
                      className: "mt-4 h-[52px] w-full justify-between rounded-2xl px-5 text-[15px] shadow-card hover:shadow-lift",
                    })}
                  >
                    <span className="inline-flex items-center gap-3">
                      <GoogleIcon className="h-5 w-5" />
                      {busy === "google" ? "Opening Google…" : "Continue with Google"}
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted" aria-hidden />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-faint">
          {BUSINESS.name} · Handmade in {BUSINESS.city}
        </p>
      </main>
    </div>
  );
}
