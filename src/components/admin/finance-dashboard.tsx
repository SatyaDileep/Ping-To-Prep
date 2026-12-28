"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { format as formatDateFns } from "date-fns";
import {
  ArrowUpRight,
  CalendarDays,
  ChartColumn,
  Check,
  Coins,
  FileDown,
  Link2,
  Mic,
  Plus,
  ReceiptText,
  SquarePen,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { AdminMetric, AdminPageHeader, SectionHeading } from "@/components/admin/shell";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Segmented,
  Select,
  Sheet,
  Textarea,
} from "@/components/ui";
import { ordersToCsv, expensesToCsv } from "@/lib/csv";
import {
  buildFinanceSeries,
  expenseCategoryTotals,
  expenseDateToDate,
  expensesInRange,
  getPeriodRange,
  PERIOD_LABELS,
  revenueOrdersInRange,
  summarizeFinance,
} from "@/lib/finance";
import { cn, compactINR, downloadTextFile, firstName, formatDateShort, formatINR, pluralize, shortOrderId, toDateInput } from "@/lib/format";
import { EXPENSE_CATEGORY_META } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { Expense, ExpenseCategory, FinancePeriod, Order } from "@/lib/types";

const PERIOD_OPTIONS: Array<{ value: FinancePeriod; label: string }> = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "thirty_days", label: "Last 30 days" },
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = ["ingredients", "packaging", "delivery", "other"];

const DONUT_COLORS: Record<ExpenseCategory, string> = {
  ingredients: "#3f6c55",
  packaging: "#d6962f",
  delivery: "#3f6f95",
  other: "#8a61a0",
};

function parsePeriod(value: string | null): FinancePeriod {
  return value === "week" || value === "month" || value === "thirty_days" ? value : "month";
}

function parseAmount(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function orderProfit(order: Order) {
  return order.total_price - orderEstimated(order);
}

function orderEstimated(order: Order) {
  return (Number(order.estimated_cost) || 0) + (Number(order.extra_cost) || 0);
}

/* ------------------------------------------------------------------ */
/* Chart tooltip                                                       */
/* ------------------------------------------------------------------ */

interface TooltipEntry {
  name?: string | number;
  value?: string | number | Array<string | number>;
  color?: string;
  dataKey?: string | number;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipEntry>;
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="min-w-[168px] rounded-2xl border border-line bg-white/65 px-3.5 py-3 text-xs shadow-[0_18px_40px_-18px_rgba(34,27,22,0.45)] backdrop-blur">
      <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-faint">{label}</p>
      <ul className="space-y-1.5">
        {payload.map((entry) => (
          <li key={String(entry.dataKey ?? entry.name)} className="flex items-center justify-between gap-5">
            <span className="inline-flex items-center gap-2 text-muted">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color ?? "#5b3322" }} aria-hidden />
              {String(entry.name ?? "")}
            </span>
            <span className="font-semibold tabular-nums text-ink">
              {formatINR(Number(Array.isArray(entry.value) ? entry.value[0] : entry.value) || 0)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Expense sheet                                                       */
/* ------------------------------------------------------------------ */

function parseExpenseNote(raw: string): {
  title: string;
  amount: string;
  category: ExpenseCategory;
} | null {
  const text = raw.trim();
  if (!text) return null;
  const amountMatch =
    text.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i) ??
    text.match(/\b([0-9][0-9,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|inr|bucks)\b/i) ??
    text.match(/(?:for|spent|paid|cost)?\s*([1-9][0-9,]*(?:\.\d{1,2})?)\s*$/i);
  const amount = amountMatch ? amountMatch[1].replace(/,/g, "") : "";
  const lower = text.toLowerCase();
  const category: ExpenseCategory =
    /box|boxes|pack|packing|packaging|ribbon|label|sticker|bag|tray/.test(lower)
      ? "packaging"
      : /delivery|auto|rider|courier|porter|dunzo|rapido|petrol|fuel|shipping/.test(lower)
        ? "delivery"
        : /chocolate|flour|butter|cream|cheese|egg|eggs|cocoa|sugar|vanilla|nut|almond|pista|biscoff|nutella|milk|oil|ingredient/.test(
              lower,
            )
          ? "ingredients"
          : "other";
  const cleanedTitle = text
    .replace(/(?:bought|purchased|spent|paid)\s+/i, "")
    .replace(/(?:for\s+)?(?:₹|rs\.?|inr)\s*[0-9][0-9,]*(?:\.\d{1,2})?/gi, "")
    .replace(/\b[0-9][0-9,]*(?:\.\d{1,2})?\s*(?:rs\.?|rupees?|inr|bucks)\b/gi, "")
    .replace(/\s+(?:for|at)\s+[1-9][0-9,]*(?:\.\d{1,2})?\s*$/i, "")
    .replace(/\s+[1-9][0-9,]*(?:\.\d{1,2})?\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  const finalTitle = cleanedTitle
    ? cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1)
    : text;
  return { title: finalTitle.slice(0, 90), amount, category };
}

function ExpenseSheet({
  expense,
  onClose,
  onSaved,
}: {
  expense: Expense | null;
  onClose: () => void;
  onSaved: (title: string, isNew: boolean) => void;
}) {
  const { orders, ingredients, saveExpense } = useStore();
  const [title, setTitle] = useState(expense?.title ?? "");
  const [amountText, setAmountText] = useState(expense ? String(expense.amount) : "");
  const [category, setCategory] = useState<ExpenseCategory>(expense?.category ?? "ingredients");
  const [date, setDate] = useState(expense?.expense_date ?? toDateInput(new Date()));
  const [linkedOrderId, setLinkedOrderId] = useState(expense?.linked_order_id ?? "");
  const [ingredientId, setIngredientId] = useState(expense?.ingredient_id ?? "");
  const [notes, setNotes] = useState(expense?.notes ?? "");
  const [quickNote, setQuickNote] = useState("");
  const [listening, setListening] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function applyQuickNote(textOverride?: string) {
    const parsed = parseExpenseNote(textOverride ?? quickNote);
    if (!parsed) return;
    if (parsed.title) setTitle(parsed.title);
    if (parsed.amount) setAmountText(parsed.amount);
    setCategory(parsed.category);
    setErrors({});
    setQuickNote("");
    toast.success("Filled from note — double-check and save.");
  }

  function handleVoiceExpense() {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error("Voice input isn't supported on this browser.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-IN";
    setListening(true);
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        setQuickNote(spoken);
        applyQuickNote(spoken);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  const orderOptions = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.delivery_datetime).getTime() - new Date(a.delivery_datetime).getTime(),
      ),
    [orders],
  );
  const ingredientOptions = useMemo(
    () => [...ingredients].sort((a, b) => a.name.localeCompare(b.name)),
    [ingredients],
  );

  async function handleSave() {
    if (saving) return;
    const next: Record<string, string> = {};
    if (title.trim().length < 2) next.title = "What did you spend on? Add a short title.";
    if (title.trim().length > 90) next.title = "Keep the title under 90 characters.";
    const amount = parseAmount(amountText);
    if (amountText.trim() === "" || amount <= 0) next.amount = "Enter an amount above ₹0.";
    else if (amount > 10000000) next.amount = "That amount looks unusually large — please double-check it.";
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) next.date = "Pick the date you paid.";
    if (notes.length > 500) next.notes = "Keep notes under 500 characters.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error("A few expense details need a second look.", { description: Object.values(next)[0] });
      return;
    }

    setSaving(true);
    try {
      const roundedAmount = Math.round(amount * 100) / 100;
      await saveExpense({
        id: expense?.id,
        title: title.trim(),
        category,
        amount: roundedAmount,
        expense_date: date,
        linked_order_id: linkedOrderId || null,
        ingredient_id: ingredientId || null,
        notes: notes.trim(),
      });
      onSaved(title.trim(), !expense);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the expense. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open
      onClose={() => {
        if (!saving) onClose();
      }}
      eyebrow={expense ? "Edit expense" : "New expense"}
      title={expense ? expense.title : "What did you spend on?"}
      description="Cash you spent on stock, packaging or delivery."
      size="lg"
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" size="lg" className="flex-1 rounded-2xl" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="lg" className="flex-1 rounded-2xl" loading={saving} onClick={() => void handleSave()}>
            {!saving ? <Check className="h-4 w-4" aria-hidden /> : null}
            {saving ? "Saving…" : expense ? "Save changes" : "Log expense"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {!expense ? (
          <div className="flex items-center gap-2 rounded-2xl border border-line/70 bg-cream/60 p-2">
            <input
              type="text"
              value={quickNote}
              onChange={(event) => setQuickNote(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  applyQuickNote();
                }
              }}
              placeholder="Say or type: Large packing boxes 450"
              aria-label="Natural language expense note"
              className="h-9 min-w-0 flex-1 bg-transparent px-2 text-[13px] text-ink placeholder:text-faint focus:outline-none"
            />
            <button
              type="button"
              onClick={handleVoiceExpense}
              aria-label="Speak expense"
              className={cn(
                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition",
                listening
                  ? "animate-pulse border-brand bg-brand text-white"
                  : "border-line/80 bg-white text-muted hover:text-brand",
              )}
            >
              <Mic className="h-4 w-4" aria-hidden />
            </button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={quickNote.trim().length < 2}
              onClick={() => applyQuickNote()}
              className="h-9 shrink-0 rounded-full px-3 text-xs"
            >
              Fill
            </Button>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Field label="Expense title" htmlFor="expense-title" error={errors.title}>
            <Input
              id="expense-title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setErrors((current) => ({ ...current, title: "" }));
              }}
              placeholder="e.g. Dark chocolate & butter restock"
              maxLength={90}
              invalid={Boolean(errors.title)}
              autoFocus
            />
          </Field>
          <Field label="Amount (₹)" htmlFor="expense-amount" error={errors.amount}>
            <Input
              id="expense-amount"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              value={amountText}
              onFocus={(event) => event.target.select()}
              onChange={(event) => {
                setAmountText(event.target.value.replace(/-/g, ""));
                setErrors((current) => ({ ...current, amount: "" }));
              }}
              placeholder="0"
              invalid={Boolean(errors.amount)}
            />
          </Field>
        </div>

        <Field label="Category">
          <div>
            <Segmented
              value={category}
              onChange={setCategory}
              options={EXPENSE_CATEGORIES.map((entry) => ({
                value: entry,
                label: EXPENSE_CATEGORY_META[entry].label,
              }))}
              className="w-full sm:w-auto"
            />
            <p className="mt-2 text-xs leading-relaxed text-muted">Used to group your spending.</p>
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date paid" htmlFor="expense-date" error={errors.date}>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
              <Input
                id="expense-date"
                type="date"
                value={date}
                max="2100-12-31"
                onChange={(event) => {
                  setDate(event.target.value);
                  setErrors((current) => ({ ...current, date: "" }));
                }}
                className="pl-10"
                invalid={Boolean(errors.date)}
              />
            </div>
          </Field>

          <Field label="Link to an order" htmlFor="expense-order" optional>
            <Select
              id="expense-order"
              value={linkedOrderId}
              onChange={(event) => setLinkedOrderId(event.target.value)}
              wrapperClassName={linkedOrderId ? "ring-2 ring-brand/15 rounded-2xl" : undefined}
            >
              <option value="">Not linked to an order</option>
              {orderOptions.map((order) => (
                <option key={order.id} value={order.id}>
                  #{shortOrderId(order.id)} · {order.customer_name} · {formatDateShort(order.delivery_datetime)} ·{" "}
                  {formatINR(order.total_price)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Link to an ingredient" htmlFor="expense-ingredient" optional>
          <Select id="expense-ingredient" value={ingredientId} onChange={(event) => setIngredientId(event.target.value)}>
            <option value="">Not linked to an ingredient</option>
            {ingredientOptions.map((ingredient) => (
              <option key={ingredient.id} value={ingredient.id}>
                {ingredient.name}
                {ingredient.quantity_text ? ` · ${ingredient.quantity_text}` : ""}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Notes" htmlFor="expense-notes" optional error={errors.notes}>
          <Textarea
            id="expense-notes"
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              setErrors((current) => ({ ...current, notes: "" }));
            }}
            placeholder="e.g. 2 kg dark chocolate compound + 500 g cultured butter from the wholesale store."
            maxLength={520}
            invalid={Boolean(errors.notes)}
            className="min-h-[88px]"
          />
        </Field>
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

export function FinanceDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { orders, expenses, ingredients, deleteExpense } = useStore();

  const [period, setPeriod] = useState<FinancePeriod>(() => parsePeriod(searchParams.get("period")));
  const [editing, setEditing] = useState<{ expense: Expense | null; key: number } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setPeriod(parsePeriod(searchParams.get("period")));
  }, [searchParams]);

  // Deep link: /admin/finances?new=1 or ?add=expense opens the sheet once, then tidies the URL.
  useEffect(() => {
    if (searchParams.get("new") !== "1" && searchParams.get("add") !== "expense") return;
    setEditing({ expense: null, key: Date.now() });
    const nextPeriod = parsePeriod(searchParams.get("period"));
    const url = nextPeriod === "month" ? "/admin/finances" : `/admin/finances?period=${nextPeriod}`;
    router.replace(url, { scroll: false });
  }, [searchParams, router]);

  const now = useMemo(() => new Date(), []);
  const range = useMemo(() => getPeriodRange(period, now), [period, now]);
  const summary = useMemo(() => summarizeFinance(orders, expenses, range), [orders, expenses, range]);
  const periodExpenses = useMemo(() => expensesInRange(expenses, range), [expenses, range]);
  const periodRevenueOrders = useMemo(() => revenueOrdersInRange(orders, range), [orders, range]);
  const series = useMemo(
    () =>
      buildFinanceSeries(orders, expenses, period, now).map((bucket) => ({
        ...bucket,
        profit: bucket.revenue - bucket.estimatedOrderCosts,
      })),
    [orders, expenses, period, now],
  );
  const categoryTotals = useMemo(() => expenseCategoryTotals(periodExpenses), [periodExpenses]);

  const sortedExpenses = useMemo(
    () =>
      [...periodExpenses].sort((a, b) => {
        if (a.expense_date !== b.expense_date) return a.expense_date < b.expense_date ? 1 : -1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }),
    [periodExpenses],
  );
  const sortedRevenueOrders = useMemo(
    () =>
      [...periodRevenueOrders].sort(
        (a, b) => new Date(b.delivery_datetime).getTime() - new Date(a.delivery_datetime).getTime(),
      ),
    [periodRevenueOrders],
  );

  const orderById = useMemo(() => {
    const map = new Map<string, Order>();
    orders.forEach((order) => map.set(order.id, order));
    return map;
  }, [orders]);
  const ingredientById = useMemo(() => {
    const map = new Map(ingredients.map((item) => [item.id, item]));
    return map;
  }, [ingredients]);

  const categoryMax = Math.max(1, ...Object.values(categoryTotals));
  const expensesByCategory = Object.entries(categoryTotals) as Array<[ExpenseCategory, number]>;
  const hasSeries = series.some((bucket) => bucket.revenue > 0 || bucket.profit > 0 || bucket.loggedExpenses > 0);

  function changePeriod(next: FinancePeriod) {
    setPeriod(next);
    router.replace(next === "month" ? "/admin/finances" : `/admin/finances?period=${next}`, { scroll: false });
  }

  function handleOrdersCsv() {
    if (periodRevenueOrders.length === 0) {
      toast.error("No revenue orders in this period yet.", {
        description: "Orders count once they're dispatched or completed. Try a wider period.",
      });
      return;
    }
    downloadTextFile(
      `bakehub-orders-${period}-${toDateInput(now)}.csv`,
      ordersToCsv([...periodRevenueOrders].sort((a, b) => new Date(a.delivery_datetime).getTime() - new Date(b.delivery_datetime).getTime())),
    );
    toast.success(`Exported ${pluralize(periodRevenueOrders.length, "order")} to CSV.`, {
      description: `${PERIOD_LABELS[period]} · ${range.label}. Opens in Excel, Sheets or Numbers.`,
    });
  }

  function handleExpensesCsv() {
    if (periodExpenses.length === 0) {
      toast.error("No expenses logged in this period yet.", {
        description: "Log a purchase first, or try a wider period.",
      });
      return;
    }
    downloadTextFile(`bakehub-expenses-${period}-${toDateInput(now)}.csv`, expensesToCsv(sortedExpenses));
    toast.success(`Exported ${pluralize(periodExpenses.length, "expense")} to CSV.`, {
      description: `${PERIOD_LABELS[period]} · ${range.label}.`,
    });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteExpense(deleteTarget.id);
      toast.success(`“${deleteTarget.title}” removed from your ledger.`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete the expense. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Money"
        actions={
          <Button
            size="md"
            className="hidden h-9 rounded-full px-4 lg:inline-flex"
            onClick={() => setEditing({ expense: null, key: Date.now() })}
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden />
            Log expense
          </Button>
        }
      />

      {/* Period switcher */}
      <div className="mt-5 flex flex-col gap-3 rounded-[1.5rem] glass-card p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
        <Segmented value={period} onChange={changePeriod} options={PERIOD_OPTIONS} />
        <p className="flex items-center gap-2 px-1.5 text-xs font-medium text-muted sm:px-2">
          <CalendarDays className="h-3.5 w-3.5 text-brand" aria-hidden />
          {range.label}
        </p>
      </div>

      {/* Metrics */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <AdminMetric
          label="Revenue"
          value={formatINR(summary.revenue)}
          tone="dark"
          icon={Wallet}
        />
        <AdminMetric
          label="Spent"
          value={formatINR(summary.loggedExpenses)}
          tone="paper"
          icon={Coins}
        />
        <AdminMetric
          label="Est. profit"
          value={formatINR(summary.estimatedProfit)}
          tone="sage"
          icon={TrendingUp}
          footer={
            summary.revenue > 0 ? (
              <span
                className={cn(
                  "mt-3 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums",
                  summary.margin >= 0 ? "bg-white/70 text-sage" : "bg-[#fbe4e1] text-[#a33a2c]",
                )}
              >
                {summary.margin.toFixed(0)}% margin
              </span>
            ) : null
          }
        />
      </div>

      {/* Chart + category split */}
      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.62fr)_minmax(300px,1fr)] xl:items-start">
        <section className="min-w-0 rounded-[1.6rem] glass-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[1.4rem] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[1.55rem]">
              Revenue vs. spent
            </h2>
            <div className="flex items-center gap-4 text-[11px] font-semibold text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gold" aria-hidden />
                Spent
              </span>
            </div>
          </div>

          {hasSeries && mounted ? (
            <div className="mt-5 h-[260px] w-full min-w-0 sm:h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 8, right: 4, left: -14, bottom: 0 }} barGap={6} barCategoryGap="24%">
                  <CartesianGrid vertical={false} stroke="#eae2da" strokeDasharray="4 6" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#826f64", fontSize: 11, fontWeight: 600 }}
                    dy={8}
                    interval={0}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#9a877d", fontSize: 10.5 }}
                    tickFormatter={(value: number) => compactINR(value)}
                    width={56}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(34,22,17,0.04)", radius: 10 }} />
                  <Bar dataKey="revenue" name="Revenue" fill="#5b3322" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="loggedExpenses" name="Spent" fill="#c99a5b" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-5 flex h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-white/35 px-6 text-center sm:h-[260px]">
              <span className="inline-flex h-11 w-11 items-center justify-center glass-chip rounded-2xl text-brand">
                <ChartColumn className="h-5 w-5" aria-hidden />
              </span>
              <p className="mt-3 font-display text-lg font-semibold text-ink">No activity yet.</p>
            </div>
          )}
        </section>

        <div className="min-w-0 space-y-5">
          {/* Category split */}
          <section className="rounded-[1.7rem] glass-card p-5">
            <h2 className="font-display text-[1.4rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
              Spending by category
            </h2>
            {summary.loggedExpenses > 0 ? (
              <>
                <div className="mt-4 space-y-3.5">
                  {expensesByCategory.map(([category, total]) => {
                    const meta = EXPENSE_CATEGORY_META[category];
                    const share = summary.loggedExpenses > 0 ? (total / summary.loggedExpenses) * 100 : 0;
                    return (
                      <div key={category}>
                        <div className="flex items-baseline justify-between gap-3 text-[13px]">
                          <span className="font-semibold text-ink">{meta.label}</span>
                          <span className="tabular-nums text-muted">
                            <span className="font-semibold text-ink">{formatINR(total)}</span>
                            {total > 0 ? ` · ${share.toFixed(0)}%` : ""}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-deep">
                          <div
                            className="h-full rounded-full transition-[width] duration-700 ease-out"
                            style={{
                              width: `${Math.max(total > 0 ? 6 : 0, (total / categoryMax) * 100)}%`,
                              backgroundColor: DONUT_COLORS[category],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3.5 text-[13px]">
                  <span className="text-muted">Total logged</span>
                  <span className="font-display text-[1.25rem] font-semibold tabular-nums text-ink">
                    {formatINR(summary.loggedExpenses)}
                  </span>
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-white/35 px-4 py-6 text-center">
                <p className="text-sm font-semibold text-ink">No spending logged yet.</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Log what you buy to see spending by category.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3 rounded-full"
                  onClick={() => setEditing({ expense: null, key: Date.now() })}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                  Log first expense
                </Button>
              </div>
            )}
          </section>

          {/* Profit by order */}
          <section className="overflow-hidden rounded-[1.7rem] glass-card">
            <div className="flex items-center justify-between gap-3 px-5 pt-5">
              <h2 className="font-display text-[1.4rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
                Profit by order
              </h2>
              <Link
                href="/admin/orders?tab=completed"
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                Orders
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            {sortedRevenueOrders.length === 0 ? (
              <p className="px-5 pb-5 pt-4 text-[13px] leading-relaxed text-muted">
                No completed orders in this period yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line/70">
                {sortedRevenueOrders.slice(0, 6).map((order) => {
                  const profit = orderProfit(order);
                  const margin = order.total_price > 0 ? (profit / order.total_price) * 100 : 0;
                  return (
                    <li key={order.id}>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-white/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/35"
                      >
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft font-display text-sm font-semibold text-brand-dark">
                          {firstName(order.customer_name).charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                            {order.customer_name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted">
                            #{shortOrderId(order.id)} · {formatDateShort(order.delivery_datetime)} · {formatINR(order.total_price)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className={cn("text-[13px] font-semibold tabular-nums", profit >= 0 ? "text-sage" : "text-[#a33a2c]")}>
                            {formatINR(profit)}
                          </p>
                          <p className="mt-0.5 text-[10.5px] font-medium text-faint">{margin.toFixed(0)}% margin</p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {sortedRevenueOrders.length > 6 ? (
              <p className="border-t border-line/70 px-5 py-3 text-[11.5px] text-faint">
                Showing the 6 most recent of {sortedRevenueOrders.length} orders.
              </p>
            ) : null}
          </section>
        </div>
      </div>

      {/* Expense log */}
      <section className="mt-8">
        <SectionHeading
          title="Expense log"
          count={sortedExpenses.length}
          subtitle={`Cash you spent in ${range.label.toLowerCase()}.`}
          action={
            <Button
              variant="secondary"
              size="md"
              className="rounded-full"
              onClick={() => setEditing({ expense: null, key: Date.now() })}
            >
              <Plus className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Log expense</span>
              <span className="sm:hidden">Add</span>
            </Button>
          }
        />

        {sortedExpenses.length === 0 ? (
          <EmptyState
            icon={Coins}
            title="Nothing logged in this period."
            description="Log what you spend on ingredients, packaging and delivery."
            action={
              <Button size="md" className="rounded-full px-5" onClick={() => setEditing({ expense: null, key: Date.now() })}>
                <Plus className="h-4 w-4" aria-hidden />
                Log your first expense
              </Button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-[1.6rem] glass-card">
            <ul className="divide-y divide-line/70">
              {sortedExpenses.map((expense) => {
                const meta = EXPENSE_CATEGORY_META[expense.category];
                const linkedOrder = expense.linked_order_id ? orderById.get(expense.linked_order_id) : undefined;
                const linkedIngredient = expense.ingredient_id ? ingredientById.get(expense.ingredient_id) : undefined;
                return (
                  <li key={expense.id} className="flex flex-col gap-3 p-4 transition hover:bg-white/30 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <span
                        className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: `${DONUT_COLORS[expense.category]}1c`, color: DONUT_COLORS[expense.category] }}
                        aria-hidden
                      >
                        <ReceiptText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display text-[1.08rem] font-semibold leading-tight text-ink">{expense.title}</p>
                          <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-bold", meta.className)}>
                            {meta.label}
                          </span>
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3 w-3 text-faint" aria-hidden />
                            {formatDateFns(expenseDateToDate(expense.expense_date), "d MMM yyyy")}
                          </span>
                          {linkedOrder ? (
                            <Link
                              href={`/admin/orders/${linkedOrder.id}`}
                              className="inline-flex items-center gap-1 rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-ink transition hover:bg-cream-deep"
                            >
                              <Link2 className="h-3 w-3 text-brand" aria-hidden />
                              #{shortOrderId(linkedOrder.id)} {firstName(linkedOrder.customer_name)}
                            </Link>
                          ) : null}
                          {linkedIngredient ? (
                            <Link
                              href="/admin/inventory"
                              className="inline-flex items-center gap-1 rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-ink transition hover:bg-cream-deep"
                            >
                              <Link2 className="h-3 w-3 text-sage" aria-hidden />
                              {linkedIngredient.name}
                            </Link>
                          ) : null}
                        </p>
                        {expense.notes ? (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">{expense.notes}</p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 pl-[54px] sm:justify-end sm:pl-0">
                      <span className="font-display text-[1.3rem] font-semibold tabular-nums text-ink">
                        {formatINR(expense.amount)}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="iconSm"
                          className="rounded-full text-muted hover:text-ink"
                          onClick={() => setEditing({ expense, key: Date.now() })}
                          aria-label={`Edit ${expense.title}`}
                          title="Edit expense"
                        >
                          <SquarePen className="h-4 w-4" aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="iconSm"
                          className="rounded-full text-muted hover:text-[#a33a2c]"
                          onClick={() => setDeleteTarget(expense)}
                          aria-label={`Delete ${expense.title}`}
                          title="Delete expense"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center justify-between gap-4 border-t border-line/70 bg-white/40 px-5 py-3.5">
              <span className="text-xs font-medium text-muted">
                {pluralize(sortedExpenses.length, "expense")} in {range.label}
              </span>
              <span className="font-display text-[1.15rem] font-semibold tabular-nums text-ink">
                {formatINR(summary.loggedExpenses)}
              </span>
            </div>
          </div>
        )}
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-end gap-2 border-t border-line/70 pt-5">
        <Button variant="ghost" size="sm" className="rounded-full text-muted" onClick={handleOrdersCsv}>
          <FileDown className="h-3.5 w-3.5" aria-hidden />
          Export orders CSV
        </Button>
        <Button variant="ghost" size="sm" className="rounded-full text-muted" onClick={handleExpensesCsv}>
          <FileDown className="h-3.5 w-3.5" aria-hidden />
          Export expenses CSV
        </Button>
      </div>

      {editing ? (
        <ExpenseSheet
          key={editing.key}
          expense={editing.expense}
          onClose={() => setEditing(null)}
          onSaved={(title, isNew) => {
            setEditing(null);
            toast.success(isNew ? `“${title}” logged.` : `“${title}” updated.`, {
              description: isNew
                ? "Added to this period's ledger and included in your logged expenses."
                : "Your ledger and totals are up to date.",
            });
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
        loading={deleting}
        title={`Delete “${deleteTarget?.title ?? "this expense"}”?`}
        description={
          deleteTarget
            ? `This removes ${formatINR(deleteTarget.amount)} from your logged expenses for the period. Linked orders and ingredients are not affected.`
            : "This expense will be removed from your ledger."
        }
        confirmLabel="Delete expense"
        cancelLabel="Keep it"
      />
    </>
  );
}
