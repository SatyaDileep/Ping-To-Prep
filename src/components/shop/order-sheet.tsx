"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, Field, Input, Sheet, Textarea, buttonStyles } from "@/components/ui";
import { useCart } from "@/lib/cart";
import { BUSINESS, FEATURES } from "@/lib/config";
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
import { buildCustomerOrderMessage, buildCustomerOrderUrl } from "@/lib/whatsapp";

type Step = "bag" | "details" | "sent";
type SubmitMode = "whatsapp" | "direct";

interface SentSummary {
  customerName: string;
  customerPhone: string;
  deliveryLabel: string;
  itemCount: number;
  subtotal: number;
}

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

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.05-.52-.099-.148-.67-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export function OrderSheet() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, ready, submitOrderRequest } = useStore();
  const {
    lines,
    count,
    subtotal,
    hydrated,
    isCheckoutOpen,
    openCheckout,
    closeCheckout,
    setQuantity,
    removeLine,
    clear,
  } = useCart();

  const [step, setStep] = useState<Step>("bag");
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(tomorrowInput);
  const [time, setTime] = useState(defaultTimeInput);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savingMode, setSavingMode] = useState<SubmitMode | null>(null);
  const [sentMode, setSentMode] = useState<SubmitMode>("whatsapp");
  const [sentSummary, setSentSummary] = useState<SentSummary | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const saving = savingMode !== null;

  const todayInputValue = useMemo(() => toDateInput(new Date()), []);

  useEffect(() => {
    if (!hydrated || !ready) return;
    if (searchParams.get("checkout") !== "1") return;
    if (count > 0) {
      openCheckout();
      setStep("bag");
    }
    router.replace("/", { scroll: false });
  }, [hydrated, ready, searchParams, count, openCheckout, router]);

  useEffect(() => {
    if (step === "details" && user && !nameTouched) setName(user.name);
  }, [step, user, nameTouched]);

  function resetCheckoutState() {
    setStep("bag");
    setCreatedOrder(null);
    setSentSummary(null);
    setSentMode("whatsapp");
    setWaUrl(null);
    setNotes("");
    setErrors({});
    setSavingMode(null);
  }

  function handleClose() {
    closeCheckout();
    if (step === "sent") {
      window.setTimeout(resetCheckoutState, 260);
    }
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

  async function handleSubmit(openWhatsApp: boolean) {
    if (!validate() || saving) return;
    const mode: SubmitMode = openWhatsApp ? "whatsapp" : "direct";
    setSavingMode(mode);

    const deliveryIso = combineLocalDateTime(date, time);
    const deliveryLabel = formatDeliveryLabel(deliveryIso);
    const summarySnapshot: SentSummary = {
      customerName: name.trim(),
      customerPhone: phone.trim(),
      deliveryLabel,
      itemCount: count,
      subtotal,
    };
    const message = buildCustomerOrderMessage({
      customerName: summarySnapshot.customerName,
      customerPhone: summarySnapshot.customerPhone,
      deliveryLabel,
      notes: notes.trim(),
      lines: lines.map((line) => ({
        name: line.name,
        variantLabel: line.variant_label,
        quantity: line.quantity,
        unitPrice: line.unit_price,
      })),
      subtotal,
    });
    const url = buildCustomerOrderUrl(message);
    setWaUrl(url);
    if (openWhatsApp) {
      // Open WhatsApp in the same tap, so the browser does not block the new tab.
      window.open(url, "_blank", "noopener,noreferrer");
    }

    const request = {
      customer_name: summarySnapshot.customerName,
      customer_phone: summarySnapshot.customerPhone,
      delivery_datetime: deliveryIso,
      notes: notes.trim(),
      items: lines.map((line) => ({
        menu_item_id: line.menu_item_id,
        variant_label: line.variant_label,
        quantity: line.quantity,
      })),
    };

    try {
      const order = await submitOrderRequest(request);
      setCreatedOrder(order);
      setSentMode(mode);
      setSentSummary(summarySnapshot);
      clear();
      setStep("sent");
      setNameTouched(false);
    } catch (error) {
      if (openWhatsApp) {
        setCreatedOrder(null);
        setSentMode("whatsapp");
        setSentSummary(summarySnapshot);
        clear();
        setStep("sent");
        setNameTouched(false);
        toast.error("Opened WhatsApp, but couldn't save a copy in Orders.");
      } else {
        toast.error(
          error instanceof Error ? error.message : "Couldn't save your order request. Please try WhatsApp instead.",
        );
      }
    } finally {
      setSavingMode(null);
    }
  }

  const confirmedFirstName = firstName(sentSummary?.customerName || user?.name || "");
  const sheetTitle =
    step === "bag"
      ? "Your order"
      : step === "details"
        ? "Your details"
        : sentMode === "direct"
          ? confirmedFirstName
            ? `Got it, ${confirmedFirstName}.`
            : "Request received."
          : "Tap send in WhatsApp";
  const sheetEyebrow =
    step === "bag"
      ? "Step 1 of 2"
      : step === "details"
        ? "Step 2 of 2"
        : sentMode === "direct"
          ? "Request saved"
          : createdOrder
            ? "Saved · WhatsApp"
            : "WhatsApp";
  const sheetDescription =
    step === "bag"
      ? "Check your items and quantities."
      : step === "details"
        ? `${pluralize(count, "item")} · ${formatINR(subtotal)}. No payment now.`
        : undefined;

  const footer =
    step === "sent" ? undefined : step === "bag" ? (
      count === 0 ? (
        <Button size="lg" variant="secondary" className="w-full" onClick={handleClose}>
          Back to the menu
        </Button>
      ) : (
        <Button size="lg" className="w-full" onClick={() => setStep("details")}>
          Add your details
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      )
    ) : (
      <div className="space-y-2">
        <div className="flex gap-2.5">
          <Button variant="secondary" size="lg" onClick={() => setStep("bag")} disabled={saving} aria-label="Back to order">
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            variant="whatsapp"
            size="lg"
            className="flex-1"
            loading={savingMode === "whatsapp"}
            disabled={savingMode === "direct"}
            onClick={() => void handleSubmit(true)}
          >
            {savingMode !== "whatsapp" ? <WhatsAppGlyph className="h-4 w-4" /> : null}
            {savingMode === "whatsapp" ? "Opening…" : "Send on WhatsApp"}
          </Button>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSubmit(false)}
          className="w-full py-1.5 text-center text-xs font-semibold text-muted underline underline-offset-4 transition hover:text-ink disabled:opacity-50"
        >
          {savingMode === "direct" ? "Saving your request…" : "Or request without WhatsApp (saves to our orders)"}
        </button>
      </div>
    );

  if (!FEATURES.storefrontOrdering) return null;

  return (
    <Sheet
      open={isCheckoutOpen}
      onClose={handleClose}
      title={sheetTitle}
      eyebrow={sheetEyebrow}
      description={sheetDescription}
      size="md"
      footer={footer}
    >
      {step === "bag" ? (
        <div key="bag" className="animate-rise space-y-5">
          {lines.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-white/45 px-5 py-9 text-center">
              <div className="animate-settle mb-2 h-32 w-32">
                <Image
                  src="/images/ui/empty-bag.webp"
                  alt="Empty pastry box lined with parchment paper"
                  width={128}
                  height={128}
                  unoptimized
                  className="h-full w-full select-none object-contain"
                />
              </div>
              <p className="font-display text-xl font-semibold text-ink">Your box is empty</p>
              <p className="mt-1.5 max-w-xs text-sm text-muted">Add a bake from the menu and it will wait for you here.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {lines.map((line) => (
                <li
                  key={line.key}
                  className="flex items-center gap-3 rounded-2xl glass-soft p-2.5 pr-3"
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
                    <div className="mt-2 inline-flex items-center rounded-full glass-chip p-0.5">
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
            <div className="glass-pill-dark rounded-[1.5rem] px-4 py-4 text-paper">
              <div className="flex items-center justify-between text-sm text-paper/65">
                <span>Items subtotal</span>
                <span className="font-medium text-paper/85">{formatINR(subtotal)}</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5">
                <span className="text-[13px] font-semibold">Estimated total</span>
                <span className="font-display text-2xl font-semibold">{formatINR(subtotal)}</span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-paper/50">
                No payment now. Next, share your details with {BUSINESS.ownerFirstName}.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {step === "details" ? (
        <div key="details" className="animate-rise space-y-4">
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
            hint={`${BUSINESS.ownerFirstName} replies here to confirm the order.`}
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <Field label="Preferred date" htmlFor="checkout-date" error={errors.date}>
                <Input
                  id="checkout-date"
                  type="date"
                  min={todayInputValue}
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    if (errors.date) setErrors((current) => ({ ...current, date: "" }));
                  }}
                  className="w-full min-w-0 max-w-full appearance-none"
                  invalid={Boolean(errors.date)}
                />
              </Field>
            </div>
            <div className="min-w-0">
              <Field label="Preferred time" htmlFor="checkout-time" error={errors.time}>
                <Input
                  id="checkout-time"
                  type="time"
                  value={time}
                  onChange={(event) => {
                    setTime(event.target.value);
                    if (errors.time) setErrors((current) => ({ ...current, time: "" }));
                  }}
                  className="w-full min-w-0 max-w-full appearance-none"
                  invalid={Boolean(errors.time)}
                />
              </Field>
            </div>
          </div>

          <Field
            label={`Anything ${BUSINESS.ownerFirstName} should know?`}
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

          <div className="rounded-2xl glass-soft px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Your order</p>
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

          <p className="flex items-start gap-2 rounded-2xl border border-white/70 bg-[#e7f6ec]/80 px-4 py-3 text-xs leading-relaxed text-[#143d28] backdrop-blur-md">
            <WhatsAppGlyph className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1f8f55]" />
            Tapping Send on WhatsApp opens a pre-filled chat with {BUSINESS.ownerFirstName}. Or request below without leaving the page.
          </p>
        </div>
      ) : null}

      {step === "sent" ? (
        <div key="sent" className="animate-rise pb-2 text-center">
          <div className="relative mx-auto mt-1 flex h-32 w-32 items-center justify-center sm:h-36 sm:w-36">
            <Image
              src="/images/ui/order-confirmed.webp"
              alt="Wrapped bakery gift box"
              width={144}
              height={144}
              unoptimized
              className="animate-settle animate-float-soft h-full w-full select-none object-contain"
            />
            <span
              className={
                sentMode === "whatsapp"
                  ? "animate-pop absolute bottom-2 right-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#1f8f55] text-white ring-4 ring-white/90 shadow-[0_10px_24px_-8px_rgba(31,143,85,0.65)]"
                  : "animate-pop absolute bottom-2 right-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-sage text-white ring-4 ring-white/90 shadow-[0_10px_24px_-8px_rgba(63,108,85,0.65)]"
              }
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
                <path
                  d="M5 12.5l4.2 4.2L19 7"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-draw"
                />
              </svg>
            </span>
          </div>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            {sentMode === "direct" ? (
              <>
                {BUSINESS.ownerFirstName} has your request and will confirm your final total and time on{" "}
                <span className="font-semibold text-ink">{sentSummary?.customerPhone || phone}</span>.
              </>
            ) : (
              <>
                Your message is pre-filled for {BUSINESS.ownerFirstName}. Just tap send in WhatsApp — she&apos;ll confirm
                your final total and time there.
              </>
            )}
          </p>

          {sentSummary ? (
            <div className="mt-5 rounded-2xl glass-soft px-4 py-3.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-faint">
                  {createdOrder ? `Order #${shortOrderId(createdOrder.id)}` : "Order summary"}
                </span>
                <span className="rounded-full bg-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber">
                  Pending confirmation
                </span>
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-3 border-t border-line/70 pt-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink">{sentSummary.deliveryLabel}</p>
                  <p className="mt-0.5 text-xs text-muted">{pluralize(sentSummary.itemCount, "item")} · No payment now</p>
                </div>
                <span className="shrink-0 font-display text-xl font-semibold leading-none text-ink">
                  {formatINR(sentSummary.subtotal)}
                </span>
              </div>
            </div>
          ) : null}

          {sentMode === "whatsapp" && !createdOrder ? (
            <p className="mt-3 text-xs text-amber">
              Couldn&apos;t save a backup copy here, but your WhatsApp message has all the details.
            </p>
          ) : null}

          <div className="mt-6 space-y-2.5">
            {sentMode === "whatsapp" ? (
              <>
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonStyles({ variant: "whatsapp", size: "lg", className: "h-12 w-full rounded-2xl" })}
                  >
                    <WhatsAppGlyph className="h-4 w-4" />
                    Open WhatsApp again
                  </a>
                ) : null}
                <Button variant="secondary" size="lg" className="h-11 w-full rounded-2xl" onClick={handleClose}>
                  Back to menu
                </Button>
              </>
            ) : (
              <>
                <Button variant="primary" size="lg" className="h-12 w-full rounded-2xl" onClick={handleClose}>
                  Back to menu
                </Button>
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonStyles({ variant: "secondary", size: "lg", className: "h-11 w-full rounded-2xl" })}
                  >
                    <WhatsAppGlyph className="h-4 w-4 text-[#1f8f55]" />
                    Message {BUSINESS.ownerFirstName} on WhatsApp
                  </a>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}
