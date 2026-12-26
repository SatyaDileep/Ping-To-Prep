"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { GoogleIcon } from "@/components/shop/chrome";
import { Button, Field, Input, Sheet, Textarea } from "@/components/ui";
import { useCart } from "@/lib/cart";
import {
  combineLocalDateTime,
  firstName,
  formatDeliveryLabel,
  formatINR,
  pluralize,
  shortOrderId,
  toDateInput,
} from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";

type Step = "bag" | "details" | "success";

function tomorrowInput() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toDateInput(date);
}

function defaultTimeInput() {
  return "17:00";
}

function validatePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13;
}

export function OrderSheet() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mode, user, ready, authLoading, signInDemo, signInWithGoogle, submitOrderRequest, refresh } = useStore();
  const { lines, count, subtotal, hydrated, isCheckoutOpen, openCheckout, closeCheckout, setQuantity, removeLine, clear } =
    useCart();

  const [step, setStep] = useState<Step>("bag");
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(tomorrowInput);
  const [time, setTime] = useState(defaultTimeInput);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const todayInputValue = useMemo(() => toDateInput(new Date()), []);

  useEffect(() => {
    if (!hydrated || authLoading || !ready) return;
    if (searchParams.get("checkout") !== "1") return;
    if (count > 0) {
      openCheckout();
      setStep(user ? "details" : "bag");
    }
    router.replace("/", { scroll: false });
  }, [hydrated, authLoading, ready, searchParams, count, user, openCheckout, router]);

  useEffect(() => {
    if (step !== "bag" && user && !nameTouched) setName(user.name);
  }, [step, user, nameTouched]);

  function resetCheckoutState() {
    setStep("bag");
    setCreatedOrder(null);
    setNotes("");
    setErrors({});
    setSaving(false);
  }

  function handleClose() {
    closeCheckout();
    if (step === "success") {
      window.setTimeout(resetCheckoutState, 260);
    }
  }

  function handleNotSignedInContinue() {
    if (mode === "demo") {
      signInDemo("customer");
      setStep("details");
      return;
    }
    void signInWithGoogle("/?checkout=1").catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Google sign-in could not start.");
    });
  }

  function validate() {
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = "Please tell us who the order is for.";
    if (!validatePhone(phone)) nextErrors.phone = "Enter a WhatsApp number with 10–13 digits.";
    if (!date) nextErrors.date = "Pick a preferred date.";
    if (!time) nextErrors.time = "Pick a preferred time.";
    if (date && time) {
      const delivery = new Date(combineLocalDateTime(date, time));
      if (Number.isNaN(delivery.getTime())) nextErrors.date = "That date doesn't look right.";
      else if (delivery.getTime() < Date.now() + 30 * 60 * 1000) {
        nextErrors.date = "Choose a time at least 30 minutes from now.";
      }
    }
    if (notes.length > 600) nextErrors.notes = "Please keep notes under 600 characters.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setSaving(true);
    try {
      const order = await submitOrderRequest({
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        delivery_datetime: combineLocalDateTime(date, time),
        notes: notes.trim(),
        items: lines.map((line) => ({
          menu_item_id: line.menu_item_id,
          variant_label: line.variant_label,
          quantity: line.quantity,
        })),
      });
      setCreatedOrder(order);
      clear();
      setStep("success");
      setNameTouched(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn't send the request. Please try again.");
      void refresh();
    } finally {
      setSaving(false);
    }
  }

  const signedInName = user?.name ?? "";
  const sheetTitle =
    step === "bag"
      ? "A little something fresh?"
      : step === "details"
        ? "When should we have it ready?"
        : `It's in good hands${user ? `, ${firstName(user.name)}` : ""}.`;
  const sheetEyebrow =
    step === "bag" ? "Your order · Step 1 of 2" : step === "details" ? "Your order · Step 2 of 2" : "Request sent";

  const footer =
    step === "success" ? undefined : step === "bag" ? (
      count === 0 ? (
        <Button size="lg" variant="secondary" className="w-full" onClick={handleClose}>
          Back to the menu
        </Button>
      ) : user ? (
        <div className="space-y-2.5">
          <Button size="lg" className="w-full" onClick={() => setStep("details")}>
            Add delivery details
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
          <p className="text-center text-xs text-muted">
            Signed in as {signedInName} · {user.email}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <Button size="lg" variant="dark" className="w-full" onClick={handleNotSignedInContinue}>
            {mode === "demo" ? (
              <>
                <Sparkles className="h-4 w-4 text-gold" aria-hidden />
                Continue as demo customer
              </>
            ) : (
              <>
                <GoogleIcon />
                Continue with Google
              </>
            )}
          </Button>
          <p className="text-center text-xs leading-relaxed text-muted">
            {mode === "demo"
              ? "Local demo — signs you in as Aarav Kapoor. No account needed."
              : "We'll bring you right back to your order. One tap, no forms."}
          </p>
        </div>
      )
    ) : (
      <div className="flex gap-3">
        <Button variant="secondary" size="lg" onClick={() => setStep("bag")} disabled={saving} aria-label="Back to bag">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Back</span>
        </Button>
        <Button size="lg" className="flex-1" loading={saving} onClick={() => void handleSubmit()}>
          {saving ? (
            "Sending request…"
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden />
              Send order request
            </>
          )}
        </Button>
      </div>
    );

  return (
    <Sheet
      open={isCheckoutOpen}
      onClose={handleClose}
      title={sheetTitle}
      eyebrow={sheetEyebrow}
      description={
        step === "bag"
          ? "Check your bakes and quantities before we send the request."
          : step === "details"
            ? `${pluralize(count, "item")} · ${formatINR(subtotal)}. Maya will confirm the date and final total on WhatsApp.`
            : "Your request is with the bakery. You'll get a confirmation on WhatsApp once it's approved."
      }
      size="md"
      footer={footer}
    >
      {step === "bag" ? (
        <div className="space-y-5">
          {lines.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line-strong bg-paper-warm px-5 py-10 text-center">
              <p className="font-display text-xl font-semibold text-ink">Your bag is empty</p>
              <p className="mt-1.5 text-sm text-muted">Add a bake from the menu and it will wait for you here.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {lines.map((line) => (
                <li
                  key={line.key}
                  className="flex items-center gap-3 rounded-2xl border border-line/80 bg-paper-warm/70 p-2.5 pr-3"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream-deep">
                    {line.image_url ? (
                      <Image src={line.image_url} alt="" fill sizes="64px" className="object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center font-display text-2xl text-brand/50">
                        {line.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[15px] font-semibold leading-snug text-ink">{line.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {line.variant_label} · {formatINR(line.unit_price)} each
                    </p>
                    <div className="mt-2 inline-flex items-center rounded-full border border-line bg-paper p-0.5">
                      <button
                        type="button"
                        onClick={() => setQuantity(line.key, line.quantity - 1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted transition hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                        aria-label={`Decrease ${line.name} quantity`}
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">{line.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity(line.key, line.quantity + 1)}
                        disabled={line.quantity >= 100}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted transition hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-40"
                        aria-label={`Increase ${line.name} quantity`}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2 self-stretch py-0.5">
                    <button
                      type="button"
                      onClick={() => removeLine(line.key)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-faint transition hover:bg-[#fbe4e1] hover:text-[#a33a2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                      aria-label={`Remove ${line.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <span className="mt-auto text-sm font-semibold tabular-nums text-ink">
                      {formatINR(line.unit_price * line.quantity)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {lines.length > 0 ? (
            <>
              <div className="rounded-2xl bg-espresso px-4 py-4 text-paper">
                <div className="flex items-center justify-between text-sm text-paper/65">
                  <span>Items subtotal</span>
                  <span className="font-medium text-paper/85">{formatINR(subtotal)}</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5">
                  <span className="text-[13px] font-semibold">Estimated total</span>
                  <span className="font-display text-2xl font-semibold">{formatINR(subtotal)}</span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-paper/50">
                  No payment now. Customisation or delivery extras are confirmed by Maya before you pay.
                </p>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl bg-sage-soft/70 px-4 py-3 text-[13px] leading-relaxed text-sage">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <p>A request, not a confirmed order yet. Maya checks her baking schedule and replies on WhatsApp.</p>
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      {step === "details" ? (
        <div className="space-y-4">
          {user ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-paper-warm px-3.5 py-2.5 text-xs text-muted ring-1 ring-line/70">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sage-soft text-sage">
                <Check className="h-3.5 w-3.5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                Requesting as <span className="font-semibold text-ink">{signedInName}</span> · {user.email}
              </span>
            </div>
          ) : null}

          <Field label="Your name" htmlFor="checkout-name" error={errors.name}>
            <Input
              id="checkout-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameTouched(true);
                if (errors.name) setErrors((current) => ({ ...current, name: "" }));
              }}
              placeholder="e.g. Aarav Kapoor"
              autoComplete="name"
              invalid={Boolean(errors.name)}
            />
          </Field>

          <Field
            label="WhatsApp number"
            htmlFor="checkout-phone"
            error={errors.phone}
            hint="Maya sends order confirmations and delivery updates here."
          >
            <Input
              id="checkout-phone"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                if (errors.phone) setErrors((current) => ({ ...current, phone: "" }));
              }}
              placeholder="+91 98765 43210"
              inputMode="tel"
              autoComplete="tel"
              invalid={Boolean(errors.phone)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Preferred date" htmlFor="checkout-date" error={errors.date}>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                <Input
                  id="checkout-date"
                  type="date"
                  min={todayInputValue}
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    if (errors.date) setErrors((current) => ({ ...current, date: "" }));
                  }}
                  className="pl-10"
                  invalid={Boolean(errors.date)}
                />
              </div>
            </Field>
            <Field label="Preferred time" htmlFor="checkout-time" error={errors.time}>
              <div className="relative">
                <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                <Input
                  id="checkout-time"
                  type="time"
                  value={time}
                  onChange={(event) => {
                    setTime(event.target.value);
                    if (errors.time) setErrors((current) => ({ ...current, time: "" }));
                  }}
                  className="pl-10"
                  invalid={Boolean(errors.time)}
                />
              </div>
            </Field>
          </div>

          <Field
            label="Anything Maya should know?"
            htmlFor="checkout-notes"
            optional
            error={errors.notes}
            hint="Cake message, flavour tweaks, allergies, delivery area — anything helpful."
          >
            <Textarea
              id="checkout-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="e.g. 'Happy Birthday, Riya' on a chocolate plaque. Less sugar if possible."
              maxLength={650}
              invalid={Boolean(errors.notes)}
            />
          </Field>

          <div className="rounded-2xl border border-line/80 bg-paper-warm/80 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">In this request</p>
            <ul className="mt-2 space-y-1.5">
              {lines.map((line) => (
                <li key={line.key} className="flex items-start justify-between gap-3 text-[13px]">
                  <span className="text-ink">
                    <span className="font-semibold">{line.quantity}×</span> {line.name}
                    <span className="text-muted"> · {line.variant_label}</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums text-muted">
                    {formatINR(line.unit_price * line.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
              <span className="text-sm font-semibold text-ink">Estimated total</span>
              <span className="font-display text-xl font-semibold text-ink">{formatINR(subtotal)}</span>
            </div>
          </div>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
            <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" aria-hidden />
            By sending, you agree to be contacted on WhatsApp about this order. Nothing is charged now.
          </p>
        </div>
      ) : null}

      {step === "success" && createdOrder ? (
        <div className="pb-2 text-center">
          <div className="relative mx-auto mt-1 flex h-20 w-20 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-sage-soft" aria-hidden />
            <span className="absolute inset-2 rounded-full bg-sage/10" aria-hidden />
            <span className="relative inline-flex h-12 w-12 animate-pop items-center justify-center rounded-full bg-sage text-white shadow-[0_10px_24px_-8px_rgba(63,108,85,0.7)]">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
                <path
                  d="M5 12.5l4.2 4.2L19 7"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-draw"
                />
              </svg>
            </span>
          </div>

          <p className="mt-4 font-display text-2xl font-semibold text-ink">
            Thank you{user ? `, ${firstName(user.name)}` : ""}!
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
            Your request is with Maya. She&apos;ll review her baking schedule and confirm on WhatsApp.
          </p>

          <div className="mt-5 rounded-3xl border border-line bg-paper-warm/80 p-4 text-left">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full bg-amber-soft px-2.5 py-1 text-[11px] font-semibold text-amber">
                Pending approval
              </span>
              <span className="text-xs font-semibold text-faint">Request #{shortOrderId(createdOrder.id)}</span>
            </div>
            <p className="mt-3 font-display text-lg font-semibold leading-snug text-ink">
              {createdOrder.items_json.map((item) => `${item.name} (${item.variant_label}) × ${item.quantity}`).join(", ")}
            </p>
            <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Preferred delivery</span>
                <span className="text-right font-medium text-ink">{formatDeliveryLabel(createdOrder.delivery_datetime)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Estimated total</span>
                <span className="font-semibold text-ink">{formatINR(createdOrder.total_price)}</span>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-espresso px-4 py-3.5 text-left text-xs leading-relaxed text-paper/70">
            <span className="font-semibold text-paper">What happens next?</span> Maya approves the request, then sends
            you a WhatsApp confirmation with the final total and pickup or delivery details.
          </div>

          <div className="mt-5 space-y-2.5">
            <Link href="/orders" onClick={handleClose} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-[15px] font-semibold text-white shadow-[0_10px_22px_-10px_rgba(200,75,44,0.65)] transition hover:bg-brand-dark">
              View my orders
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <button
              type="button"
              onClick={handleClose}
              className="h-11 w-full rounded-2xl text-sm font-semibold text-muted transition hover:bg-ink/[0.05] hover:text-ink"
            >
              Keep browsing the menu
            </button>
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}
