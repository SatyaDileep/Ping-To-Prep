"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowDown, ChefHat, Croissant, Plus } from "lucide-react";
import { toast } from "sonner";
import { PublicHeader } from "@/components/shop/chrome";
import { Reveal, ScrollProgress } from "@/components/reveal";
import { Button, EmptyState, Skeleton, buttonStyles } from "@/components/ui";
import { useCart } from "@/lib/cart";
import { BUSINESS } from "@/lib/config";
import { cn, formatINR } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { MenuItem, MenuVariant } from "@/lib/types";

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[470px] lg:mr-0">
      <div className="absolute -right-5 top-8 hidden h-40 w-40 rounded-full bg-brand/10 sm:block" aria-hidden />
      <div className="grain absolute -left-6 bottom-12 hidden h-36 w-36 rounded-[2rem] opacity-20 sm:block" aria-hidden />
      <div className="relative aspect-[5/4] overflow-hidden rounded-[2.2rem] bg-cream-deep ring-1 ring-white/60 shadow-lift sm:aspect-[4/3] lg:aspect-[4/5] lg:rounded-t-[13rem] lg:rounded-b-[2.6rem]">
        <Image
          src="/images/menu/egg-fudgy-brownie.png"
          alt="Fresh brownies from Uma's Bakehub"
          fill
          preload
          fetchPriority="high"
          sizes="(max-width: 1024px) 92vw, 470px"
          className="object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-espresso/45 via-espresso/10 to-transparent" aria-hidden />
        <span className="absolute bottom-4 left-4 rounded-full bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold text-ink shadow-sm backdrop-blur sm:bottom-6 sm:left-6">
          Made to order · {BUSINESS.city}
        </span>
      </div>
    </div>
  );
}

function MenuCard({
  item,
  index,
  onAdd,
  quantityInOrder,
}: {
  item: MenuItem;
  index: number;
  onAdd: (item: MenuItem, variant: MenuVariant) => void;
  quantityInOrder: (menuItemId: string, variantLabel: string) => number;
}) {
  const variants = item.variants.length > 0 ? item.variants : [{ label: item.variant_label, selling_price: item.selling_price }];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = variants[Math.min(selectedIndex, variants.length - 1)];
  const inOrder = item.is_available ? quantityInOrder(item.id, selected.label) : 0;
  const available = item.is_available && !item.is_archived;

  function handleAdd() {
    if (!available) return;
    onAdd(item, selected);
    toast.success(`${item.name} added`, {
      description: `${selected.label} · ${formatINR(selected.selling_price)}`,
      duration: 2200,
    });
  }

  return (
    <article
      className="group flex animate-rise flex-col overflow-hidden rounded-[1.75rem] glass-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
      style={{ animationDelay: `${Math.min(index, 6) * 55}ms` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-cream-deep">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 31vw"
            className={cn(
              "object-cover transition duration-700 ease-out group-hover:scale-[1.045]",
              !available && "opacity-75 grayscale-[0.55]",
            )}
          />
        ) : (
          <div className="bg-checker-soft flex h-full w-full items-center justify-center text-brand/40">
            <Croissant className="h-14 w-14" aria-hidden />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="rounded-full bg-white/70 px-2.5 py-1.5 text-[11px] font-semibold leading-none text-ink shadow-sm backdrop-blur">
            {item.category}
          </span>
          {available ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1.5 text-[11px] font-semibold leading-none text-sage shadow-sm backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-sage" aria-hidden />
              Available
            </span>
          ) : (
            <span className="rounded-full bg-espresso/90 px-2.5 py-1.5 text-[11px] font-semibold leading-none text-paper shadow-sm backdrop-blur">
              Sold out
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[1.35rem] font-semibold leading-[1.15] text-ink">{item.name}</h3>
          <span className="shrink-0 font-display text-[1.3rem] font-semibold leading-none text-ink">
            {formatINR(selected.selling_price)}
          </span>
        </div>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{item.description}</p>

        <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label={`Choose size for ${item.name}`}>
          {variants.length > 1 ? (
            variants.map((variant, variantIndex) => {
              const active = variant.label === selected.label;
              return (
                <button
                  key={variant.label}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedIndex(variantIndex)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    active
                      ? "border-ink bg-ink text-paper shadow-sm"
                      : "glass-chip text-muted hover:border-line-strong hover:text-ink",
                  )}
                >
                  {variant.label}
                  <span className={cn("font-medium", active ? "text-paper/60" : "text-faint")}>
                    {formatINR(variant.selling_price)}
                  </span>
                </button>
              );
            })
          ) : (
            <span className="inline-flex items-center rounded-full bg-cream px-3 py-1.5 text-xs font-semibold text-muted">
              {selected.label}
            </span>
          )}
        </div>

        <div className="mt-5 flex flex-1 items-end pt-1">
          <Button
            size="lg"
            variant={!available ? "secondary" : inOrder > 0 ? "soft" : "primary"}
            disabled={!available}
            onClick={handleAdd}
            className="w-full rounded-2xl"
            aria-label={available ? `Add ${item.name} (${selected.label}) to order` : `${item.name} is sold out`}
          >
            {!available ? (
              "Sold out — back soon"
            ) : inOrder > 0 ? (
              <>
                <Plus className="h-4 w-4" aria-hidden />
                Add another
                <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-sage px-1.5 text-[11px] font-bold text-white">
                  {inOrder}
                </span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden />
                Add to order
              </>
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}

function MenuSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((item) => (
        <div key={item} className="glass-card overflow-hidden rounded-[1.75rem]">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="space-y-3 p-5">
            <div className="flex justify-between gap-4">
              <Skeleton className="h-6 w-3/5" />
              <Skeleton className="h-6 w-16" />
            </div>
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
            <div className="flex gap-2 pt-1">
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
            <Skeleton className="h-12 w-full rounded-2xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Storefront() {
  const { ready, menu } = useStore();
  const { addLine, quantityFor } = useCart();
  const [category, setCategory] = useState("All");

  const visibleMenu = useMemo(() => menu.filter((item) => !item.is_archived), [menu]);
  const categories = useMemo(() => {
    const seen: string[] = [];
    visibleMenu.forEach((item) => {
      if (!seen.includes(item.category)) seen.push(item.category);
    });
    return ["All", ...seen];
  }, [visibleMenu]);
  const activeCategory = categories.includes(category) ? category : "All";
  const filtered = useMemo(
    () => (activeCategory === "All" ? visibleMenu : visibleMenu.filter((item) => item.category === activeCategory)),
    [visibleMenu, activeCategory],
  );
  return (
    <>
      <PublicHeader />
      <ScrollProgress />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-brand/[0.055] blur-3xl" aria-hidden />
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-10 pt-8 sm:px-6 sm:pt-12 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14 lg:px-8 lg:pb-16 lg:pt-16">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
                <span className="h-px w-7 bg-brand" aria-hidden />
                {BUSINESS.ownerName}&apos;s kitchen · {BUSINESS.city}
              </div>
              <h1 className="mt-5 font-display text-[2.85rem] font-semibold leading-[0.98] tracking-[-0.035em] text-ink min-[390px]:text-[3.2rem] sm:text-[4.3rem] lg:text-[4.55rem]">
                Hi, I&apos;m {BUSINESS.ownerFirstName}.
                <br />
                <span className="font-light italic text-brand">I bake from my home.</span>
              </h1>
              <p className="mt-5 max-w-[24rem] text-[15px] leading-relaxed text-muted sm:text-base">
                Brownies, blondies and more — fresh from my oven to your table.
              </p>

              <div className="mt-7">
                <a href="#menu" className={buttonStyles({ size: "lg", className: "group rounded-full px-6" })}>
                  Order now
                  <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
                </a>
              </div>
            </div>

            <HeroVisual />
          </div>
        </section>

        {/* Menu */}
        <section id="menu" className="scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 pb-4 pt-12 sm:px-6 sm:pt-14 lg:px-8">
            <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">The menu</p>
                <h2 className="mt-2.5 max-w-xl font-display text-[2.1rem] font-semibold leading-[1.04] text-ink sm:text-[2.6rem]">
                  Pick your favourites.
                </h2>
              </div>
              <p className="max-w-[15rem] text-xs leading-relaxed text-muted sm:text-right">
                {visibleMenu.length > 0
                  ? `${visibleMenu.length} bakes · tap one to add it to your bag`
                  : "The menu is being freshly prepared."}
              </p>
            </Reveal>

            <div className="no-scrollbar -mx-4 mt-7 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist" aria-label="Menu categories">
              {categories.map((entry) => {
                const active = entry === activeCategory;
                const count = entry === "All" ? visibleMenu.length : visibleMenu.filter((item) => item.category === entry).length;
                return (
                  <button
                    key={entry}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(entry)}
                    className={cn(
                      "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                      active
                        ? "border-espresso bg-espresso text-paper shadow-[0_8px_18px_-10px_rgba(34,27,22,0.6)]"
                        : "glass-chip text-muted hover:border-line-strong hover:text-ink",
                    )}
                  >
                    {entry}
                    <span className={cn("text-[11px] font-bold", active ? "text-gold" : "text-faint")}>{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {!ready ? (
              <MenuSkeleton />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={ChefHat}
                title="The oven is just warming up"
                description="Nothing on the menu in this category yet. Try another category or check back soon — good things are baking."
                className="mt-4"
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6" key={activeCategory}>
                {filtered.map((item, index) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    index={index}
                    onAdd={addLine}
                    quantityInOrder={quantityFor}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

      </main>
    </>
  );
}
