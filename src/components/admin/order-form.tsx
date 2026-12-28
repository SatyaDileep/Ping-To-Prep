"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Clock,
  IndianRupee,
  Minus,
  Phone,
  Plus,
  Save,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { cn, combineLocalDateTime, formatINR, formatTime, pluralize, toDateInput } from "@/lib/format";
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

function dateInput(offsetDays: number) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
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

function primaryVariant(item: {
  variants: Array<{ label: string; selling_price: number; base_estimated_cost?: number }>;
  variant_label: string;
  selling_price: number;
  base_estimated_cost?: number;
}) {
  return (
    item.variants[0] ?? {
      label: item.variant_label,
      selling_price: item.selling_price,
      base_estimated_cost: item.base_estimated_cost ?? 0,
    }
  );
}

let lineKeySeed = 0;

/** Only called from event handlers (add line), never during render. */
function newLineKey() {
  lineKeySeed += 1;
  return `form-line-${Date.now().toString(36)}-${lineKeySeed}`;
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
    <div className="flex h-11 items-center justify-between rounded-xl glass-chip px-1">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        aria-label={`Decrease ${label} quantity`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden />
      </button>
      <span className="min-w-7 text-center text-[15px] font-semibold tabular-nums text-ink" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(100, value + 1))}
        disabled={value >= 100}
        aria-label={`Increase ${label} quantity`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}

function DateChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 items-center rounded-full border px-4 text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        active
          ? "border-espresso bg-espresso text-paper"
          : "glass-chip text-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {label}
    </button>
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
  const menuItems = useMemo(
    () => menu.filter((item) => !item.is_archived && item.is_available),
    [menu],
  );
  const todayKey = useMemo(() => dateInput(0), []);
  const tomorrowKey = useMemo(() => dateInput(1), []);

  const [lines, setLines] = useState<FormLine[]>(() => {
    if (initial?.lines) {
      return initial.lines.map((line, index) => ({ ...line, key: line.key || `initial-${index}` }));
    }
    return [];
  });

  const [name, setName] = useState(initial?.customer_name ?? "");
  const [phone, setPhone] = useState(initial?.customer_phone ?? "");
  const [date, setDate] = useState(initial?.date ?? tomorrowKey);
  const [time, setTime] = useState(initial?.time ?? "17:00");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [extraText, setExtraText] = useState(String(initial?.extraCost ?? 0));
  const [totalText, setTotalText] = useState(
    initial?.totalOverride !== null && initial?.totalOverride !== undefined ? String(initial.totalOverride) : "",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const subtotal = lines.reduce((sum, line) => sum + Math.max(0, line.unit_price) * Math.max(1, line.quantity), 0);
  const itemCost = lines.reduce((sum, line) => sum + Math.max(0, line.unit_cost) * Math.max(1, line.quantity), 0);
  const extraCost = Math.max(0, toNumber(extraText));
  const totalTouched = totalText.trim() !== "";
  const orderTotal = totalTouched ? Math.max(0, toNumber(totalText)) : subtotal;
  const itemCount = lines.reduce((sum, line) => sum + Math.max(1, line.quantity), 0);
  const [status, setStatus] = useState<"pending" | "approved">(initial?.status ?? defaultStatus);
  const isLead = status === "pending";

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
    clearError(`line-${key}-name`);
    clearError(`line-${key}-price`);
  }

  /** Tapping a bake adds one unit. Tapping again bumps the quantity. */
  function addMenuItem(itemId: string) {
    const item = menuItems.find((entry) => entry.id === itemId);
    if (!item) return;
    const variant = primaryVariant(item);
    const existing = lines.find(
      (line) => line.menu_item_id === item.id && line.variant_label === variant.label,
    );
    if (existing) {
      updateLine(existing.key, { quantity: Math.min(100, existing.quantity + 1) });
      return;
    }
    setLines((current) => [
      ...current,
      {
        key: newLineKey(),
        menu_item_id: item.id,
        name: item.name,
        variant_label: variant.label,
        quantity: 1,
        unit_price: variant.selling_price,
        unit_cost: variant.base_estimated_cost ?? item.base_estimated_cost ?? 0,
      },
    ]);
    clearError("lines");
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

  function addCustomLine() {
    setLines((current) => [
      ...current,
      { key: newLineKey(), menu_item_id: null, name: "", variant_label: "", quantity: 1, unit_price: 0, unit_cost: 0 },
    ]);
    clearError("lines");
  }

  function removeLine(key: string) {
    setLines((current) => current.filter((line) => line.key !== key));
  }

  function validate() {
    const next: Record<string, string> = {};
    if (!isLead) {
      if (lines.length === 0) next.lines = "Add at least one item.";
      lines.forEach((line) => {
        if (line.name.trim().length < 1) next[`line-${line.key}-name`] = "Name this item.";
        if (line.unit_price <= 0) next[`line-${line.key}-price`] = "Add a price above ₹0.";
      });
      if (!validPhone(phone)) next.phone = "Enter a 10–13 digit WhatsApp number.";
      if (totalTouched && (!Number.isFinite(Number(totalText)) || Number(totalText) <= 0)) {
        next.total = "Enter a valid total.";
      } else if (orderTotal <= 0) {
        next.total = "Add an item with a price.";
      }
    } else {
      lines.forEach((line) => {
        if (line.name.trim().length < 1) next[`line-${line.key}-name`] = "Name this item.";
      });
      if (phone.trim().length > 0 && !validPhone(phone)) {
        next.phone = "Enter a 10–13 digit number or leave blank.";
      }
    }
    if (name.trim().length < 2) next.name = isLead ? "Add a name or short label for this lead." : "Add the customer's name.";
    if (!date) next.date = "Pick a date.";
    if (!time) next.time = "Pick a time.";
    if (extraText.trim() !== "" && (!Number.isFinite(Number(extraText)) || Number(extraText) < 0)) {
      next.extra = "Extra cost can't be negative.";
    }
    if (notes.length > 800) next.notes = "Keep notes under 800 characters.";

    setErrors(next);
    const firstKey = Object.keys(next)[0];
    if (firstKey) {
      toast.error(next[firstKey]);
      const fieldId = firstKey === "name" ? "order-name" : firstKey === "phone" ? "order-phone" : null;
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
      const order = await createOrder({
        order_source: source,
        customer_user_id: null,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        delivery_datetime: combineLocalDateTime(date, time),
        status,
        items_json: items,
        total_price: Math.round(orderTotal * 100) / 100,
        estimated_cost: Math.round(itemCost * 100) / 100,
        extra_cost: Math.round(extraCost * 100) / 100,
        notes: notes.trim(),
      });
      toast.success(
        isLead
          ? `${name.trim().split(/\s+/)[0]} saved to Leads.`
          : `${name.trim().split(/\s+/)[0]}'s order added.`,
      );
      onSaved(order);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const deliveryIso = combineLocalDateTime(date, time);
  const deliveryValid = date && time && !Number.isNaN(new Date(deliveryIso).getTime());
  const priorityColor =
    date === todayKey ? "text-brand-dark" : date === tomorrowKey ? "text-amber" : "text-muted";

  return (
    <div className="space-y-4">
      {/* Type switch: Confirmed order vs Probable lead */}
      <div className="flex items-center justify-between gap-3 rounded-[1.4rem] glass-card px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink">{isLead ? "Probable lead" : "Confirmed order"}</p>
          <p className="text-[11.5px] text-muted">
            {isLead ? "Phone & items optional · review under Leads" : "Goes straight onto your baking queue"}
          </p>
        </div>
        <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-cream-deep p-1" role="radiogroup" aria-label="Order type">
          <button
            type="button"
            role="radio"
            aria-checked={!isLead}
            onClick={() => {
              setStatus("approved");
              setErrors({});
            }}
            className={cn(
              "inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold transition-colors duration-150",
              !isLead ? "bg-paper text-ink shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            Order
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isLead}
            onClick={() => {
              setStatus("pending");
              setErrors({});
            }}
            className={cn(
              "inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold transition-colors duration-150",
              isLead ? "bg-amber-soft text-amber shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            Lead
          </button>
        </div>
      </div>

      {/* 1 — Items */}
      <section className="rounded-[1.6rem] glass-card p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[1.25rem] font-semibold leading-none text-ink">
              Items {isLead ? <span className="ml-1 font-sans text-xs font-medium text-faint">(optional)</span> : null}
            </h2>
          </div>
          {lines.length > 0 ? (
            <span className="rounded-full bg-cream px-3 py-1.5 text-xs font-semibold tabular-nums text-muted">
              {formatINR(subtotal)}
            </span>
          ) : null}
        </div>

        {menuItems.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-white/45 px-4 py-3 text-[13px] text-muted ring-1 ring-line/60">
            No bakes are available on the menu right now. Add a custom item below.
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {menuItems.map((item) => {
              const variant = primaryVariant(item);
              const count = lines
                .filter((line) => line.menu_item_id === item.id)
                .reduce((sum, line) => sum + line.quantity, 0);
              const active = count > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addMenuItem(item.id)}
                  aria-pressed={active}
                  className={cn(
                    "group inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-left text-[13px] font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 active:scale-[0.97]",
                    active
                      ? "border-brand bg-brand-soft text-brand-dark shadow-sm"
                      : "glass-chip text-ink hover:border-brand/40 hover:bg-white/45",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block max-w-[190px] truncate leading-tight">{item.name}</span>
                    <span className={cn("mt-0.5 block text-[11px] font-medium", active ? "text-brand-dark/75" : "text-muted")}>
                      {formatINR(variant.selling_price)} · {variant.label}
                    </span>
                  </span>
                  {active ? (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
                      {count}
                    </span>
                  ) : (
                    <Plus className="h-3.5 w-3.5 text-faint transition group-hover:text-brand" aria-hidden />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {errors.lines ? (
          <p className="mt-3 rounded-xl bg-[#fbe4e1] px-3.5 py-2.5 text-xs font-medium text-[#a33a2c]" role="alert">
            {errors.lines}
          </p>
        ) : null}

        {lines.length > 0 ? (
          <ul className="mt-4 space-y-2.5">
            {lines.map((line) => {
              const menuItem = line.menu_item_id
                ? menuItems.find((item) => item.id === line.menu_item_id)
                : null;
              const variants =
                menuItem && menuItem.variants.length > 0 ? menuItem.variants : menuItem ? [primaryVariant(menuItem)] : [];
              const nameError = errors[`line-${line.key}-name`];
              const priceError = errors[`line-${line.key}-price`];
              return (
                <li
                  key={line.key}
                  className="animate-rise rounded-2xl glass-soft p-3"
                >
                  {menuItem ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="min-w-0 flex-1 basis-40">
                        <p className="truncate text-[14px] font-semibold text-ink">
                          {menuItem.name}
                          <span className="ml-1.5 text-xs font-medium text-muted">{formatINR(line.unit_price)}</span>
                        </p>
                        {variants.length > 1 ? (
                          <Select
                            value={line.variant_label}
                            onChange={(event) => selectVariant(line.key, event.target.value)}
                            aria-label={`Size for ${menuItem.name}`}
                            className="mt-1.5 h-9 rounded-xl text-[13px]"
                          >
                            {variants.map((variant) => (
                              <option key={variant.label} value={variant.label}>
                                {variant.label} — {formatINR(variant.selling_price)}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <p className="mt-0.5 text-xs text-muted">{line.variant_label}</p>
                        )}
                      </div>
                      <div className="w-[128px] shrink-0">
                        <QuantityStepper
                          value={line.quantity}
                          onChange={(next) => updateLine(line.key, { quantity: next })}
                          label={menuItem.name}
                        />
                      </div>
                      <p className="w-[72px] shrink-0 text-right text-[14px] font-semibold tabular-nums text-ink">
                        {formatINR(line.unit_price * line.quantity)}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeLine(line.key)}
                        aria-label={`Remove ${menuItem.name}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-faint transition hover:bg-[#fbe4e1] hover:text-[#a33a2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_120px]">
                        <Field label="Custom item" error={nameError}>
                          <Input
                            value={line.name}
                            onChange={(event) => updateLine(line.key, { name: event.target.value })}
                            placeholder="e.g. Custom birthday cake"
                            invalid={Boolean(nameError)}
                            aria-label="Custom item name"
                          />
                        </Field>
                        <Field label="Price (₹)" error={priceError}>
                          <div className="relative">
                            <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" aria-hidden />
                            <Input
                              type="number"
                              min={0}
                              step="any"
                              inputMode="decimal"
                              value={line.unit_price || ""}
                              onFocus={(event) => event.target.select()}
                              onChange={(event) =>
                                updateLine(line.key, { unit_price: Math.max(0, toNumber(event.target.value)) })
                              }
                              placeholder="0"
                              className="pl-8"
                              invalid={Boolean(priceError)}
                              aria-label="Custom item price"
                            />
                          </div>
                        </Field>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Input
                          value={line.variant_label}
                          onChange={(event) => updateLine(line.key, { variant_label: event.target.value })}
                          placeholder="Detail (optional) — e.g. 1 kg, eggless"
                          className="h-11 flex-1 rounded-xl text-[13px]"
                          aria-label="Custom item detail"
                        />
                        <div className="w-[128px] shrink-0">
                          <QuantityStepper
                            value={line.quantity}
                            onChange={(next) => updateLine(line.key, { quantity: next })}
                            label="Custom"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLine(line.key)}
                          aria-label="Remove custom item"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-faint transition hover:bg-[#fbe4e1] hover:text-[#a33a2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}

        <button
          type="button"
          onClick={addCustomLine}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[13px] font-semibold text-muted transition hover:bg-cream hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add a custom item
        </button>
      </section>

      {/* 2 — Delivery */}
      <section className="rounded-[1.6rem] glass-card p-4 sm:p-6">
        <h2 className="font-display text-[1.35rem] font-semibold leading-none text-ink">When is it needed?</h2>
        <p className="mt-1.5 text-xs text-muted">
          {deliveryValid ? (
            <>
              Dispatch by{" "}
              <span className={cn("font-semibold", priorityColor)}>
                {date === todayKey ? "today" : date === tomorrowKey ? "tomorrow" : toDateInput(deliveryIso)},{" "}
                {formatTime(deliveryIso)}
              </span>
              .{" "}
              {date === todayKey
                ? "High priority — today."
                : date === tomorrowKey
                  ? "Prepare today, dispatch tomorrow."
                  : ""}
            </>
          ) : (
            "Pick a day and time for pickup or delivery."
          )}
        </p>

        <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
          <Field label="Delivery date" htmlFor="order-date" error={errors.date}>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <DateChip active={date === todayKey} label="Today" onClick={() => setDate(todayKey)} />
                <DateChip active={date === tomorrowKey} label="Tomorrow" onClick={() => setDate(tomorrowKey)} />
              </div>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
                <Input
                  id="order-date"
                  type="date"
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    clearError("date");
                  }}
                  className="pl-10"
                  invalid={Boolean(errors.date)}
                />
              </div>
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

      {/* 3 — Customer */}
      <section className="rounded-[1.6rem] glass-card p-4 sm:p-6">
        <h2 className="font-display text-[1.35rem] font-semibold leading-none text-ink">Who is it for?</h2>
        <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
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

          <Field label="WhatsApp number" htmlFor="order-phone" optional={isLead} error={errors.phone}>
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
        </div>

        <div className="mt-3.5">
          <Field label="Notes" htmlFor="order-notes" optional error={errors.notes}>
            <Textarea
              id="order-notes"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                clearError("notes");
              }}
              placeholder={isLead ? "e.g. Suresh's friend, confirm flavour on Thursday…" : "Cake message, allergies, pickup or delivery instructions…"}
              maxLength={850}
              invalid={Boolean(errors.notes)}
              className="min-h-[80px]"
            />
          </Field>
        </div>
      </section>

      {/* Optional price tweaks */}
      <section className="rounded-[1.6rem] glass-card">
        <button
          type="button"
          onClick={() => setAdjustOpen((open) => !open)}
          aria-expanded={adjustOpen}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left sm:px-6"
        >
          <span>
            <span className="block text-[13px] font-semibold text-ink">Adjust price or add extra cost</span>
            <span className="mt-0.5 block text-xs text-muted">
              {totalTouched ? `Total set to ${formatINR(orderTotal)}` : `Total follows items · ${formatINR(subtotal)}`}
              {extraCost > 0 ? ` · extra cost ${formatINR(extraCost)}` : ""}
            </span>
          </span>
          <ChevronDown
            className={cn("h-4 w-4 shrink-0 text-muted transition-transform duration-200", adjustOpen && "rotate-180")}
            aria-hidden
          />
        </button>
        {adjustOpen ? (
          <div className="grid animate-fade-in gap-3.5 border-t border-line/70 px-4 py-4 sm:grid-cols-2 sm:px-6">
            <Field
              label="Order total (₹)"
              htmlFor="order-total"
              error={errors.total}
              hint={totalTouched ? `Items add up to ${formatINR(subtotal)}.` : "Leave empty to auto-calculate."}
            >
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
                <Input
                  id="order-total"
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  value={totalText}
                  onFocus={(event) => event.target.select()}
                  onChange={(event) => {
                    setTotalText(event.target.value.replace(/-/g, ""));
                    clearError("total");
                  }}
                  placeholder={String(subtotal)}
                  className="pl-10"
                  invalid={Boolean(errors.total)}
                />
              </div>
            </Field>
            <Field
              label="Extra cost (₹)"
              htmlFor="order-extra"
              error={errors.extra}
              optional
              hint="Topper, packaging or delivery."
            >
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
                    setExtraText(event.target.value.replace(/-/g, ""));
                    clearError("extra");
                  }}
                  placeholder="0"
                  className="pl-10"
                  invalid={Boolean(errors.extra)}
                />
              </div>
            </Field>
          </div>
        ) : null}
      </section>

      {/* Save bar */}
      <section className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-3 rounded-full border border-line/80 bg-paper/95 p-2 pl-5 shadow-lift backdrop-blur-md lg:bottom-4">
        <div className="min-w-0 leading-tight">
          <p className="font-display text-[1.45rem] font-semibold tabular-nums text-ink">
            {isLead && orderTotal === 0 ? "Lead" : formatINR(orderTotal)}
          </p>
          <p className="truncate text-[11px] text-muted">
            {itemCount > 0 ? pluralize(itemCount, "item") : "Tentative"}
            {deliveryValid ? ` · ${date === todayKey ? "today" : date === tomorrowKey ? "tomorrow" : toDateInput(deliveryIso)}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onCancel ? (
            <Button variant="ghost" size="md" onClick={onCancel} disabled={saving} className="rounded-full">
              {cancelLabel}
            </Button>
          ) : null}
          <Button size="lg" loading={saving} onClick={() => void handleSave()} className="h-11 rounded-full px-6">
            {!saving ? <Save className="h-4 w-4" aria-hidden /> : null}
            {saving ? "Saving…" : isLead ? "Save lead" : saveLabel}
          </Button>
        </div>
      </section>
    </div>
  );
}
