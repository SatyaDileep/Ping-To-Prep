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
  Info,
  Lock,
  MessageCircle,
  Phone,
  Quote,
  ReceiptText,
  Send,
  Sparkles,
  SquarePen,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/shell";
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
  formatDate,
  formatDateTime,
  formatDeliveryLabel,
  formatINR,
  formatRelative,
  formatTime,
  shortOrderId,
  toDateInput,
  toTimeInput,
} from "@/lib/format";
import { ORDER_FLOW, ORDER_STATUS_META, SOURCE_META } from "@/lib/status";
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
  pending: "Requested",
  approved: "Approved",
  in_progress: "In the kitchen",
  dispatched: "Dispatched",
  completed: "Completed",
};

const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string; icon: typeof Check }>> = {
  pending: { status: "approved", label: "Approve order", icon: Check },
  approved: { status: "in_progress", label: "Start baking", icon: ChefHat },
  in_progress: { status: "dispatched", label: "Mark as dispatched", icon: Send },
  dispatched: { status: "completed", label: "Mark as completed", icon: Check },
};

const MESSAGE_KIND_LABELS: Record<WhatsAppMessageKind, string> = {
  approved: "Order confirmed",
  in_progress: "Baking in progress",
  dispatched: "Ready / out for delivery",
  completed: "Thank-you note",
  reminder: "Friendly reminder",
};

const MESSAGE_KINDS: WhatsAppMessageKind[] = ["approved", "in_progress", "dispatched", "completed", "reminder"];

function telHref(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

function waChatHref(phone: string) {
  return `https://wa.me/${normalizeWhatsAppPhone(phone)}`;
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
      description="Update contact, delivery or pricing. The items themselves stay as agreed."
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
          <Field label="Extra costs (₹)" htmlFor="edit-extra" optional error={errors.extra} hint={errors.extra ? undefined : "Topper, packaging or delivery added to cost."}>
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

function CostRow({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-6 py-1.5 text-[13px]">
      <span className={muted ? "text-muted" : "text-muted"}>{label}</span>
      <span className="font-medium tabular-nums text-ink">{value}</span>
    </div>
  );
}

export function OrderDetail({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { orders, menu, updateOrder, deleteOrder } = useStore();
  const order = useMemo(() => orders.find((entry) => entry.id === orderId), [orders, orderId]);

  const [busyStatus, setBusyStatus] = useState<OrderStatus | null>(null);
  const [messageKind, setMessageKind] = useState<WhatsAppMessageKind | null>(null);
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
          description="It may have been deleted, or the link is out of date. Your order board has everything that's current."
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
  const itemCost = order.estimated_cost;
  const totalCost = itemCost + order.extra_cost;
  const totalAdjustment = order.total_price - subtotal;
  const profit = order.total_price - totalCost;
  const margin = order.total_price > 0 ? (profit / order.total_price) * 100 : 0;

  const effectiveKind = messageKind ?? defaultMessageKind(order.status);
  const messagePreview = buildWhatsAppMessage(order, effectiveKind);
  const nextStep = NEXT_STEP[order.status];
  const currentIndex = ORDER_FLOW.indexOf(order.status);
  const isClosed = order.status === "rejected" || order.status === "cancelled";
  const customerFirst = firstName(order.customer_name);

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
              window.open(buildWhatsAppUrl({ ...order, status: nextStatus }, "reminder"), "_blank", "noopener,noreferrer"),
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
  const statusMeta = ORDER_STATUS_META[order.status];

  return (
    <>
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 rounded-full py-1 text-[13px] font-semibold text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Order board
      </Link>

      <div className="mt-3">
        <AdminPageHeader
          eyebrow={`Order #${shortOrderId(order.id)} · ${SOURCE_META[order.order_source].label}`}
          title={order.customer_name}
          subtitle={`Requested ${formatRelative(order.created_at)} · ${order.items_json.length === 1 ? "1 bake" : `${order.items_json.length} bakes`} for ${formatDeliveryLabel(order.delivery_datetime)}`}
          actions={
            <>
              <Button variant="secondary" size="md" className="rounded-full" onClick={() => setEditOpen(true)}>
                <SquarePen className="h-4 w-4" aria-hidden />
                Edit
              </Button>
              <WhatsAppButton
                order={order}
                kind={effectiveKind}
                label="Notify on WhatsApp"
                size="md"
                className="rounded-full px-5 shadow-[0_10px_22px_-10px_rgba(31,143,85,0.65)]"
              />
            </>
          }
        />
      </div>

      {/* Pipeline */}
      <section className="mt-6 rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-cream text-muted">
              <Clock className="h-4 w-4" aria-hidden />
            </span>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Order progress</p>
          </div>
          <StatusPill status={order.status} />
        </div>

        <div className="mt-5 grid grid-cols-5 gap-1 sm:gap-2">
          {ORDER_FLOW.map((step, index) => {
            const isFlowStatus = currentIndex >= 0;
            const reached = isFlowStatus && index <= currentIndex;
            const active = isFlowStatus && index === currentIndex;
            const isLast = index === ORDER_FLOW.length - 1;
            const isCurrent = order.status === step;
            return (
              <button
                key={step}
                type="button"
                disabled={Boolean(busyStatus) || isCurrent}
                onClick={() => void changeStatus(step, { announce: step === "approved" || step === "in_progress" || step === "dispatched" || step === "completed" })}
                aria-label={`Set status to ${ORDER_STATUS_META[step].label}`}
                aria-current={isCurrent ? "step" : undefined}
                title={isCurrent ? undefined : `Move to: ${ORDER_STATUS_META[step].label}`}
                className="group relative flex flex-col items-center gap-2 rounded-2xl px-1 pb-2 pt-1 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-default"
              >
                {!isLast ? (
                  <span
                    className={cn(
                      "absolute right-[calc(-50%+21px)] top-[25px] h-[2px] rounded-full transition-colors duration-500 sm:right-[calc(-50%+24px)]",
                      "left-[calc(50%+21px)] sm:left-[calc(50%+24px)]",
                      isFlowStatus && index < currentIndex ? "bg-brand" : isClosed ? "bg-line-strong/60" : "bg-line-strong/70",
                    )}
                    aria-hidden
                  />
                ) : null}
                <span
                  className={cn(
                    "relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full text-[13px] font-bold transition-all duration-300",
                    active
                      ? isLast
                        ? "bg-sage text-white shadow-[0_0_0_5px_rgba(63,108,85,0.16)]"
                        : "bg-brand text-white shadow-[0_0_0_5px_rgba(200,75,44,0.16)]"
                      : reached
                        ? "bg-sage text-white"
                        : isCurrent
                          ? "bg-espresso text-paper"
                          : "border-2 border-line-strong bg-paper text-faint group-enabled:group-hover:border-brand/50 group-enabled:group-hover:text-brand",
                  )}
                  aria-hidden
                >
                  {reached && !active ? <Check className="h-4 w-4" strokeWidth={3} /> : isClosed && isCurrent ? "×" : index + 1}
                </span>
                <span
                  className={cn(
                    "text-[10.5px] font-semibold leading-tight sm:text-xs",
                    active ? "text-ink" : reached ? "text-sage" : isCurrent ? "text-ink" : "text-faint",
                  )}
                >
                  {STEP_LABELS[step]}
                </span>
              </button>
            );
          })}
        </div>

        <div
          className={cn(
            "mt-4 rounded-2xl px-4 py-3 text-[13px] leading-relaxed",
            order.status === "pending"
              ? "bg-amber-soft/70 text-[#745213]"
              : isClosed
                ? "bg-cream text-muted"
                : "bg-paper-warm text-muted ring-1 ring-line/60",
          )}
        >
          <span className="font-semibold text-ink">{statusMeta.label}.</span> {statusMeta.description}
          {order.status === "pending" ? " Approving moves it onto your baking queue." : null}
          {isClosed ? " Use the button below to put it back into pending review if plans change." : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {nextStep ? (
            <Button
              size="md"
              className="flex-1 rounded-2xl sm:flex-none sm:px-5"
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
              className="rounded-2xl"
              loading={busyStatus === "rejected"}
              onClick={() => void changeStatus("rejected")}
            >
              Reject request
            </Button>
          ) : null}

          {order.status === "approved" || order.status === "in_progress" || order.status === "dispatched" ? (
            <Button
              variant="danger-ghost"
              size="md"
              className="rounded-2xl"
              loading={busyStatus === "cancelled"}
              onClick={() => void changeStatus("cancelled")}
            >
              Cancel order
            </Button>
          ) : null}

          {isClosed ? (
            <Button
              variant="secondary"
              size="md"
              className="flex-1 rounded-2xl sm:flex-none"
              loading={busyStatus === "pending"}
              onClick={() => void changeStatus("pending", { announce: false })}
            >
              Restore to pending
            </Button>
          ) : null}

          <span className="hidden text-xs text-faint lg:inline">
            Tip: tap any step to move the order — changes save instantly.
          </span>
        </div>
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.62fr)_minmax(310px,1fr)] xl:items-start">
        {/* Main column */}
        <div className="min-w-0 space-y-5">
          {/* Items & costs */}
          <section className="rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <ReceiptText className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-[1.35rem] font-semibold leading-none text-ink">Items &amp; costs</h2>
                  <p className="mt-1 text-xs text-muted">What was agreed, and what it takes to make it.</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-gold">
                <Lock className="h-3 w-3" aria-hidden />
                Owner only
              </span>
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
                      <p className="mt-1.5 text-[11px] text-faint">
                        Est. cost {formatINR(item.unit_cost)} each · profit{" "}
                        <span className={cn("font-semibold", item.unit_price - item.unit_cost >= 0 ? "text-sage" : "text-[#a33a2c]")}>
                          {formatINR((item.unit_price - item.unit_cost) * item.quantity)}
                        </span>
                      </p>
                    </div>
                    <span className="shrink-0 text-right font-display text-[1.15rem] font-semibold tabular-nums text-ink">
                      {formatINR(item.unit_price * item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-2 rounded-2xl bg-paper-warm p-4 ring-1 ring-line/70 sm:p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Money breakdown</p>
              <div className="mt-2.5 divide-y divide-line/60">
                <CostRow label="Items subtotal" value={formatINR(subtotal)} />
                {Math.abs(totalAdjustment) > 0.5 ? (
                  <CostRow
                    label="Agreed total adjustment"
                    value={`${totalAdjustment > 0 ? "+" : "−"}${formatINR(Math.abs(totalAdjustment))}`}
                  />
                ) : null}
                <CostRow label="Estimated item costs" value={formatINR(itemCost)} />
                {order.extra_cost > 0 ? <CostRow label="Extra costs (topper, packaging, delivery)" value={formatINR(order.extra_cost)} /> : null}
                <CostRow label="Total estimated costs" value={formatINR(totalCost)} />
              </div>

              <div className="mt-3.5 flex items-end justify-between gap-4 border-t border-line pt-3.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-faint">Estimated profit</p>
                  <p className={cn("mt-1 font-display text-[1.85rem] font-semibold leading-none", profit >= 0 ? "text-sage" : "text-[#a33a2c]")}>
                    {formatINR(profit)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-faint">Order total</p>
                  <p className="mt-1 font-display text-[1.85rem] font-semibold leading-none text-ink">{formatINR(order.total_price)}</p>
                </div>
              </div>
              <p
                className={cn(
                  "mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                  margin >= 0 ? "bg-sage-soft text-sage" : "bg-[#fbe4e1] text-[#a33a2c]",
                )}
              >
                <TrendingUp className="h-3.5 w-3.5" aria-hidden />
                {order.total_price > 0 ? `${margin.toFixed(0)}% estimated margin` : "No price set"}
              </p>
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-faint">
                <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
                Item costs come from each menu variant at the time of ordering. Extra costs are added manually. Log real
                spending in Money so your ledger stays honest.
              </p>
            </div>
          </section>

          {/* Notes */}
          <section className="rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-soft text-amber">
                  <MessageCircle className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-[1.35rem] font-semibold leading-none text-ink">Kitchen notes</h2>
                  <p className="mt-1 text-xs text-muted">The little details that make the bake feel personal.</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setEditOpen(true)}>
                <SquarePen className="h-3.5 w-3.5" aria-hidden />
                Edit
              </Button>
            </div>

            {order.notes ? (
              <blockquote className="mt-4 rounded-2xl rounded-tl-md bg-paper-warm px-4 py-3.5 text-[14px] leading-relaxed text-ink ring-1 ring-line/70">
                <Quote className="mb-2 h-4 w-4 text-brand/50" aria-hidden />
                <p className="whitespace-pre-line">{order.notes}</p>
              </blockquote>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-paper-warm/60 px-4 py-6 text-center">
                <p className="text-sm font-semibold text-ink">No notes on this order yet.</p>
                <p className="mt-1 text-xs text-muted">Add a cake message, allergy note or delivery detail if the customer mentioned one.</p>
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
          <section className="rounded-[1.6rem] border border-line/80 bg-paper p-5 shadow-card">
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

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-paper-warm px-3.5 py-3 ring-1 ring-line/60">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">Delivery / pickup</p>
                <p className="mt-1 text-sm font-semibold text-ink">{formatDeliveryLabel(order.delivery_datetime)}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {formatDate(order.delivery_datetime)} · {formatTime(order.delivery_datetime)}
                </p>
              </div>
            </div>
          </section>

          {/* WhatsApp composer */}
          <section className="rounded-[1.6rem] border border-line/80 bg-paper p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#e3f4ea] text-[#1f8f55]">
                  <WhatsAppGlyph className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-[1.25rem] font-semibold leading-none text-ink">WhatsApp update</h2>
                  <p className="mt-1 text-xs text-muted">One tap opens the chat, pre-written.</p>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <Field label="Message type" htmlFor="wa-kind">
                <Select id="wa-kind" value={effectiveKind} onChange={(event) => setMessageKind(event.target.value as WhatsAppMessageKind)}>
                  {MESSAGE_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {MESSAGE_KIND_LABELS[kind]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="mt-3 rounded-2xl rounded-tl-md bg-[#e7f6ec] px-3.5 py-3 text-[13px] leading-relaxed text-[#143d28] ring-1 ring-[#1f8f55]/15">
              <p className="whitespace-pre-line">{messagePreview}</p>
              <p className="mt-2 text-right text-[10px] font-medium text-[#1f8f55]/70">WhatsApp preview · editable after opening</p>
            </div>

            <div className="mt-3.5 space-y-2.5">
              <WhatsAppButton
                order={order}
                kind={effectiveKind}
                label="Send on WhatsApp"
                size="md"
                className="w-full rounded-2xl"
              />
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
          <section className="rounded-[1.6rem] border border-line/80 bg-paper p-5 shadow-card">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Order details</p>
            <dl className="mt-3 space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Order number</dt>
                <dd className="font-semibold tabular-nums text-ink">#{shortOrderId(order.id)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Source</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-ink">
                  {order.order_source === "whatsapp_ocr" ? (
                    <MessageCircle className="h-3.5 w-3.5 text-sage" aria-hidden />
                  ) : order.order_source === "web_request" ? (
                    <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-amber" aria-hidden />
                  )}
                  {SOURCE_META[order.order_source].label}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Requested</dt>
                <dd className="font-medium text-ink">{formatDateTime(order.created_at)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Last updated</dt>
                <dd className="font-medium text-ink">{formatRelative(order.updated_at ?? order.created_at)}</dd>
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
        description="The order disappears from your board, customer history and revenue reports. Any linked expenses stay in your ledger with the order link removed."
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
