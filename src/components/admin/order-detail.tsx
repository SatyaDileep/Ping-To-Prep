"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChefHat,
  Clock,
  Copy,
  MessageCircle,
  Phone,
  Quote,
  ReceiptText,
  Send,
  Sparkles,
  SquarePen,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  OrderActionsMenu,
  OrderPhoneIcon,
  OrderWhatsAppIcon,
} from "@/components/admin/order-card-parts";
import { WhatsAppButton } from "@/components/admin/whatsapp-button";
import {
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Select,
  Sheet,
  StatusPill,
  Textarea,
  buttonStyles,
} from "@/components/ui";
import {
  cn,
  combineLocalDateTime,
  firstName,
  formatDateTime,
  formatDeliveryLabel,
  formatINR,
  formatRelative,
  shortOrderId,
  toDateInput,
  toTimeInput,
} from "@/lib/format";
import { BUSINESS } from "@/lib/config";
import { ORDER_FLOW, ORDER_STATUS_META } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  defaultMessageKind,
  normalizeWhatsAppPhone,
  type WhatsAppMessageKind,
} from "@/lib/whatsapp";

const STEP_LABELS: Partial<Record<(typeof ORDER_FLOW)[number], string>> = {
  pending: "Lead",
  approved: "Approved",
  in_progress: "In the kitchen",
  dispatched: "Dispatched",
  completed: "Completed",
};

const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string; icon: typeof Check }>> = {
  pending: { status: "approved", label: "Confirm", icon: Check },
  approved: { status: "in_progress", label: "Start baking", icon: ChefHat },
  in_progress: { status: "dispatched", label: "Dispatch", icon: Send },
  dispatched: { status: "completed", label: "Complete", icon: Check },
};

const MESSAGE_KIND_LABELS: Record<WhatsAppMessageKind, string> = {
  approved: "Order confirmed",
  in_progress: "Baking in progress",
  dispatched: "Ready / out for delivery",
  completed: "Thank-you note",
  reminder: "Friendly reminder",
  declined: "Politely decline",
  address_request: "Request address location",
  payment_screenshot: "Request payment screenshot",
};

const MESSAGE_KINDS: WhatsAppMessageKind[] = [
  "approved",
  "in_progress",
  "dispatched",
  "completed",
  "reminder",
  "address_request",
  "payment_screenshot",
  "declined",
];

function telHref(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

function waChatHref(phone: string) {
  return `https://api.whatsapp.com/send?phone=${normalizeWhatsAppPhone(phone)}`;
}

function EditOrderSheet({ order, onClose }: { order: Order; onClose: () => void }) {
  const { updateOrder } = useStore();
  const subtotal = useMemo(
    () => order.items_json.reduce((sum, item) => sum + item.unit_price * item.quantity, 0),
    [order.items_json],
  );

  const [name, setName] = useState(order.customer_name);
  const [phone, setPhone] = useState(order.customer_phone);
  const [date, setDate] = useState(() => toDateInput(order.delivery_datetime));
  const [time, setTime] = useState(() => toTimeInput(order.delivery_datetime));
  const [notes, setNotes] = useState(order.notes);
  const [extraText, setExtraText] = useState(String(order.extra_cost ?? 0));
  const [totalTouched, setTotalTouched] = useState(Math.abs(order.total_price - subtotal) > 0.5);
  const [totalText, setTotalText] = useState(String(order.total_price));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const effectiveTotal = totalTouched ? Number(totalText) : subtotal;

  async function handleSave() {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Add the customer's name.";
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 13) next.phone = "Enter a WhatsApp number with 10–13 digits.";
    if (!date) next.date = "Pick a delivery date.";
    if (!time) next.time = "Pick a delivery time.";
    if (extraText.trim() !== "" && (!Number.isFinite(Number(extraText)) || Number(extraText) < 0)) {
      next.extra = "Extra costs can't be negative.";
    }
    if (totalTouched && (totalText.trim() === "" || !Number.isFinite(Number(totalText)) || Number(totalText) < 0)) {
      next.total = "Enter a valid total, or reset it to the items subtotal.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error("A few details need a second look.", { description: Object.values(next)[0] });
      return;
    }

    setSaving(true);
    try {
      await updateOrder(order.id, {
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        delivery_datetime: combineLocalDateTime(date, time),
        notes: notes.trim(),
        extra_cost: Math.max(0, Number(extraText) || 0),
        total_price: Math.round(Math.max(0, effectiveTotal) * 100) / 100,
      });
      toast.success("Order updated.");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the order. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      eyebrow={`Order #${shortOrderId(order.id)}`}
      title="Edit order"
      description="Contact, delivery and pricing."
      size="lg"
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" size="lg" className="flex-1 rounded-2xl" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="lg" className="flex-1 rounded-2xl" loading={saving} onClick={() => void handleSave()}>
            {!saving ? <Check className="h-4 w-4" aria-hidden /> : null}
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer name" htmlFor="edit-name" error={errors.name}>
            <Input
              id="edit-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setErrors((current) => ({ ...current, name: "" }));
              }}
              invalid={Boolean(errors.name)}
            />
          </Field>
          <Field label="WhatsApp number" htmlFor="edit-phone" error={errors.phone}>
            <Input
              id="edit-phone"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setErrors((current) => ({ ...current, phone: "" }));
              }}
              inputMode="tel"
              invalid={Boolean(errors.phone)}
            />
          </Field>
          <Field label="Delivery date" htmlFor="edit-date" error={errors.date}>
            <Input
              id="edit-date"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setErrors((current) => ({ ...current, date: "" }));
              }}
              invalid={Boolean(errors.date)}
            />
          </Field>
          <Field label="Delivery time" htmlFor="edit-time" error={errors.time}>
            <Input
              id="edit-time"
              type="time"
              value={time}
              onChange={(event) => {
                setTime(event.target.value);
                setErrors((current) => ({ ...current, time: "" }));
              }}
              invalid={Boolean(errors.time)}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Extra cost (₹)" htmlFor="edit-extra" optional error={errors.extra} hint={errors.extra ? undefined : "Packaging, topper or delivery."}>
            <Input
              id="edit-extra"
              type="number"
              min={0}
              step="any"
              value={extraText}
              onFocus={(event) => event.target.select()}
              onChange={(event) => {
                setExtraText(event.target.value);
                setErrors((current) => ({ ...current, extra: "" }));
              }}
              invalid={Boolean(errors.extra)}
            />
          </Field>
          <Field
            label="Order total (₹)"
            htmlFor="edit-total"
            error={errors.total}
            hint={
              totalTouched && Math.abs(effectiveTotal - subtotal) > 0.5
                ? `Custom total — items add up to ${formatINR(subtotal)}.`
                : "Following the items subtotal."
            }
          >
            <div className="relative">
              <Input
                id="edit-total"
                type="number"
                min={0}
                step="any"
                value={totalTouched ? totalText : String(subtotal)}
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  setTotalTouched(true);
                  setTotalText(event.target.value.replace(/-/g, ""));
                  setErrors((current) => ({ ...current, total: "" }));
                }}
                className="pr-20"
                invalid={Boolean(errors.total)}
              />
              {totalTouched ? (
                <button
                  type="button"
                  onClick={() => {
                    setTotalTouched(false);
                    setTotalText("");
                    setErrors((current) => ({ ...current, total: "" }));
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-cream px-2.5 py-1.5 text-[11px] font-semibold text-brand transition hover:bg-brand-soft"
                >
                  Reset
                </button>
              ) : (
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-[0.1em] text-faint">
                  Auto
                </span>
              )}
            </div>
          </Field>
        </div>

        <Field label="Kitchen notes" htmlFor="edit-notes" optional>
          <Textarea
            id="edit-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Cake message, allergies, delivery instructions…"
            maxLength={800}
            className="min-h-[100px]"
          />
        </Field>
      </div>
    </Sheet>
  );
}

export function OrderDetail({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { orders, menu, updateOrder, deleteOrder } = useStore();
  const order = useMemo(() => orders.find((entry) => entry.id === orderId), [orders, orderId]);

  const [busyStatus, setBusyStatus] = useState<OrderStatus | null>(null);
  const [messageKind, setMessageKind] = useState<WhatsAppMessageKind | null>(null);
  const [waTone, setWaTone] = useState<"warm" | "playful" | "short">("warm");
  const [customMessage, setCustomMessage] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const imageByMenuId = useMemo(() => {
    const map = new Map<string, string | null>();
    menu.forEach((item) => map.set(item.id, item.image_url));
    return map;
  }, [menu]);

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={ReceiptText}
          title="We couldn't find that order."
          description="It may have been deleted."
          action={
            <Link href="/admin/orders" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to all orders
            </Link>
          }
        />
      </div>
    );
  }

  const subtotal = order.items_json.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  const effectiveKind = messageKind ?? defaultMessageKind(order.status);
  const messagePreview = buildWhatsAppMessage(order, effectiveKind);
  const activeMessage = customMessage ?? messagePreview;
  const nextStep = NEXT_STEP[order.status];
  const currentIndex = ORDER_FLOW.indexOf(order.status);
  const isClosed = order.status === "rejected" || order.status === "cancelled";
  const customerFirst = firstName(order.customer_name);

  async function handleDraftMessage(toneOverride?: "warm" | "playful" | "short") {
    if (!order) return;
    const tone = toneOverride ?? waTone;
    setWaTone(tone);
    setDrafting(true);
    try {
      const response = await fetch("/api/draft-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: effectiveKind,
          tone,
          items: order.items_json.map((item) => `${item.quantity} × ${item.name} (${item.variant_label})`),
          deliveryLabel: formatDeliveryLabel(order.delivery_datetime),
          notes: order.notes || undefined,
          includeReview: effectiveKind === "completed" || effectiveKind === "dispatched",
        }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "Could not craft message right now.");
      }
      const data = (await response.json()) as { message: string };
      let personalized = data.message.replace(/\{\{NAME\}\}/g, customerFirst);
      if (BUSINESS.googleReviewUrl) {
        personalized = personalized.replace(/\{\{REVIEW_URL\}\}/g, BUSINESS.googleReviewUrl);
      }
      setCustomMessage(personalized);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not craft message. Using standard template.");
    } finally {
      setDrafting(false);
    }
  }

  async function changeStatus(nextStatus: OrderStatus, options: { announce?: boolean } = {}) {
    if (!order || busyStatus) return;
    setBusyStatus(nextStatus);
    try {
      await updateOrder(order.id, { status: nextStatus });
      setMessageKind(null);
      if (options.announce) {
        const next = { ...order, status: nextStatus };
        const kind: WhatsAppMessageKind =
          nextStatus === "approved"
            ? "approved"
            : nextStatus === "in_progress"
              ? "in_progress"
              : nextStatus === "dispatched"
                ? "dispatched"
                : "completed";
        const copy: Record<string, string> = {
          approved: `${customerFirst}'s order is approved.`,
          in_progress: `Started baking ${customerFirst}'s order.`,
          dispatched: `${customerFirst}'s order is on the way.`,
          completed: `${customerFirst}'s order is complete.`,
        };
        toast.success(copy[nextStatus] ?? "Status updated.", {
          description: "Send the WhatsApp update while it's fresh.",
          duration: 6500,
          action: {
            label: "Notify on WhatsApp",
            onClick: () => window.open(buildWhatsAppUrl(next, kind), "_blank", "noopener,noreferrer"),
          },
        });
      } else if (nextStatus === "rejected") {
        toast(`${customerFirst}'s request is marked as rejected.`, {
          description: "A gentle WhatsApp message now keeps the relationship warm.",
          duration: 6000,
          action: {
            label: "Open WhatsApp",
            onClick: () =>
              window.open(buildWhatsAppUrl({ ...order, status: nextStatus }, "declined"), "_blank", "noopener,noreferrer"),
          },
        });
      } else if (nextStatus === "cancelled") {
        toast.success("Order cancelled.");
      } else if (nextStatus === "pending") {
        toast.success("Order restored to pending review.");
      } else {
        toast.success("Status updated.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the status. Try again.");
    } finally {
      setBusyStatus(null);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(messagePreview);
      setCopied(true);
      toast.success("Message copied — paste it into WhatsApp.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Your browser blocked clipboard access. Select the text and copy it manually.");
    }
  }

  async function handleDelete() {
    if (!order) return;
    setDeleting(true);
    try {
      await deleteOrder(order.id);
      toast.success("Order deleted.");
      router.push("/admin/orders");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete the order. Try again.");
      setDeleting(false);
    }
  }

  const phoneDigits = order.customer_phone.replace(/\D/g, "");

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/admin/orders"
          className="inline-flex h-9 items-center gap-1.5 rounded-full pr-2 text-[13px] font-semibold text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Orders
        </Link>
        <div className="flex items-center gap-1.5">
          <span className="mr-1 hidden text-[11px] font-bold uppercase tracking-[0.14em] text-faint sm:inline">
            #{shortOrderId(order.id)}
          </span>
          <OrderPhoneIcon name={order.customer_name} phone={order.customer_phone} className="h-9 w-9" />
          <OrderWhatsAppIcon order={order} kind={effectiveKind} className="h-9 w-9" />
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label="Edit order"
            title="Edit order"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line/70 bg-white/70 text-muted transition-colors hover:border-line-strong hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <SquarePen className="h-4 w-4" aria-hidden />
          </button>
          <OrderActionsMenu
            order={order}
            cancelling={busyStatus === "cancelled"}
            onCancel={() => void changeStatus("cancelled")}
            className="h-9 w-9"
          />
        </div>
      </div>

      <div className="mt-2 min-w-0">
        <h1 className="font-display text-[1.85rem] font-semibold leading-[1.06] tracking-[-0.028em] text-ink sm:text-[2.3rem]">
          {order.customer_name}
        </h1>
        <p className="mt-1 text-sm text-muted">
          <span className="sm:hidden">#{shortOrderId(order.id)} · </span>
          {formatRelative(order.created_at)} · {formatDeliveryLabel(order.delivery_datetime)}
        </p>
      </div>

      {/* Horizontal chevron progress pipeline */}
      <section className="mt-5 rounded-[1.5rem] glass-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-cream text-muted">
              <Clock className="h-3.5 w-3.5" aria-hidden />
            </span>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Order progress</p>
          </div>
          <StatusPill status={order.status} />
        </div>

        <ol className="mt-4 grid grid-cols-5 items-start">
          {ORDER_FLOW.map((step, index) => {
            const isFlowStatus = currentIndex >= 0;
            const reached = isFlowStatus && index <= currentIndex;
            const active = isFlowStatus && index === currentIndex;
            const isLast = index === ORDER_FLOW.length - 1;
            const isFirst = index === 0;
            const isCurrent = order.status === step;
            const shortLabel =
              step === "in_progress"
                ? "Baking"
                : step === "dispatched"
                  ? "Sent"
                  : step === "completed"
                    ? "Done"
                    : STEP_LABELS[step];
            return (
              <li key={step} className="relative flex min-w-0 flex-col items-center">
                {!isFirst ? (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-0 right-1/2 top-4 h-[2px] -translate-y-1/2",
                      isFlowStatus && index <= currentIndex ? "bg-sage" : "bg-line",
                    )}
                  />
                ) : null}
                {!isLast ? (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-1/2 right-0 top-4 h-[2px] -translate-y-1/2",
                      isFlowStatus && index < currentIndex ? "bg-sage" : "bg-line",
                    )}
                  />
                ) : null}
                <button
                  type="button"
                  disabled={Boolean(busyStatus) || isCurrent}
                  onClick={() =>
                    void changeStatus(step, {
                      announce:
                        step === "approved" || step === "in_progress" || step === "dispatched" || step === "completed",
                    })
                  }
                  aria-label={`Set status to ${ORDER_STATUS_META[step].label}`}
                  aria-current={isCurrent ? "step" : undefined}
                  title={isCurrent ? undefined : `Move to: ${ORDER_STATUS_META[step].label}`}
                  className="group relative z-10 flex w-full flex-col items-center gap-1.5 rounded-xl px-0.5 py-0.5 text-center transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-default"
                >
                  <span
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors",
                      active
                        ? isLast
                          ? "bg-sage text-white shadow-sm ring-4 ring-sage-soft"
                          : "bg-brand text-white shadow-sm ring-4 ring-brand-soft"
                        : reached
                          ? "bg-sage text-white"
                          : isCurrent
                            ? "bg-espresso text-paper"
                            : "bg-cream-deep text-muted group-hover:bg-line/70 group-hover:text-ink",
                    )}
                  >
                    {reached && !active ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden />
                    ) : isClosed && isCurrent ? (
                      "×"
                    ) : (
                      <span className="tabular-nums">{index + 1}</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "w-full truncate text-[10.5px] leading-tight sm:text-[11px]",
                      active ? "font-bold text-ink" : reached ? "font-semibold text-sage" : "font-medium text-muted",
                    )}
                  >
                    {shortLabel}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {nextStep ? (
            <Button
              size="md"
              className="flex-1 rounded-full sm:flex-none sm:px-5"
              loading={busyStatus === nextStep.status}
              onClick={() =>
                void changeStatus(nextStep.status, {
                  announce: nextStep.status === "approved" || nextStep.status === "in_progress" || nextStep.status === "dispatched" || nextStep.status === "completed",
                })
              }
            >
              {busyStatus !== nextStep.status ? <nextStep.icon className="h-4 w-4" aria-hidden /> : null}
              {busyStatus === nextStep.status ? "Updating…" : nextStep.label}
            </Button>
          ) : null}

          {order.status === "pending" ? (
            <Button
              variant="danger-ghost"
              size="md"
              className="rounded-full"
              loading={busyStatus === "rejected"}
              onClick={() => void changeStatus("rejected")}
            >
              Reject
            </Button>
          ) : null}

          {isClosed ? (
            <Button
              variant="secondary"
              size="md"
              className="flex-1 rounded-full sm:flex-none"
              loading={busyStatus === "pending"}
              onClick={() => void changeStatus("pending", { announce: false })}
            >
              Restore to pending
            </Button>
          ) : null}
        </div>
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.62fr)_minmax(310px,1fr)] xl:items-start">
        {/* Main column */}
        <div className="min-w-0 space-y-5">
          {/* Items & costs */}
          <section className="rounded-[1.6rem] glass-card p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <ReceiptText className="h-4 w-4" aria-hidden />
                </span>
                <h2 className="font-display text-[1.35rem] font-semibold leading-none text-ink">Order items</h2>
              </div>
            </div>

            <ul className="mt-5 divide-y divide-line/70">
              {order.items_json.map((item, index) => {
                const image = item.menu_item_id ? imageByMenuId.get(item.menu_item_id) : null;
                return (
                  <li key={`${item.name}-${index}`} className="flex items-start gap-3 py-3.5 first:pt-0">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-cream-deep">
                      {image ? (
                        <Image src={image} alt="" fill sizes="56px" className="object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center font-display text-xl text-brand/50">
                          {item.name.charAt(0)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-[1.08rem] font-semibold leading-snug text-ink">{item.name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {item.variant_label} · {item.quantity} × {formatINR(item.unit_price)}
                      </p>
                      {item.notes ? (
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                          <Quote className="mt-0.5 h-3 w-3 shrink-0 text-brand/60" aria-hidden />
                          {item.notes}
                        </p>
                      ) : null}
                    </div>
                    <span className="shrink-0 text-right font-display text-[1.15rem] font-semibold tabular-nums text-ink">
                      {formatINR(item.unit_price * item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-3 flex items-end justify-between gap-4 rounded-2xl bg-white/45 px-4 py-3.5 ring-1 ring-line/70">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-faint">Total</p>
                {order.extra_cost > 0 ? (
                  <p className="mt-1 text-xs text-muted">
                    Items {formatINR(subtotal)} · Extra cost {formatINR(order.extra_cost)}
                  </p>
                ) : null}
              </div>
              <p className="shrink-0 font-display text-[1.7rem] font-semibold leading-none tabular-nums text-ink">
                {formatINR(order.total_price)}
              </p>
            </div>
          </section>

          {/* Notes */}
          <section className="rounded-[1.6rem] glass-card p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-soft text-amber">
                  <MessageCircle className="h-4 w-4" aria-hidden />
                </span>
                <h2 className="font-display text-[1.35rem] font-semibold leading-none text-ink">Kitchen notes</h2>
              </div>
              <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setEditOpen(true)}>
                <SquarePen className="h-3.5 w-3.5" aria-hidden />
                Edit
              </Button>
            </div>

            {order.notes ? (
              <blockquote className="mt-4 rounded-2xl rounded-tl-md bg-white/45 px-4 py-3.5 text-[14px] leading-relaxed text-ink ring-1 ring-line/70">
                <Quote className="mb-2 h-4 w-4 text-brand/50" aria-hidden />
                <p className="whitespace-pre-line">{order.notes}</p>
              </blockquote>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-white/35 px-4 py-6 text-center">
                <p className="text-sm font-semibold text-ink">No notes on this order.</p>
                <Button variant="secondary" size="sm" className="mt-3 rounded-full" onClick={() => setEditOpen(true)}>
                  <SquarePen className="h-3.5 w-3.5" aria-hidden />
                  Add notes
                </Button>
              </div>
            )}
          </section>
        </div>

        {/* Side column */}
        <aside className="min-w-0 space-y-5">
          {/* Customer */}
          <section className="rounded-[1.6rem] glass-card p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Customer</p>
            <div className="mt-3.5 flex items-center gap-3.5">
              <Avatar name={order.customer_name} size="lg" tone="warm" />
              <div className="min-w-0">
                <p className="truncate font-display text-[1.25rem] font-semibold leading-tight text-ink">{order.customer_name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
                  <Phone className="h-3.5 w-3.5 text-faint" aria-hidden />
                  {order.customer_phone || "No number saved"}
                </p>
              </div>
            </div>

            {phoneDigits.length >= 10 ? (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <a href={telHref(order.customer_phone)} className={buttonStyles({ variant: "secondary", size: "md", className: "rounded-2xl" })}>
                  <Phone className="h-4 w-4 text-brand" aria-hidden />
                  Call
                </a>
                <a
                  href={waChatHref(order.customer_phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({ variant: "secondary", size: "md", className: "rounded-2xl" })}
                >
                  <WhatsAppGlyph className="h-4 w-4 text-[#1f8f55]" />
                  Chat
                </a>
              </div>
            ) : (
              <p className="mt-4 rounded-2xl bg-amber-soft/70 px-3.5 py-2.5 text-xs leading-relaxed text-[#745213]">
                Add a WhatsApp number so you can send confirmations in one tap.{" "}
                <button type="button" onClick={() => setEditOpen(true)} className="font-semibold underline underline-offset-2">
                  Edit order
                </button>
              </p>
            )}

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-white/45 px-3.5 py-3 ring-1 ring-line/60">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">Delivery / pickup</p>
                <p className="mt-1 text-sm font-semibold text-ink">{formatDeliveryLabel(order.delivery_datetime)}</p>
              </div>
            </div>
          </section>

          {/* WhatsApp composer */}
          <section className="rounded-[1.6rem] glass-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#e3f4ea] text-[#1f8f55]">
                  <WhatsAppGlyph className="h-4 w-4" />
                </span>
                <h2 className="font-display text-[1.25rem] font-semibold leading-none text-ink">WhatsApp update</h2>
              </div>
            </div>

            <div className="mt-4">
              <Field label="Message type" htmlFor="wa-kind">
                <Select
                  id="wa-kind"
                  value={effectiveKind}
                  onChange={(event) => {
                    setMessageKind(event.target.value as WhatsAppMessageKind);
                    setCustomMessage(null);
                  }}
                >
                  {MESSAGE_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {MESSAGE_KIND_LABELS[kind]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full bg-cream p-0.5 ring-1 ring-line/60">
                {(["warm", "playful", "short"] as const).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setWaTone(tone)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors",
                      waTone === tone ? "bg-espresso text-paper shadow-xs" : "text-muted hover:text-ink",
                    )}
                  >
                    {tone}
                  </button>
                ))}
              </div>
              <Button
                variant="secondary"
                size="sm"
                loading={drafting}
                onClick={() => void handleDraftMessage()}
                className="h-8 rounded-full px-3 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
                {customMessage ? "Rewrite" : "Craft note"}
              </Button>
            </div>

            <div className="mt-3 rounded-2xl rounded-tl-md bg-[#e7f6ec] p-2.5 ring-1 ring-[#1f8f55]/15">
              <textarea
                value={activeMessage}
                onChange={(event) => setCustomMessage(event.target.value)}
                rows={4}
                aria-label="WhatsApp message text"
                className="w-full resize-y bg-transparent px-1 py-0.5 text-[13px] leading-relaxed text-[#143d28] focus:outline-none"
              />
            </div>

            <div className="mt-3.5 space-y-2.5">
              {phoneDigits.length >= 10 ? (
                <a
                  href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(activeMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({ size: "md", className: "w-full rounded-2xl" })}
                >
                  <WhatsAppGlyph className="h-4 w-4" />
                  Send on WhatsApp
                </a>
              ) : (
                <WhatsAppButton
                  order={order}
                  kind={effectiveKind}
                  label="Send on WhatsApp"
                  size="md"
                  className="w-full rounded-2xl"
                />
              )}
              <Button variant="secondary" size="md" className="w-full rounded-2xl" onClick={() => void handleCopy()}>
                {copied ? <Check className="h-4 w-4 text-sage" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied ? "Copied" : "Copy message"}
              </Button>
            </div>
            {phoneDigits.length < 10 ? (
              <p className="mt-2.5 text-[11px] leading-relaxed text-amber">
                This order has no valid WhatsApp number. Add one via Edit to enable one-tap sending.
              </p>
            ) : null}
          </section>

          {/* Order info */}
          <section className="rounded-[1.6rem] glass-card p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Order details</p>
            <dl className="mt-3 space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Order number</dt>
                <dd className="font-semibold tabular-nums text-ink">#{shortOrderId(order.id)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Requested</dt>
                <dd className="font-medium text-ink">{formatDateTime(order.created_at)}</dd>
              </div>
            </dl>
            <div className="mt-4 border-t border-line/70 pt-3.5">
              <Button
                variant="danger-ghost"
                size="sm"
                className="w-full rounded-xl"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                Delete order
              </Button>
            </div>
          </section>
        </aside>
      </div>

      {editOpen ? <EditOrderSheet order={order} onClose={() => setEditOpen(false)} /> : null}

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete ${firstName(order.customer_name)}'s order?`}
        description="It is removed from your board and reports."
        confirmLabel="Delete order"
        cancelLabel="Keep order"
      />
    </>
  );
}

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.05-.52-.099-.148-.67-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}
