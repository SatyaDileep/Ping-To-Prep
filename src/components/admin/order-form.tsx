"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  IndianRupee,
  Minus,
  Phone,
  Plus,
  ReceiptText,
  Save,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button, Field, Input, Segmented, Select, Textarea } from "@/components/ui";
import { cn, combineLocalDateTime, formatINR, pluralize, toDateInput } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order, OrderItem, OrderSource } from "@/lib/types";

export interface FormLine {
  key: string;
  menu_item_id: string | null;
  name: string;
  variant_label: string;
  quantity: number;
  unit_price: number;
  unit_cost: number;
}

export interface OrderFormInitial {
  customer_name?: string;
  customer_phone?: string;
  date?: string;
  time?: string;
  notes?: string;
  lines?: FormLine[];
  totalOverride?: number | null;
  extraCost?: number;
  status?: "pending" | "approved";
}

export interface OrderFormProps {
  source: OrderSource;
  defaultStatus?: "pending" | "approved";
  initial?: OrderFormInitial;
  onSaved: (order: Order) => void;
  onCancel?: () => void;
  cancelLabel?: string;
  saveLabel?: string;
}

function tomorrowInput() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toDateInput(date);
}

function toNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function validPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13;
}

let lineKeySeed = 0;

/** Only called from event handlers (add line), never during render. */
function newLineKey() {
  lineKeySeed += 1;
  return `form-line-${Date.now().toString(36)}-${lineKeySeed}`;
}

function primaryVariant(item: { variants: Array<{ label: string; selling_price: number; base_estimated_cost?: number }>; variant_label: string; selling_price: number; base_estimated_cost?: number }) {
  return (
    item.variants[0] ?? {
      label: item.variant_label,
      selling_price: item.selling_price,
      base_estimated_cost: item.base_estimated_cost ?? 0,
    }
  );
}

function QuantityStepper({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  label: string;
}) {
  return (
    <div className="flex h-12 items-center justify-between rounded-2xl border border-line bg-paper px-1.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        aria-label={`Decrease ${label} quantity`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden />
      </button>
      <span className="min-w-8 text-center text-[15px] font-semibold tabular-nums text-ink" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(100, value + 1))}
        disabled={value >= 100}
        aria-label={`Increase ${label} quantity`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}

export function OrderForm({
  source,
  defaultStatus = "approved",
  initial,
  onSaved,
  onCancel,
  cancelLabel = "Cancel",
  saveLabel = "Save order",
}: OrderFormProps) {
  const { menu, createOrder } = useStore();
  const menuItems = useMemo(() => menu.filter((item) => !item.is_archived), [menu]);

  const [lines, setLines] = useState<FormLine[]>(() => {
    if (initial?.lines) {
      return initial.lines.map((line, index) => ({ ...line, key: line.key || `initial-${index}` }));
    }
    const first = menuItems.find((item) => item.is_available) ?? menuItems[0];
    if (!first) return [];
    const variant = primaryVariant(first);
    return [
      {
        key: "initial-0",
        menu_item_id: first.id,
        name: first.name,
        variant_label: variant.label,
        quantity: 1,
        unit_price: variant.selling_price,
        unit_cost: variant.base_estimated_cost ?? 0,
      },
    ];
  });

  const [name, setName] = useState(initial?.customer_name ?? "");
  const [phone, setPhone] = useState(initial?.customer_phone ?? "");
  const [date, setDate] = useState(initial?.date ?? tomorrowInput());
  const [time, setTime] = useState(initial?.time ?? "17:00");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [extraText, setExtraText] = useState(String(initial?.extraCost ?? 0));
  const [totalTouched, setTotalTouched] = useState(initial?.totalOverride !== null && initial?.totalOverride !== undefined);
  const [totalText, setTotalText] = useState(
    initial?.totalOverride !== null && initial?.totalOverride !== undefined ? String(initial.totalOverride) : "",
  );
  const [status, setStatus] = useState<"pending" | "approved">(initial?.status ?? defaultStatus);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const todayInput = useMemo(() => toDateInput(new Date()), []);

  const subtotal = lines.reduce((sum, line) => sum + Math.max(0, line.unit_price) * Math.max(1, line.quantity), 0);
  const itemCost = lines.reduce((sum, line) => sum + Math.max(0, line.unit_cost) * Math.max(1, line.quantity), 0);
  const extraCost = Math.max(0, toNumber(extraText));
  const parsedOverride = totalTouched && totalText.trim() !== "" ? toNumber(totalText) : null;
  const orderTotal = totalTouched && parsedOverride !== null ? parsedOverride : subtotal;
  const totalEstimatedCost = itemCost + extraCost;
  const estimatedProfit = orderTotal - totalEstimatedCost;
  const margin = orderTotal > 0 ? (estimatedProfit / orderTotal) * 100 : 0;
  const totalDiffers = totalTouched && parsedOverride !== null && parsedOverride !== subtotal;

  function clearError(key: string) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateLine(key: string, patch: Partial<FormLine>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
    clearError(`line-${key}`);
  }

  function selectMenuItem(key: string, value: string) {
    if (value === "__custom") {
      updateLine(key, {
        menu_item_id: null,
        name: "",
        variant_label: "",
        unit_price: 0,
        unit_cost: 0,
      });
      return;
    }
    const item = menuItems.find((entry) => entry.id === value);
    if (!item) return;
    const variant = primaryVariant(item);
    updateLine(key, {
      menu_item_id: item.id,
      name: item.name,
      variant_label: variant.label,
      unit_price: variant.selling_price,
      unit_cost: variant.base_estimated_cost ?? item.base_estimated_cost ?? 0,
    });
  }

  function selectVariant(key: string, label: string) {
    const line = lines.find((entry) => entry.key === key);
    if (!line?.menu_item_id) return;
    const item = menuItems.find((entry) => entry.id === line.menu_item_id);
    const variant = item?.variants.find((entry) => entry.label === label);
    if (!variant) return;
    updateLine(key, {
      variant_label: variant.label,
      unit_price: variant.selling_price,
      unit_cost: variant.base_estimated_cost ?? 0,
    });
  }

  function addLine(kind: "menu" | "custom") {
    const key = newLineKey();
    if (kind === "menu") {
      const first = menuItems.find((item) => item.is_available) ?? menuItems[0];
      if (first) {
        const variant = primaryVariant(first);
        setLines((current) => [
          ...current,
          {
            key,
            menu_item_id: first.id,
            name: first.name,
            variant_label: variant.label,
            quantity: 1,
            unit_price: variant.selling_price,
            unit_cost: variant.base_estimated_cost ?? 0,
          },
        ]);
        return;
      }
    }
    setLines((current) => [
      ...current,
      { key, menu_item_id: null, name: "", variant_label: "", quantity: 1, unit_price: 0, unit_cost: 0 },
    ]);
  }

  function removeLine(key: string) {
    setLines((current) => current.filter((line) => line.key !== key));
  }

  function validate() {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Add the customer's name.";
    if (!validPhone(phone)) next.phone = "Enter a WhatsApp number with 10–13 digits.";
    if (!date) next.date = "Pick a delivery date.";
    if (!time) next.time = "Pick a delivery time.";
    if (date && time) {
      const delivery = new Date(combineLocalDateTime(date, time));
      if (Number.isNaN(delivery.getTime())) next.date = "That date doesn't look right.";
    }
    if (lines.length === 0) next.lines = "Add at least one item to the order.";
    lines.forEach((line, index) => {
      if (line.name.trim().length < 1) next[`line-${line.key}-name`] = "Name this item.";
      if (line.unit_price < 0) next[`line-${line.key}-price`] = "Price can't be negative.";
      if (line.unit_cost < 0) next[`line-${line.key}-cost`] = "Cost can't be negative.";
      if (line.menu_item_id && !line.variant_label) {
        next[`line-${line.key}-variant`] = `Choose a size for item ${index + 1}.`;
      }
    });
    if (totalTouched && (totalText.trim() === "" || !Number.isFinite(Number(totalText)) || Number(totalText) < 0)) {
      next.total = "Enter a valid order total, or reset it to the items subtotal.";
    } else if (orderTotal <= 0) {
      next.total = "Set a price or order total above ₹0.";
    }
    if (extraText.trim() !== "" && (!Number.isFinite(Number(extraText)) || Number(extraText) < 0)) {
      next.extra = "Extra costs can't be negative.";
    }
    if (notes.length > 800) next.notes = "Please keep notes under 800 characters.";

    setErrors(next);
    const firstKey = Object.keys(next)[0];
    if (firstKey) {
      toast.error("A few details need a second look.", { description: next[firstKey] });
      const fieldId =
        firstKey === "name"
          ? "order-name"
          : firstKey === "phone"
            ? "order-phone"
            : firstKey === "date"
              ? "order-date"
              : firstKey === "time"
                ? "order-time"
                : firstKey === "notes"
                  ? "order-notes"
                  : firstKey === "total"
                    ? "order-total"
                    : firstKey === "extra"
                      ? "order-extra"
                      : null;
      if (fieldId) window.setTimeout(() => document.getElementById(fieldId)?.focus(), 40);
    }
    return Object.keys(next).length === 0;
  }

  async function handleSave() {
    if (saving) return;
    if (!validate()) return;
    setSaving(true);
    try {
      const items: OrderItem[] = lines.map((line) => ({
        menu_item_id: line.menu_item_id,
        name: line.name.trim(),
        variant_label: line.variant_label.trim() || "Standard",
        quantity: Math.max(1, Math.min(100, Math.round(line.quantity))),
        unit_price: Math.max(0, line.unit_price),
        unit_cost: Math.max(0, line.unit_cost),
      }));
      const roundedTotal = Math.round(orderTotal * 100) / 100;
      const order = await createOrder({
        order_source: source,
        customer_user_id: null,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        delivery_datetime: combineLocalDateTime(date, time),
        status,
        items_json: items,
        total_price: roundedTotal,
        estimated_cost: Math.round(itemCost * 100) / 100,
        extra_cost: Math.round(extraCost * 100) / 100,
        notes: notes.trim(),
      });
      toast.success(`${name.trim().split(/\s+/)[0]}'s order is on the board.`, {
        description:
          status === "pending"
            ? "Saved as pending — approve it when you're ready to confirm on WhatsApp."
            : "Approved and queued. Notify the customer on WhatsApp from the order page.",
      });
      onSaved(order);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the order. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const sourceHint =
    source === "whatsapp_ocr"
      ? "Pre-filled from a chat screenshot — check every field before saving."
      : "Add the order details below. Only you can see costs and profit.";

  return (
    <div className="space-y-5">
      {initial?.lines && initial.lines.length === 0 ? (
        <div className="flex items-start gap-3 rounded-2xl border border-[#f0d9a9] bg-[#fbf3e3] px-4 py-3 text-[13px] leading-relaxed text-[#745213]">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>No items were detected in the screenshot. Add them below — nothing has been saved yet.</p>
        </div>
      ) : null}

      {/* Customer & delivery */}
      <section className="rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <User className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-[1.3rem] font-semibold leading-none text-ink">Who is it for?</h2>
            <p className="mt-1 text-xs text-muted">{sourceHint}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer name" htmlFor="order-name" error={errors.name}>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
              <Input
                id="order-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  clearError("name");
                }}
                placeholder="e.g. Nisha Patel"
                autoComplete="off"
                className="pl-10"
                invalid={Boolean(errors.name)}
              />
            </div>
          </Field>

          <Field label="WhatsApp number" htmlFor="order-phone" error={errors.phone} hint={errors.phone ? undefined : "Used for one-tap WhatsApp updates."}>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
              <Input
                id="order-phone"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  clearError("phone");
                }}
                placeholder="+91 98450 12345"
                inputMode="tel"
                autoComplete="off"
                className="pl-10"
                invalid={Boolean(errors.phone)}
              />
            </div>
          </Field>

          <Field label="Delivery date" htmlFor="order-date" error={errors.date}>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
              <Input
                id="order-date"
                type="date"
                min={source === "web_request" ? todayInput : undefined}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  clearError("date");
                }}
                className="pl-10"
                invalid={Boolean(errors.date)}
              />
            </div>
          </Field>

          <Field label="Delivery time" htmlFor="order-time" error={errors.time}>
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
              <Input
                id="order-time"
                type="time"
                value={time}
                onChange={(event) => {
                  setTime(event.target.value);
                  clearError("time");
                }}
                className="pl-10"
                invalid={Boolean(errors.time)}
              />
            </div>
          </Field>
        </div>
      </section>

      {/* Items */}
      <section className="rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-soft text-amber">
              <ReceiptText className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-[1.3rem] font-semibold leading-none text-ink">
                What are they ordering?
              </h2>
              <p className="mt-1 text-xs text-muted">
                {pluralize(lines.length, "item")} · menu items keep their size and cost in sync.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-cream px-3 py-1.5 text-xs font-semibold tabular-nums text-muted">
            Subtotal {formatINR(subtotal)}
          </span>
        </div>

        {errors.lines ? (
          <p className="mb-3 rounded-xl bg-[#fbe4e1] px-3.5 py-2.5 text-xs font-medium text-[#a33a2c]" role="alert">
            {errors.lines}
          </p>
        ) : null}

        {lines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-paper-warm/60 px-4 py-7 text-center">
            <p className="font-display text-lg font-semibold text-ink">No items yet</p>
            <p className="mt-1 text-[13px] text-muted">Pick a bake from the menu, or add something custom.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {lines.map((line, index) => {
              const menuItem = line.menu_item_id ? menuItems.find((item) => item.id === line.menu_item_id) : null;
              const variants = menuItem
                ? menuItem.variants.length > 0
                  ? menuItem.variants
                  : [primaryVariant(menuItem)]
                : [];
              const lineTotal = Math.max(0, line.unit_price) * Math.max(1, line.quantity);
              const lineProfit = (line.unit_price - line.unit_cost) * Math.max(1, line.quantity);
              const nameError = errors[`line-${line.key}-name`];
              const priceError = errors[`line-${line.key}-price`];
              const costError = errors[`line-${line.key}-cost`];
              const variantError = errors[`line-${line.key}-variant`];

              return (
                <li key={line.key} className="animate-rise rounded-[1.35rem] border border-line/80 bg-paper-warm/70 p-3.5 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-faint">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-paper text-[11px] font-bold text-muted ring-1 ring-line">
                        {index + 1}
                      </span>
                      {line.menu_item_id ? "From the menu" : "Custom item"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLine(line.key)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-faint transition hover:bg-[#fbe4e1] hover:text-[#a33a2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                      aria-label={`Remove item ${index + 1}${line.name ? `: ${line.name}` : ""}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>

                  <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                    <Field label="Menu item">
                      <Select
                        value={line.menu_item_id ?? "__custom"}
                        onChange={(event) => selectMenuItem(line.key, event.target.value)}
                        aria-label={`Menu item for line ${index + 1}`}
                      >
                        <option value="__custom">Custom item…</option>
                        {menuItems.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                            {!item.is_available ? " (sold out)" : ""}
                          </option>
                        ))}
                        {menuItem && !menuItems.some((item) => item.id === menuItem.id) ? (
                          <option value={menuItem.id}>{menuItem.name} (archived)</option>
                        ) : null}
                      </Select>
                    </Field>

                    {menuItem ? (
                      variants.length > 1 ? (
                        <Field label="Size / variant" error={variantError}>
                          <Select
                            value={line.variant_label}
                            onChange={(event) => selectVariant(line.key, event.target.value)}
                            aria-label={`Variant for line ${index + 1}`}
                            invalid={Boolean(variantError)}
                          >
                            {variants.map((variant) => (
                              <option key={variant.label} value={variant.label}>
                                {variant.label} — {formatINR(variant.selling_price)}
                              </option>
                            ))}
                            {!variants.some((variant) => variant.label === line.variant_label) ? (
                              <option value={line.variant_label}>{line.variant_label}</option>
                            ) : null}
                          </Select>
                        </Field>
                      ) : (
                        <Field label="Size / variant">
                          <div className="flex h-12 items-center rounded-2xl border border-line bg-cream/60 px-4 text-sm text-muted">
                            {line.variant_label || "Standard"}
                          </div>
                        </Field>
                      )
                    ) : (
                      <Field label="Item name" error={nameError}>
                        <Input
                          value={line.name}
                          onChange={(event) => updateLine(line.key, { name: event.target.value })}
                          placeholder="e.g. Custom birthday cake"
                          invalid={Boolean(nameError)}
                          aria-label={`Custom item name for line ${index + 1}`}
                        />
                      </Field>
                    )}
                  </div>

                  {!menuItem ? (
                    <div className="mt-3">
                      <Field label="Size, weight or detail" optional>
                        <Input
                          value={line.variant_label}
                          onChange={(event) => updateLine(line.key, { variant_label: event.target.value })}
                          placeholder="e.g. 1 kg, eggless — becomes the variant label"
                          aria-label={`Custom variant for line ${index + 1}`}
                        />
                      </Field>
                    </div>
                  ) : null}

                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_136px]">
                    <Field label="Unit price (₹)" error={priceError}>
                      <div className="relative">
                        <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" aria-hidden />
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          value={line.unit_price}
                          onFocus={(event) => event.target.select()}
                          onChange={(event) => updateLine(line.key, { unit_price: Math.max(0, toNumber(event.target.value)) })}
                          className="pl-9"
                          invalid={Boolean(priceError)}
                          aria-label={`Unit price for line ${index + 1}`}
                        />
                      </div>
                    </Field>

                    {menuItem ? (
                      <Field label="Unit cost (est.)">
                        <div className="flex h-12 items-center justify-between gap-2 rounded-2xl border border-line bg-cream/60 px-4 text-sm">
                          <span className="font-semibold text-ink">{formatINR(line.unit_cost)}</span>
                          <span className="hidden text-[11px] text-faint sm:inline">from menu</span>
                        </div>
                      </Field>
                    ) : (
                      <Field label="Unit cost (est.)" error={costError}>
                        <div className="relative">
                          <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" aria-hidden />
                          <Input
                            type="number"
                            min={0}
                            step="any"
                            inputMode="decimal"
                            value={line.unit_cost}
                            onFocus={(event) => event.target.select()}
                            onChange={(event) => updateLine(line.key, { unit_cost: Math.max(0, toNumber(event.target.value)) })}
                            className="pl-9"
                            invalid={Boolean(costError)}
                            aria-label={`Unit cost for line ${index + 1}`}
                          />
                        </div>
                      </Field>
                    )}

                    <Field label="Quantity">
                      <QuantityStepper
                        value={line.quantity}
                        onChange={(next) => updateLine(line.key, { quantity: next })}
                        label={line.name || `item ${index + 1}`}
                      />
                    </Field>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line/70 pt-2.5 text-xs">
                    <span className="text-muted">
                      Line total <span className="font-semibold text-ink">{formatINR(lineTotal)}</span>
                    </span>
                    <span className={cn("font-medium", lineProfit >= 0 ? "text-sage" : "text-[#a33a2c]")}>
                      Est. profit {formatINR(lineProfit)} · {line.quantity > 0 ? formatINR(line.unit_price - line.unit_cost) : formatINR(0)} per unit
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 flex flex-wrap gap-2.5">
          <Button variant="secondary" size="md" onClick={() => addLine("menu")} className="rounded-full">
            <Plus className="h-4 w-4" aria-hidden />
            Add from menu
          </Button>
          <Button variant="ghost" size="md" onClick={() => addLine("custom")} className="rounded-full">
            <Plus className="h-4 w-4" aria-hidden />
            Add custom item
          </Button>
        </div>
      </section>

      {/* Notes & pricing */}
      <section className="rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sage-soft text-sage">
            <TrendingUp className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-[1.3rem] font-semibold leading-none text-ink">Notes, extras & total</h2>
            <p className="mt-1 text-xs text-muted">Cake message, delivery details, and any agreed price adjustments.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Extra costs (₹)" htmlFor="order-extra" optional error={errors.extra} hint={errors.extra ? undefined : "Topper, packaging, delivery — added to estimated cost."}>
            <div className="relative">
              <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
              <Input
                id="order-extra"
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                value={extraText}
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  setExtraText(event.target.value);
                  clearError("extra");
                }}
                placeholder="0"
                className="pl-10"
                invalid={Boolean(errors.extra)}
              />
            </div>
          </Field>

          <Field
            label="Order total (₹)"
            htmlFor="order-total"
            error={errors.total}
            hint={
              totalDiffers
                ? `Custom total — items add up to ${formatINR(subtotal)}.`
                : "Following the items subtotal. Type a number to override."
            }
          >
            <div className="relative">
              <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
              <Input
                id="order-total"
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                value={totalTouched ? totalText : String(subtotal)}
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  setTotalTouched(true);
                  setTotalText(event.target.value.replace(/-/g, ""));
                  clearError("total");
                }}
                className={cn("pl-10 pr-20", totalDiffers && "border-brand/45 bg-brand-soft/30")}
                invalid={Boolean(errors.total)}
              />
              {totalTouched ? (
                <button
                  type="button"
                  onClick={() => {
                    setTotalTouched(false);
                    setTotalText("");
                    clearError("total");
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-paper px-2.5 py-1.5 text-[11px] font-semibold text-brand ring-1 ring-line transition hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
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

        <div className="mt-4">
          <Field label="Kitchen notes" htmlFor="order-notes" optional error={errors.notes} hint={errors.notes ? undefined : "Cake message, allergies, pickup or delivery instructions."}>
            <Textarea
              id="order-notes"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                clearError("notes");
              }}
              placeholder="e.g. 'Happy Birthday, Riya' on the cake. Less sugar. Deliver to Indiranagar by 5 pm."
              maxLength={850}
              invalid={Boolean(errors.notes)}
              className="min-h-[92px]"
            />
          </Field>
        </div>
      </section>

      {/* Owner-only summary */}
      <section className="relative overflow-hidden rounded-[1.6rem] bg-espresso p-5 text-paper shadow-lift sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">Order summary · owner only</p>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                margin >= 0 ? "bg-sage/25 text-[#b6dbc3]" : "bg-[#b23c2d]/25 text-[#f3b8b0]",
              )}
            >
              <TrendingUp className="h-3 w-3" aria-hidden />
              {orderTotal > 0 ? `${margin.toFixed(0)}% margin` : "No price yet"}
            </span>
          </div>

          <div className="mt-4 grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <dl className="space-y-2 text-[13px]">
              <div className="flex items-center justify-between gap-6">
                <dt className="text-paper/55">Items subtotal</dt>
                <dd className="font-medium tabular-nums text-paper/90">{formatINR(subtotal)}</dd>
              </div>
              {totalDiffers ? (
                <div className="flex items-center justify-between gap-6">
                  <dt className="text-paper/55">Custom total adjustment</dt>
                  <dd className="font-medium tabular-nums text-paper/90">
                    {formatINR((parsedOverride ?? subtotal) - subtotal)}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-6">
                <dt className="text-paper/55">Estimated item costs</dt>
                <dd className="font-medium tabular-nums text-paper/90">{formatINR(itemCost)}</dd>
              </div>
              <div className="flex items-center justify-between gap-6">
                <dt className="text-paper/55">Extra costs</dt>
                <dd className="font-medium tabular-nums text-paper/90">{formatINR(extraCost)}</dd>
              </div>
              <div className="flex items-center justify-between gap-6 border-t border-white/10 pt-2.5">
                <dt className="font-semibold text-paper/80">Estimated profit</dt>
                <dd
                  className={cn(
                    "font-display text-xl font-semibold tabular-nums",
                    estimatedProfit >= 0 ? "text-[#b6dbc3]" : "text-[#f3b8b0]",
                  )}
                >
                  {formatINR(estimatedProfit)}
                </dd>
              </div>
            </dl>

            <div className="rounded-2xl bg-white/[0.06] px-4 py-3.5 ring-1 ring-white/10 sm:min-w-[170px] sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-paper/45">Order total</p>
              <p className="mt-1.5 font-display text-[2.1rem] font-semibold leading-none tracking-[-0.03em]">
                {formatINR(orderTotal)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Save bar */}
      <section className="rounded-[1.6rem] border border-line/80 bg-paper p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[13px] font-semibold text-ink">How should this land on your board?</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {status === "pending"
                ? "Pending — you'll review it again before confirming on WhatsApp."
                : "Approved — it joins the baking queue straight away."}
            </p>
            <div className="mt-3">
              <Segmented
                value={status}
                onChange={setStatus}
                options={[
                  { value: "pending", label: "Pending review", icon: Clock },
                  { value: "approved", label: "Approved & queued", icon: Check },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row lg:items-center">
            {onCancel ? (
              <Button variant="secondary" size="lg" onClick={onCancel} disabled={saving} className="rounded-2xl">
                <ArrowLeft className="h-4 w-4" aria-hidden />
                {cancelLabel}
              </Button>
            ) : null}
            <Button size="lg" loading={saving} onClick={() => void handleSave()} className="rounded-2xl px-6 sm:min-w-[190px]">
              {!saving ? <Save className="h-4 w-4" aria-hidden /> : null}
              {saving ? "Saving…" : saveLabel}
            </Button>
          </div>
        </div>
        <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-faint">
          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-brand/60" aria-hidden />
          Only you can see estimated costs and profit. Customers never receive these fields.
        </p>
      </section>
    </div>
  );
}
