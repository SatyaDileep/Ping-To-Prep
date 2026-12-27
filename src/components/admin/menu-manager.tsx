"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  Check,
  ChefHat,
  ImageIcon,
  Percent,
  Plus,
  Sparkles,
  SquarePen,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader, SectionHeading } from "@/components/admin/shell";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Select,
  Sheet,
  Switch,
  Textarea,
} from "@/components/ui";
import { cn, formatINR, pluralize } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { MenuItem, MenuItemInput } from "@/lib/types";

const CATEGORY_OPTIONS = ["Cakes", "Bakes", "Confections", "Breads", "Cookies", "Savoury"];

const IMAGE_PRESETS: Array<{ src: string; label: string }> = [
  { src: "/images/menu/egg-blondie.png", label: "Egg blondie" },
  { src: "/images/menu/eggless-blondie.png", label: "Eggless blondie" },
  { src: "/images/menu/egg-cakey-brownie.png", label: "Cakey brownie" },
  { src: "/images/menu/eggless-cakey-brownie.png", label: "Eggless cakey brownie" },
  { src: "/images/menu/eggless-fudgy-brownie.png", label: "Eggless fudgy brownie" },
  { src: "/images/menu/egg-fudgy-brownie.png", label: "Fudgy brownie" },
  { src: "/images/menu/brownies.jpg", label: "Brownies" },
  { src: "/images/menu/hero-cake.jpg", label: "Celebration cake" },
];

const FALLBACK_IMAGE = "/images/menu/hero-cake.jpg";

interface VariantDraft {
  key: string;
  label: string;
  price: string;
  cost: string;
}

interface MenuDraft {
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
  variants: VariantDraft[];
}

function toNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function marginFor(price: number, cost: number) {
  if (price <= 0) return 0;
  return ((price - cost) / price) * 100;
}

function draftFromItem(item: MenuItem | null): MenuDraft {
  if (!item) {
    return {
      name: "",
      category: "Cakes",
      description: "",
      imageUrl: "",
      isAvailable: true,
      variants: [{ key: "variant-1", label: "", price: "", cost: "" }],
    };
  }
  const source =
    item.variants.length > 0
      ? item.variants
      : [
          {
            label: item.variant_label,
            selling_price: item.selling_price,
            base_estimated_cost: item.base_estimated_cost ?? 0,
          },
        ];
  return {
    name: item.name,
    category: item.category,
    description: item.description,
    imageUrl: item.image_url ?? "",
    isAvailable: item.is_available,
    variants: source.map((variant, index) => ({
      key: `variant-${index}-${Date.now()}`,
      label: variant.label,
      price: String(variant.selling_price),
      cost: String(variant.base_estimated_cost ?? 0),
    })),
  };
}

function VariantSummary({ item, showProfit }: { item: MenuItem; showProfit: boolean }) {
  const variants =
    item.variants.length > 0
      ? item.variants
      : [
          {
            label: item.variant_label,
            selling_price: item.selling_price,
            base_estimated_cost: item.base_estimated_cost ?? 0,
          },
        ];

  return (
    <ul className="mt-3.5 divide-y divide-line/60 overflow-hidden rounded-2xl bg-paper-warm ring-1 ring-line/70">
      {variants.map((variant) => {
        const cost = variant.base_estimated_cost ?? 0;
        const margin = marginFor(variant.selling_price, cost);
        return (
          <li key={variant.label} className="flex items-center gap-3 px-3.5 py-2.5 text-[12.5px]">
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug text-ink">{variant.label}</p>
              {showProfit ? (
                <p className="mt-0.5 text-[11px] tabular-nums text-muted">
                  Cost {formatINR(cost)} ·{" "}
                  <span className={cn("font-semibold", variant.selling_price - cost >= 0 ? "text-sage" : "text-[#a33a2c]")}>
                    est. profit {formatINR(variant.selling_price - cost)}
                  </span>
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-semibold tabular-nums text-ink">{formatINR(variant.selling_price)}</span>
              {showProfit ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                    margin >= 55
                      ? "bg-sage-soft text-sage"
                      : margin >= 35
                        ? "bg-amber-soft text-amber"
                        : "bg-[#fbe4e1] text-[#a33a2c]",
                  )}
                >
                  {margin.toFixed(0)}%
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function MenuItemCard({
  item,
  showProfit,
  onEdit,
  onArchive,
  onToggle,
  busy,
}: {
  item: MenuItem;
  showProfit: boolean;
  onEdit: (item: MenuItem) => void;
  onArchive: (item: MenuItem) => void;
  onToggle: (item: MenuItem, next: boolean) => void;
  busy: boolean;
}) {
  const archived = Boolean(item.is_archived);
  const primary = item.variants[0];
  const price = primary?.selling_price ?? item.selling_price;
  const image = item.image_url || FALLBACK_IMAGE;

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-[1.7rem] border border-line/80 bg-paper shadow-card transition duration-200 hover:shadow-lift",
        archived && "opacity-80",
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-cream-deep">
        <Image
          src={image}
          alt={item.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 400px"
          className={cn(
            "object-cover transition duration-500 group-hover:scale-[1.035]",
            (archived || !item.is_available) && "saturate-[0.7]",
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 via-transparent to-transparent" aria-hidden />
        <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
          {archived ? (
            <span className="rounded-full bg-espresso/85 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-paper">
              Archived
            </span>
          ) : !item.is_available ? (
            <span className="rounded-full bg-[#fbe4e1] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#8f3427]">
              Sold out
            </span>
          ) : null}
        </div>
        <span className="absolute bottom-3.5 left-4 font-display text-[1.55rem] font-semibold leading-none text-paper drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]">
          {formatINR(price)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-2 min-h-[3rem] font-display text-[1.3rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
              {item.name}
            </h3>
            <p className="mt-1.5 line-clamp-2 min-h-[42px] text-[13px] leading-relaxed text-muted">{item.description}</p>
          </div>
        </div>

        <VariantSummary item={item} showProfit={showProfit} />

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          {!archived ? (
            <label className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
              <Switch
                checked={item.is_available}
                onChange={(next) => onToggle(item, next)}
                label={`${item.is_available ? "Mark" : "Bring back"} ${item.name} ${item.is_available ? "sold out" : "in stock"}`}
                disabled={busy}
              />
              <span className={cn("whitespace-nowrap", item.is_available ? "text-sage" : "text-muted")}>
                {item.is_available ? "Available" : "Sold out"}
              </span>
            </label>
          ) : (
            <span className="text-xs text-muted">Not shown to customers</span>
          )}

          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="secondary" size="sm" className="rounded-full" onClick={() => onEdit(item)}>
              <SquarePen className="h-3.5 w-3.5" aria-hidden />
              Edit
            </Button>
            {archived ? (
              <Button
                variant="ghost"
                size="iconSm"
                className="rounded-full"
                title="Restore to menu"
                aria-label={`Restore ${item.name} to the menu`}
                loading={busy}
                onClick={() => onArchive(item)}
              >
                <ArchiveRestore className="h-4 w-4" aria-hidden />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="iconSm"
                className="rounded-full text-muted hover:text-[#a33a2c]"
                title="Archive item"
                aria-label={`Archive ${item.name}`}
                loading={busy}
                onClick={() => onArchive(item)}
              >
                <Archive className="h-4 w-4" aria-hidden />
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function MenuItemSheet({
  item,
  showProfit,
  onClose,
  onSaved,
}: {
  item: MenuItem | null;
  showProfit: boolean;
  onClose: () => void;
  onSaved: (name: string, isNew: boolean) => void;
}) {
  const { menu, saveMenuItem } = useStore();
  const [draft, setDraft] = useState<MenuDraft>(() => draftFromItem(item));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [customCategory, setCustomCategory] = useState(false);
  const variantCounterRef = useRef(0);

  const categories = useMemo(() => {
    const set = new Set(CATEGORY_OPTIONS);
    menu.forEach((entry) => {
      if (entry.category) set.add(entry.category);
    });
    if (draft.category) set.add(draft.category);
    return Array.from(set);
  }, [menu, draft.category]);

  const variantStats = draft.variants.map((variant) => {
    const price = toNumber(variant.price);
    const cost = toNumber(variant.cost);
    return { price, cost, margin: marginFor(price, cost) };
  });
  const avgMargin =
    variantStats.length > 0 ? variantStats.reduce((sum, entry) => sum + entry.margin, 0) / variantStats.length : 0;
  const priceRange = variantStats.map((entry) => entry.price).filter((value) => value > 0);

  function updateVariant(key: string, patch: Partial<VariantDraft>) {
    setDraft((current) => ({
      ...current,
      variants: current.variants.map((variant) => (variant.key === key ? { ...variant, ...patch } : variant)),
    }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(next)
        .filter((name) => name.startsWith("variant-") || name === "variants")
        .forEach((name) => delete next[name]);
      return next;
    });
  }

  function addVariant() {
    variantCounterRef.current += 1;
    const nextId = variantCounterRef.current;
    setDraft((current) => ({
      ...current,
      variants: [
        ...current.variants,
        { key: `variant-new-${nextId}`, label: "", price: "", cost: "" },
      ],
    }));
  }

  function removeVariant(key: string) {
    setDraft((current) => ({
      ...current,
      variants: current.variants.filter((variant) => variant.key !== key),
    }));
  }

  function validate() {
    const next: Record<string, string> = {};
    if (draft.name.trim().length < 2) next.name = "Give this bake a name customers will recognise.";
    if (draft.name.trim().length > 70) next.name = "Keep the name under 70 characters.";
    if (!draft.category.trim() && !customCategory) next.category = "Pick or type a category.";
    else if (customCategory && draft.category.trim().length < 2) next.category = "Type a category name.";
    if (draft.description.trim().length < 10) next.description = "Add a short, appetising description (10+ characters).";
    if (draft.variants.length === 0) next.variants = "Add at least one size or pack option.";
    const seen = new Set<string>();
    draft.variants.forEach((variant, index) => {
      const label = variant.label.trim();
      if (!label) next[`variant-${variant.key}-label`] = `Name option ${index + 1} (e.g. 500 g, Box of 6).`;
      else if (seen.has(label.toLowerCase())) next[`variant-${variant.key}-label`] = "Each option needs a unique name.";
      else seen.add(label.toLowerCase());
      const price = toNumber(variant.price);
      if (variant.price.trim() === "" || price <= 0) next[`variant-${variant.key}-price`] = "Selling price must be above ₹0.";
      const cost = toNumber(variant.cost);
      if (variant.cost.trim() === "" || cost < 0) next[`variant-${variant.key}-cost`] = "Enter a cost of ₹0 or more.";
      if (price > 0 && cost > price) next[`variant-${variant.key}-cost`] = "Cost is higher than the selling price — check the numbers.";
    });
    if (draft.imageUrl.trim().length > 0 && !/^(\/|https?:\/\/)/i.test(draft.imageUrl.trim())) {
      next.imageUrl = "Use a path starting with / or a full https:// image link.";
    }
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      toast.error("A few menu details need a second look.", { description: next[first] });
      return false;
    }
    return true;
  }

  async function handleSave() {
    if (saving) return;
    if (!validate()) return;

    const variants = draft.variants.map((variant) => ({
      label: variant.label.trim(),
      selling_price: Math.round(toNumber(variant.price) * 100) / 100,
      base_estimated_cost: Math.round(toNumber(variant.cost) * 100) / 100,
    }));
    const input: MenuItemInput = {
      id: item?.id,
      name: draft.name.trim(),
      category: draft.category.trim() || "Cakes",
      description: draft.description.trim(),
      variants,
      image_url: draft.imageUrl.trim() || null,
      is_available: draft.isAvailable,
      is_archived: item?.is_archived ?? false,
      sort_order: item?.sort_order ?? menu.reduce((max, entry) => Math.max(max, entry.sort_order ?? 0), 0) + 1,
    };

    setSaving(true);
    try {
      await saveMenuItem(input);
      onSaved(input.name, !item);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the menu item. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const previewImage = draft.imageUrl.trim() || FALLBACK_IMAGE;

  return (
    <Sheet
      open
      onClose={() => {
        if (!saving) onClose();
      }}
      eyebrow={item ? "Edit menu item" : "New menu item"}
      title={item ? item.name : "Add a bake to your menu"}
      description="Customers see the name, photo, description and price. Cost stays private."
      size="xl"
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" size="lg" className="flex-1 rounded-2xl" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button size="lg" className="flex-1 rounded-2xl" loading={saving} onClick={() => void handleSave()}>
            {!saving ? <Check className="h-4 w-4" aria-hidden /> : null}
            {saving ? "Saving…" : item ? "Save changes" : "Add to menu"}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Preview strip */}
        <div className="flex items-center gap-4 rounded-[1.4rem] bg-paper-warm p-3.5 ring-1 ring-line/70">
          <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-cream-deep">
            <Image src={previewImage} alt="" fill sizes="96px" className="object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-faint">Customer sees</p>
            <p className="mt-1 truncate font-display text-[1.2rem] font-semibold leading-tight text-ink">
              {draft.name.trim() || "Your new bake"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {draft.category.trim() || "Category"}
              {priceRange.length > 0
                ? ` · ${
                    Math.min(...priceRange) === Math.max(...priceRange)
                      ? formatINR(Math.min(...priceRange))
                      : `${formatINR(Math.min(...priceRange))} – ${formatINR(Math.max(...priceRange))}`
                  }`
                : " · Set a price"}
            </p>
          </div>
          {showProfit ? (
            <div className="hidden shrink-0 rounded-2xl bg-espresso px-3.5 py-2.5 text-right text-paper sm:block">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-paper/50">Avg margin</p>
              <p className={cn("mt-1 font-display text-xl font-semibold leading-none", avgMargin >= 0 ? "text-gold" : "text-[#f3b8b0]")}>
                {avgMargin.toFixed(0)}%
              </p>
            </div>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Item name" htmlFor="menu-name" error={errors.name}>
            <Input
              id="menu-name"
              value={draft.name}
              onChange={(event) => {
                setDraft((current) => ({ ...current, name: event.target.value }));
                setErrors((current) => ({ ...current, name: "" }));
              }}
              placeholder="e.g. Pistachio Cardamom Cake"
              maxLength={70}
              invalid={Boolean(errors.name)}
            />
          </Field>

          <Field label="Category" htmlFor="menu-category" error={errors.category}>
            {customCategory ? (
              <div className="flex gap-2">
                <Input
                  id="menu-category"
                  value={draft.category}
                  onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}
                  placeholder="Type a category"
                  autoFocus
                  invalid={Boolean(errors.category)}
                />
                <Button
                  variant="secondary"
                  size="icon"
                  className="shrink-0 rounded-2xl"
                  aria-label="Choose from existing categories"
                  onClick={() => {
                    setCustomCategory(false);
                    setDraft((current) => ({ ...current, category: CATEGORY_OPTIONS[0] }));
                  }}
                >
                  <BookOpen className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            ) : (
              <Select
                id="menu-category"
                value={draft.category}
                onChange={(event) => {
                  if (event.target.value === "__custom") {
                    setCustomCategory(true);
                    setDraft((current) => ({ ...current, category: "" }));
                    return;
                  }
                  setDraft((current) => ({ ...current, category: event.target.value }));
                }}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
                <option value="__custom">+ New category…</option>
              </Select>
            )}
          </Field>
        </div>

        <Field label="Description" htmlFor="menu-description" error={errors.description} hint="A sentence or two about what makes it special. Shown on the public menu.">
          <Textarea
            id="menu-description"
            value={draft.description}
            onChange={(event) => {
              setDraft((current) => ({ ...current, description: event.target.value }));
              setErrors((current) => ({ ...current, description: "" }));
            }}
            placeholder="Deep dark chocolate sponge, silky ganache and a mirror glaze…"
            maxLength={320}
            invalid={Boolean(errors.description)}
            className="min-h-[92px]"
          />
        </Field>

        {/* Variants */}
        <section>
          <div className="mb-2.5 flex items-end justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-ink">Sizes, packs & pricing</p>
              <p className="mt-0.5 text-xs text-muted">Selling price is public. Base cost is only ever visible to you.</p>
            </div>
            <span className="text-[11px] font-medium text-faint">{pluralize(draft.variants.length, "option")}</span>
          </div>

          {errors.variants ? (
            <p className="mb-2.5 rounded-xl bg-[#fbe4e1] px-3.5 py-2.5 text-xs font-medium text-[#a33a2c]" role="alert">
              {errors.variants}
            </p>
          ) : null}

          <ul className="space-y-2.5">
            {draft.variants.map((variant, index) => {
              const labelError = errors[`variant-${variant.key}-label`];
              const priceError = errors[`variant-${variant.key}-price`];
              const costError = errors[`variant-${variant.key}-cost`];
              const stats = variantStats[index];
              return (
                <li key={variant.key} className="rounded-[1.3rem] border border-line/80 bg-paper-warm/60 p-3 sm:p-3.5">
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)_minmax(0,0.85fr)_auto] sm:items-start">
                    <Field label="Size / pack" error={labelError}>
                      <Input
                        value={variant.label}
                        onChange={(event) => updateVariant(variant.key, { label: event.target.value })}
                        placeholder={index === 0 ? "e.g. 500 g" : "e.g. 1 kg"}
                        aria-label={`Option ${index + 1} name`}
                        invalid={Boolean(labelError)}
                        maxLength={32}
                      />
                    </Field>
                    <Field label="Selling price (₹)" error={priceError}>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        value={variant.price}
                        onFocus={(event) => event.target.select()}
                        onChange={(event) => updateVariant(variant.key, { price: event.target.value.replace(/-/g, "") })}
                        placeholder="0"
                        aria-label={`Option ${index + 1} selling price`}
                        invalid={Boolean(priceError)}
                      />
                    </Field>
                    <Field label="Base cost (₹)" error={costError}>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        value={variant.cost}
                        onFocus={(event) => event.target.select()}
                        onChange={(event) => updateVariant(variant.key, { cost: event.target.value.replace(/-/g, "") })}
                        placeholder="0"
                        aria-label={`Option ${index + 1} estimated cost`}
                        invalid={Boolean(costError)}
                      />
                    </Field>
                    <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end sm:pt-[26px]">
                      {showProfit ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums",
                            stats.margin >= 0 ? "bg-sage-soft text-sage" : "bg-[#fbe4e1] text-[#a33a2c]",
                          )}
                          title="Estimated profit margin at this selling price"
                        >
                          <Percent className="h-3 w-3" aria-hidden />
                          {stats.margin.toFixed(0)}% margin
                        </span>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="iconSm"
                        className="rounded-full text-muted hover:text-[#a33a2c]"
                        disabled={draft.variants.length <= 1}
                        onClick={() => removeVariant(variant.key)}
                        aria-label={`Remove option ${index + 1}${variant.label ? `: ${variant.label}` : ""}`}
                        title={draft.variants.length <= 1 ? "An item needs at least one option" : "Remove option"}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                  {showProfit && stats.price > 0 ? (
                    <p className="mt-2 text-[11px] text-faint">
                      Profit per unit{" "}
                      <span className={cn("font-semibold", stats.price - stats.cost >= 0 ? "text-sage" : "text-[#a33a2c]")}>
                        {formatINR(stats.price - stats.cost)}
                      </span>{" "}
                      at a base cost of {formatINR(stats.cost)}.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <Button variant="secondary" size="md" className="mt-3 rounded-full" onClick={addVariant}>
            <Plus className="h-4 w-4" aria-hidden />
            Add another size or pack
          </Button>
        </section>

        {/* Image */}
        <section>
          <p className="text-[13px] font-semibold text-ink">Photo</p>
          <p className="mt-0.5 text-xs text-muted">Pick one of your bakery photos, or paste a link to a new one.</p>
          <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {IMAGE_PRESETS.map((preset) => {
              const active = draft.imageUrl.trim() === preset.src;
              return (
                <button
                  key={preset.src}
                  type="button"
                  onClick={() => setDraft((current) => ({ ...current, imageUrl: preset.src }))}
                  aria-label={`Use ${preset.label} photo`}
                  aria-pressed={active}
                  className={cn(
                    "group relative aspect-square overflow-hidden rounded-xl border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    active ? "border-brand ring-2 ring-brand/20" : "border-transparent hover:border-line-strong",
                  )}
                >
                  <Image src={preset.src} alt="" fill sizes="80px" className="object-cover" />
                  {active ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-espresso/35">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                      </span>
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="mt-3">
            <Field label="Or paste an image URL" htmlFor="menu-image" error={errors.imageUrl} optional>
              <div className="relative">
                <ImageIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
                <Input
                  id="menu-image"
                  value={draft.imageUrl}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, imageUrl: event.target.value }));
                    setErrors((current) => ({ ...current, imageUrl: "" }));
                  }}
                  placeholder="/images/menu/… or https://…"
                  className="pl-10"
                  invalid={Boolean(errors.imageUrl)}
                />
              </div>
            </Field>
          </div>
        </section>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-line/80 bg-paper-warm px-4 py-3.5">
          <div>
            <p className="text-[13px] font-semibold text-ink">Available to order today</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              {draft.isAvailable
                ? "Customers can add this to their bag right now."
                : "It stays visible on the menu marked as sold out, but can't be ordered."}
            </p>
          </div>
          <Switch
            checked={draft.isAvailable}
            onChange={(next) => setDraft((current) => ({ ...current, isAvailable: next }))}
            label="Available to order today"
          />
        </div>
      </div>
    </Sheet>
  );
}

export function MenuManager() {
  const { menu, toggleMenuItemAvailability, setMenuItemArchived } = useStore();
  const [editing, setEditing] = useState<{ item: MenuItem | null; key: number } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<MenuItem | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [category, setCategory] = useState<string>("all");
  const [showProfit, setShowProfit] = useState(false);

  const activeItems = useMemo(() => menu.filter((item) => !item.is_archived), [menu]);
  const archivedItems = useMemo(() => menu.filter((item) => item.is_archived), [menu]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    activeItems.forEach((item) => set.add(item.category));
    return Array.from(set);
  }, [activeItems]);

  const visibleActive = useMemo(
    () => (category === "all" ? activeItems : activeItems.filter((item) => item.category === category)),
    [activeItems, category],
  );

  const stats = useMemo(() => {
    const margins = activeItems.map((item) => {
      const variant = item.variants[0];
      const price = variant?.selling_price ?? item.selling_price;
      const cost = variant?.base_estimated_cost ?? item.base_estimated_cost ?? 0;
      return marginFor(price, cost);
    });
    const avgMargin = margins.length > 0 ? margins.reduce((sum, value) => sum + value, 0) / margins.length : 0;
    return {
      liveCount: activeItems.length,
      availableCount: activeItems.filter((item) => item.is_available).length,
      soldOutCount: activeItems.filter((item) => !item.is_available).length,
      avgMargin,
    };
  }, [activeItems]);

  async function handleToggle(item: MenuItem, next: boolean) {
    setBusyId(item.id);
    try {
      await toggleMenuItemAvailability(item.id, next);
      toast.success(next ? `${item.name} is available again.` : `${item.name} is marked sold out.`, {
        description: next
          ? "Customers can order it from the menu right away."
          : "It stays on the menu with a sold-out badge so nobody gets a surprise.",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update availability. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmArchive() {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const restoring = Boolean(archiveTarget.is_archived);
      await setMenuItemArchived(archiveTarget.id, !restoring);
      toast.success(
        restoring ? `${archiveTarget.name} is back on the menu.` : `${archiveTarget.name} moved to archive.`,
        {
          description: restoring
            ? "Re-enable availability when you're ready to take orders for it."
            : "It's hidden from customers and keeps its place for when you bring it back.",
        },
      );
      setArchiveTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the menu item. Try again.");
    } finally {
      setArchiving(false);
    }
  }

  return (
    <>
      <AdminPageHeader
          eyebrow="Menu"
        title="Menu & pricing"
        subtitle="Set the price and cost for each bake."
        actions={
          <Button
            size="md"
            className="rounded-full px-5"
            onClick={() => setEditing({ item: null, key: Date.now() })}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add menu item
          </Button>
        }
      />

      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1.5 text-sage">
          <ChefHat className="h-3.5 w-3.5" aria-hidden />
          {stats.availableCount} orderable
        </span>
        {stats.soldOutCount > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-brand-dark">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            {stats.soldOutCount} sold out
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-muted">
          {pluralize(activeItems.length, "item")} on the menu{archivedItems.length > 0 ? ` · ${archivedItems.length} archived` : ""}
        </span>
        {showProfit ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-3 py-1.5 text-gold">
            <Percent className="h-3.5 w-3.5" aria-hidden />
            Avg. margin {stats.avgMargin.toFixed(0)}%
          </span>
        ) : null}
        <label className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 text-muted">
          <Switch checked={showProfit} onChange={setShowProfit} label="Show estimated profit and cost" />
          Show profit
        </label>
      </div>

      {activeItems.length > 0 ? (
        <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Filter menu by category">
          {[{ id: "all", label: "All bakes" }, ...categories.map((entry) => ({ id: entry, label: entry }))].map((entry) => {
            const active = category === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(entry.id)}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "border-espresso bg-espresso text-paper"
                    : "border-line bg-paper text-muted hover:border-line-strong hover:text-ink",
                )}
              >
                {entry.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums",
                    active ? "bg-white/15 text-gold" : "bg-cream-deep text-muted",
                  )}
                >
                  {entry.id === "all" ? activeItems.length : activeItems.filter((item) => item.category === entry.id).length}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {activeItems.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          className="mt-6"
          title="Your menu is empty."
          description="Add your first bake with a photo, sizes and prices. It appears on the public storefront the moment you save it."
          action={
            <Button size="md" className="rounded-full px-5" onClick={() => setEditing({ item: null, key: Date.now() })}>
              <Plus className="h-4 w-4" aria-hidden />
              Add your first bake
            </Button>
          }
        />
      ) : visibleActive.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          className="mt-6"
          compact
          title={`No bakes in ${category} right now.`}
          description="Try another category to see the rest of your menu."
          action={
            <Button variant="secondary" size="md" className="rounded-full" onClick={() => setCategory("all")}>
              Show all bakes
            </Button>
          }
        />
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleActive.map((item) => (
            <MenuItemCard
              key={item.id}
              item={item}
              showProfit={showProfit}
              busy={busyId === item.id || archiving}
              onEdit={(entry) => setEditing({ item: entry, key: Date.now() })}
              onArchive={(entry) => setArchiveTarget(entry)}
              onToggle={(entry, next) => void handleToggle(entry, next)}
            />
          ))}
        </div>
      )}

      {archivedItems.length > 0 ? (
        <section className="mt-10">
          <SectionHeading
            title="Archived"
            count={archivedItems.length}
            subtitle="Hidden from the storefront and from new orders. Restore any item whenever it's back for the season."
          />
          <div className="overflow-hidden rounded-[1.6rem] border border-line/80 bg-paper shadow-card">
            <ul className="divide-y divide-line/70">
              {archivedItems.map((item) => {
                const image = item.image_url || FALLBACK_IMAGE;
                return (
                  <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                    <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-2xl bg-cream-deep opacity-80">
                      <Image src={image} alt="" fill sizes="80px" className="object-cover grayscale-[35%]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-[1.15rem] font-semibold leading-tight text-ink">{item.name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {item.category} · {formatINR(item.variants[0]?.selling_price ?? item.selling_price)} ·{" "}
                        {pluralize(item.variants.length || 1, "option")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setEditing({ item, key: Date.now() })}>
                        <SquarePen className="h-3.5 w-3.5" aria-hidden />
                        Edit
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="rounded-full"
                        loading={archiving && archiveTarget?.id === item.id}
                        onClick={() => setArchiveTarget(item)}
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" aria-hidden />
                        Restore
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {editing ? (
        <MenuItemSheet
          key={editing.key}
          item={editing.item}
          showProfit={showProfit}
          onClose={() => setEditing(null)}
          onSaved={(name, isNew) => {
            setEditing(null);
            toast.success(isNew ? `${name} is live on your menu.` : `${name} updated.`, {
              description: isNew
                ? "Customers can see it on the storefront straight away."
                : "New prices and costs apply to future orders. Existing orders keep what was agreed.",
            });
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => {
          if (!archiving) setArchiveTarget(null);
        }}
        onConfirm={confirmArchive}
        loading={archiving}
        tone={archiveTarget?.is_archived ? "primary" : "danger"}
        title={
          archiveTarget?.is_archived
            ? `Restore ${archiveTarget.name}?`
            : `Archive ${archiveTarget?.name ?? "this item"}?`
        }
        description={
          archiveTarget?.is_archived
            ? "It returns to your menu, hidden from customers until you toggle it as available. You can then update its photo, prices and costs."
            : "It disappears from the public storefront and can't be ordered. Existing orders that include it are not affected. You can restore it any time."
        }
        confirmLabel={archiveTarget?.is_archived ? "Restore item" : "Archive item"}
        cancelLabel="Keep it as is"
      />
    </>
  );
}
