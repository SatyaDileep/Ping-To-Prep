"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Boxes,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  PackageOpen,
  Plus,
  Search,
  ShoppingBasket,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AdminMetric, AdminPageHeader, SectionHeading } from "@/components/admin/shell";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Segmented,
  Sheet,
  buttonStyles,
} from "@/components/ui";
import { BUSINESS } from "@/lib/config";
import { cn, formatINR, formatRelative, pluralize } from "@/lib/format";
import { INGREDIENT_STATUS_META } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { Ingredient, IngredientInput, IngredientStatus } from "@/lib/types";
import { whatsappShareUrl } from "@/lib/whatsapp";

type TabId = "all" | "shopping";

const STATUS_ORDER: Record<IngredientStatus, number> = { out: 0, low: 1, in_stock: 2 };
const STATUS_OPTIONS: IngredientStatus[] = ["in_stock", "low", "out"];

function shoppingListText(outItems: Ingredient[], lowItems: Ingredient[], budget: number) {
  const lines: string[] = [`Shopping list — ${BUSINESS.name}`];
  if (outItems.length > 0) {
    lines.push("", "OUT OF STOCK");
    outItems.forEach((item) => lines.push(`• ${item.name}${item.quantity_text ? ` — ${item.quantity_text}` : ""}`));
  }
  if (lowItems.length > 0) {
    lines.push("", "RUNNING LOW");
    lowItems.forEach((item) => lines.push(`• ${item.name}${item.quantity_text ? ` — ${item.quantity_text}` : ""}`));
  }
  if (budget > 0) {
    lines.push("", `Estimated restock budget: ${formatINR(budget)} (based on last prices paid)`);
  }
  return lines.join("\n");
}

function StatusControl({
  value,
  onChange,
  disabled,
  itemName,
}: {
  value: IngredientStatus;
  onChange: (next: IngredientStatus) => void;
  disabled?: boolean;
  itemName: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={`Stock status for ${itemName}`}
      className="inline-flex items-center gap-1 rounded-2xl bg-[#ebe4da] p-1"
    >
      {STATUS_OPTIONS.map((status) => {
        const meta = INGREDIENT_STATUS_META[status];
        const active = value === status;
        return (
          <button
            key={status}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => {
              if (!active) onChange(status);
            }}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11.5px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60",
              active
                ? cn("bg-paper shadow-[0_2px_8px_rgba(34,27,22,0.1)]", status === "in_stock" ? "text-sage" : status === "low" ? "text-[#9a6415]" : "text-[#a33a2c]")
                : "text-muted hover:text-ink",
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", active ? meta.dotClassName : "bg-faint/60")} aria-hidden />
            {status === "in_stock" ? "In stock" : status === "low" ? "Low" : "Out"}
          </button>
        );
      })}
    </div>
  );
}

function IngredientSheet({
  ingredient,
  onClose,
  onSaved,
}: {
  ingredient: Ingredient | null;
  onClose: () => void;
  onSaved: (name: string, isNew: boolean) => void;
}) {
  const { saveIngredient } = useStore();
  const [name, setName] = useState(ingredient?.name ?? "");
  const [quantityText, setQuantityText] = useState(ingredient?.quantity_text ?? "");
  const [status, setStatus] = useState<IngredientStatus>(ingredient?.status ?? "in_stock");
  const [costText, setCostText] = useState(String(ingredient?.last_cost ?? ""));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (saving) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Give the ingredient a clear name.";
    if (name.trim().length > 60) next.name = "Keep the name under 60 characters.";
    if (quantityText.trim().length > 40) next.quantity = "Keep the quantity short (under 40 characters).";
    const cost = costText.trim() === "" ? 0 : Number(costText);
    if (!Number.isFinite(cost) || cost < 0) next.cost = "Last cost must be ₹0 or more.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error(next.name ?? next.cost ?? next.quantity);
      return;
    }

    const input: IngredientInput = {
      id: ingredient?.id,
      name: name.trim(),
      quantity_text: quantityText.trim(),
      status,
      last_cost: Math.round((cost || 0) * 100) / 100,
    };
    setSaving(true);
    try {
      await saveIngredient(input);
      onSaved(input.name, !ingredient);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the ingredient. Please try again.");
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
      eyebrow={ingredient ? "Edit ingredient" : "New ingredient"}
      title={ingredient ? ingredient.name : "Add to your pantry list"}
      description="A simple count you can trust at a glance — update it as you shop or bake."
      size="md"
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" size="lg" className="flex-1 rounded-2xl" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="lg" className="flex-1 rounded-2xl" loading={saving} onClick={() => void handleSave()}>
            {!saving ? <Check className="h-4 w-4" aria-hidden /> : null}
            {saving ? "Saving…" : ingredient ? "Save changes" : "Add ingredient"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Ingredient name" htmlFor="ing-name" error={errors.name}>
          <Input
            id="ing-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((current) => ({ ...current, name: "" }));
            }}
            placeholder="e.g. Unsalted cultured butter"
            maxLength={60}
            invalid={Boolean(errors.name)}
            autoFocus
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Quantity on hand" htmlFor="ing-quantity" error={errors.quantity} hint="Any format works: 500 g, 2 packs, 6 pcs.">
            <Input
              id="ing-quantity"
              value={quantityText}
              onChange={(event) => {
                setQuantityText(event.target.value);
                setErrors((current) => ({ ...current, quantity: "" }));
              }}
              placeholder="e.g. 250 g"
              maxLength={40}
              invalid={Boolean(errors.quantity)}
            />
          </Field>
          <Field label="Last price paid (₹)" htmlFor="ing-cost" error={errors.cost} hint="Used to estimate your restock budget.">
            <Input
              id="ing-cost"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              value={costText}
              onChange={(event) => {
                setCostText(event.target.value.replace(/-/g, ""));
                setErrors((current) => ({ ...current, cost: "" }));
              }}
              placeholder="0"
              invalid={Boolean(errors.cost)}
            />
          </Field>
        </div>

        <Field label="Stock status">
          <div>
            <Segmented
              value={status}
              onChange={setStatus}
              options={STATUS_OPTIONS.map((entry) => ({
                value: entry,
                label: entry === "in_stock" ? "In stock" : entry === "low" ? "Running low" : "Out of stock",
              }))}
            />
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {status === "in_stock"
                ? "Plenty on hand — it stays off your shopping list."
                : status === "low"
                  ? "Running low — it appears under “Running low” in your shopping list."
                  : "Out of stock — it appears at the top of your shopping list."}
            </p>
          </div>
        </Field>
      </div>
    </Sheet>
  );
}

export function InventoryManager() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { ingredients, updateIngredientStatus, deleteIngredient } = useStore();

  const tabParam = searchParams.get("tab");
  const [tab, setTab] = useState<TabId>(tabParam === "shopping" ? "shopping" : "all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ ingredient: Ingredient | null; key: number } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setTab(searchParams.get("tab") === "shopping" ? "shopping" : "all");
  }, [searchParams]);

  function changeTab(next: TabId) {
    setTab(next);
    router.replace(next === "shopping" ? "/admin/inventory?tab=shopping" : "/admin/inventory", { scroll: false });
  }

  const sorted = useMemo(
    () =>
      [...ingredients].sort(
        (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.name.localeCompare(b.name),
      ),
    [ingredients],
  );
  const outItems = useMemo(() => sorted.filter((item) => item.status === "out"), [sorted]);
  const lowItems = useMemo(() => sorted.filter((item) => item.status === "low"), [sorted]);
  const inStockItems = useMemo(() => sorted.filter((item) => item.status === "in_stock"), [sorted]);
  const restockBudget = useMemo(
    () => [...outItems, ...lowItems].reduce((sum, item) => sum + (Number(item.last_cost) || 0), 0),
    [outItems, lowItems],
  );
  const neededCount = outItems.length + lowItems.length;

  const normalizedQuery = query.trim().toLowerCase();
  const visibleAll = useMemo(
    () =>
      normalizedQuery.length === 0
        ? sorted
        : sorted.filter((item) => `${item.name} ${item.quantity_text}`.toLowerCase().includes(normalizedQuery)),
    [sorted, normalizedQuery],
  );
  const visibleShopping = useMemo(
    () =>
      normalizedQuery.length === 0
        ? neededCount > 0
          ? [...outItems, ...lowItems]
          : []
        : sorted.filter(
            (item) =>
              item.status !== "in_stock" &&
              `${item.name} ${item.quantity_text}`.toLowerCase().includes(normalizedQuery),
          ),
    [sorted, outItems, lowItems, neededCount, normalizedQuery],
  );

  const listText = useMemo(
    () => shoppingListText(outItems, lowItems, restockBudget),
    [outItems, lowItems, restockBudget],
  );

  async function handleStatus(item: Ingredient, next: IngredientStatus) {
    setBusyId(item.id);
    try {
      await updateIngredientStatus(item.id, next);
      if (next === "in_stock") {
        toast.success(`${item.name} is back in stock.`, {
          description: "It's off the shopping list now.",
        });
      } else if (next === "low") {
        toast.success(`${item.name} marked as running low.`);
      } else {
        toast.success(`${item.name} marked as out of stock.`, {
          description: "It's been added to the top of your shopping list.",
        });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the stock status. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function copyList() {
    try {
      await navigator.clipboard.writeText(listText);
      toast.success("Shopping list copied.", {
        description: "Paste it into WhatsApp, Notes or anywhere you shop.",
      });
    } catch {
      toast.error("Your browser blocked clipboard access. Try sharing on WhatsApp instead.");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteIngredient(deleteTarget.id);
      toast.success(`${deleteTarget.name} removed from stock.`, {
        description: "Any expenses linked to it stay in your ledger.",
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete the ingredient. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  function IngredientRow({ item }: { item: Ingredient }) {
    const meta = INGREDIENT_STATUS_META[item.status];
    const busy = busyId === item.id;
    return (
      <li
        className={cn(
          "relative flex flex-col gap-3.5 p-4 transition sm:px-5 md:flex-row md:items-center md:gap-5",
          busy && "opacity-70",
        )}
      >
        <span className={cn("absolute inset-y-3 left-0 w-[3px] rounded-r-full", meta.barClassName)} aria-hidden />
        <div className="flex min-w-0 flex-1 items-center gap-3.5 pl-2">
          <span
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-[1.05rem] font-semibold",
              meta.className,
            )}
            aria-hidden
          >
            {item.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[1.12rem] font-semibold leading-tight text-ink">{item.name}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted">
              <span className={cn("font-semibold", item.status === "out" ? "text-[#a33a2c]" : item.status === "low" ? "text-[#9a6415]" : "text-sage")}>
                {meta.label}
              </span>
              {item.quantity_text ? (
                <>
                  <span className="text-faint" aria-hidden>·</span>
                  <span className="font-medium text-ink">{item.quantity_text}</span>
                </>
              ) : null}
              {item.last_cost > 0 ? (
                <>
                  <span className="text-faint" aria-hidden>·</span>
                  <span>Last paid {formatINR(item.last_cost)}</span>
                </>
              ) : null}
              <span className="hidden text-faint lg:inline">· updated {formatRelative(item.updated_at)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pl-2 md:justify-end md:pl-0">
          <StatusControl
            value={item.status}
            onChange={(next) => void handleStatus(item, next)}
            disabled={busy}
            itemName={item.name}
          />
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="iconSm"
              className="rounded-full text-muted hover:text-ink"
              onClick={() => setEditing({ ingredient: item, key: Date.now() })}
              aria-label={`Edit ${item.name}`}
              title="Edit ingredient"
            >
              <SquarePen className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="iconSm"
              className="rounded-full text-muted hover:text-[#a33a2c]"
              onClick={() => setDeleteTarget(item)}
              aria-label={`Delete ${item.name}`}
              title="Delete ingredient"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      </li>
    );
  }

  return (
    <>
      <AdminPageHeader
        eyebrow="Kitchen stock"
        title="Know what's in the pantry before you promise a cake."
        subtitle="A lightweight stock count made for a home kitchen. Mark things low or out as you bake, then send yourself a tidy shopping list on WhatsApp."
        actions={
          <Button
            size="md"
            className="rounded-full px-5"
            onClick={() => setEditing({ ingredient: null, key: Date.now() })}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add ingredient
          </Button>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <AdminMetric label="In stock" value={String(inStockItems.length)} hint="Ready for the next bake" tone="sage" icon={CheckCircle2} />
        <AdminMetric label="Running low" value={String(lowItems.length)} hint="Add to the next shop" tone={lowItems.length > 0 ? "paper" : "paper"} icon={Boxes} />
        <AdminMetric label="Out of stock" value={String(outItems.length)} hint={outItems.length > 0 ? "Blocks some bakes — restock first" : "Nothing is completely out"} tone={outItems.length > 0 ? "brand" : "paper"} icon={PackageOpen} />
        <AdminMetric
          label="Est. restock budget"
          value={formatINR(restockBudget)}
          hint="Sum of last prices paid for low & out items"
          tone="dark"
          icon={ShoppingBasket}
        />
      </div>

      {/* Tabs + search */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit items-center gap-1 rounded-2xl bg-[#ebe4da] p-1" role="tablist" aria-label="Stock views">
          {(
            [
              { id: "all", label: "All stock", icon: Boxes, count: ingredients.length },
              { id: "shopping", label: "Shopping list", icon: ShoppingBasket, count: neededCount },
            ] as const
          ).map((entry) => {
            const Icon = entry.icon;
            const active = tab === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => changeTab(entry.id)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active ? "bg-paper text-ink shadow-[0_2px_8px_rgba(34,27,22,0.1)]" : "text-muted hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {entry.label}
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold tabular-nums",
                    entry.id === "shopping" && entry.count > 0
                      ? active
                        ? "bg-brand text-white"
                        : "bg-brand-soft text-brand-dark"
                      : active
                        ? "bg-cream-deep text-muted"
                        : "bg-paper/60 text-muted",
                  )}
                >
                  {entry.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search ingredients or quantities"
            aria-label="Search ingredients"
            className="h-11 w-full rounded-full border border-line bg-paper pl-10 pr-10 text-sm text-ink placeholder:text-faint shadow-sm transition focus:border-brand/55 focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cream hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      {tab === "all" ? (
        <>
          {ingredients.length === 0 ? (
            <EmptyState
              icon={Boxes}
              className="mt-6"
              title="Your pantry list is empty."
              description="Add the ingredients you bake with most — chocolate, flour, butter, cream — and mark them low or out as you go."
              action={
                <Button size="md" className="rounded-full px-5" onClick={() => setEditing({ ingredient: null, key: Date.now() })}>
                  <Plus className="h-4 w-4" aria-hidden />
                  Add your first ingredient
                </Button>
              }
            />
          ) : visibleAll.length === 0 ? (
            <EmptyState
              icon={Search}
              className="mt-6"
              compact
              title={`No ingredients match “${query.trim()}”`}
              description="Try a shorter word, or clear the search to see everything in your pantry."
              action={
                <Button variant="secondary" size="md" className="rounded-full" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              }
            />
          ) : (
            <section className="mt-5 overflow-hidden rounded-[1.6rem] border border-line/80 bg-paper shadow-card">
              <div className="hidden items-center justify-between border-b border-line/70 bg-paper-warm/70 px-5 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-faint md:flex">
                <span>Ingredient</span>
                <span className="pr-[92px]">Tap a status to update · edit or delete</span>
              </div>
              <ul className="divide-y divide-line/70">
                {visibleAll.map((item) => (
                  <IngredientRow key={item.id} item={item} />
                ))}
              </ul>
            </section>
          )}
          {visibleAll.length > 0 ? (
            <p className="mt-4 text-center text-xs text-faint">
              {pluralize(ingredients.length, "ingredient")} tracked · statuses save instantly
              {normalizedQuery ? ` · showing ${visibleAll.length}` : ""}
            </p>
          ) : null}
        </>
      ) : (
        <>
          {neededCount === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              className="mt-6"
              title={query.trim() ? "Nothing on your shopping list matches." : "Your kitchen is fully stocked."}
              description={
                query.trim()
                  ? "Only low and out-of-stock items show on the shopping list. Clear the search to see them, or switch to All stock."
                  : "Nothing is running low or out of stock right now. When something needs restocking, mark it low or out and it will appear here."
              }
              action={
                query.trim() ? (
                  <Button variant="secondary" size="md" className="rounded-full" onClick={() => setQuery("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button variant="secondary" size="md" className="rounded-full" onClick={() => changeTab("all")}>
                    <Boxes className="h-4 w-4" aria-hidden />
                    View all stock
                  </Button>
                )
              }
            />
          ) : (
            <>
              {/* Share card */}
              <section className="relative mt-5 overflow-hidden rounded-[1.7rem] bg-espresso p-5 text-paper shadow-lift sm:p-6">
                <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-brand/25 blur-3xl" aria-hidden />
                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">Shopping list</p>
                    <h2 className="mt-2 font-display text-[1.7rem] font-semibold leading-tight sm:text-[2rem]">
                      {pluralize(neededCount, "thing")} to pick up.
                    </h2>
                    <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-paper/60">
                      {outItems.length > 0 ? `${pluralize(outItems.length, "item")} out of stock` : "Nothing fully out of stock"}
                      {lowItems.length > 0 ? ` · ${pluralize(lowItems.length, "item")} running low` : ""}. Estimated restock
                      budget <span className="font-semibold text-paper/90">{formatINR(restockBudget)}</span> based on the last
                      prices you paid.
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
                    <Button variant="secondary" size="md" className="rounded-2xl" onClick={() => void copyList()}>
                      <Copy className="h-4 w-4" aria-hidden />
                      Copy list
                    </Button>
                    <a
                      href={whatsappShareUrl(listText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonStyles({ variant: "whatsapp", size: "md", className: "rounded-2xl" })}
                    >
                      <WhatsAppGlyph className="h-4 w-4" />
                      Share on WhatsApp
                    </a>
                  </div>
                </div>
                <pre className="relative mt-5 max-h-[190px] overflow-y-auto whitespace-pre-wrap rounded-2xl bg-white/[0.06] px-4 py-3.5 font-sans text-[13px] leading-relaxed text-paper/80 ring-1 ring-white/10 thin-scrollbar">
                  {listText}
                </pre>
              </section>

              {visibleShopping.length === 0 ? (
                <EmptyState
                  icon={Search}
                  className="mt-5"
                  compact
                  title={`No shopping items match “${query.trim()}”`}
                  description="Only low and out-of-stock items show here. Clear the search to see the full list."
                  action={
                    <Button variant="secondary" size="md" className="rounded-full" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  }
                />
              ) : (
                <div className="mt-6 space-y-6">
                  {outItems.length > 0 && (normalizedQuery === "" || visibleShopping.some((item) => item.status === "out")) ? (
                    <section>
                      <SectionHeading
                        title="Out of stock"
                        count={normalizedQuery ? visibleShopping.filter((item) => item.status === "out").length : outItems.length}
                        subtitle="Pick these up first — some bakes may be waiting on them."
                      />
                      <div className="overflow-hidden rounded-[1.6rem] border border-line/80 bg-paper shadow-card">
                        <ul className="divide-y divide-line/70">
                          {visibleShopping
                            .filter((item) => item.status === "out")
                            .map((item) => (
                              <IngredientRow key={item.id} item={item} />
                            ))}
                        </ul>
                      </div>
                    </section>
                  ) : null}

                  {lowItems.length > 0 && (normalizedQuery === "" || visibleShopping.some((item) => item.status === "low")) ? (
                    <section>
                      <SectionHeading
                        title="Running low"
                        count={normalizedQuery ? visibleShopping.filter((item) => item.status === "low").length : lowItems.length}
                        subtitle="Top these up on your next shop so you're never caught short."
                      />
                      <div className="overflow-hidden rounded-[1.6rem] border border-line/80 bg-paper shadow-card">
                        <ul className="divide-y divide-line/70">
                          {visibleShopping
                            .filter((item) => item.status === "low")
                            .map((item) => (
                              <IngredientRow key={item.id} item={item} />
                            ))}
                        </ul>
                      </div>
                    </section>
                  ) : null}

                  <p className="flex items-center justify-center gap-1.5 text-center text-xs text-faint">
                    <ClipboardList className="h-3.5 w-3.5" aria-hidden />
                    Tap <span className="font-semibold text-sage">In stock</span> once you&apos;ve bought something — it leaves this list right away.
                  </p>
                </div>
              )}
            </>
          )}
        </>
      )}

      {editing ? (
        <IngredientSheet
          key={editing.key}
          ingredient={editing.ingredient}
          onClose={() => setEditing(null)}
          onSaved={(name, isNew) => {
            setEditing(null);
            toast.success(isNew ? `${name} added to stock.` : `${name} updated.`);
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
        title={`Delete ${deleteTarget?.name ?? "this ingredient"}?`}
        description="It disappears from your stock list and shopping list. Any logged expenses linked to it stay in your ledger, just without the link."
        confirmLabel="Delete ingredient"
        cancelLabel="Keep it"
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
