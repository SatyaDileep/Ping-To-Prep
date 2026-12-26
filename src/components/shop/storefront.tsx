"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChefHat,
  Croissant,
  MessageCircle,
  Plus,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { PublicHeader } from "@/components/shop/chrome";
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
      <div className="relative aspect-[5/4] overflow-hidden rounded-[2.2rem] bg-cream-deep shadow-lift sm:aspect-[4/3] lg:aspect-[4/5] lg:rounded-t-[13rem] lg:rounded-b-[2.6rem]">
        <Image
          src="/images/menu/hero-cake.jpg"
          alt="A handcrafted celebration cake from Maya's Bakehouse"
          fill
          preload
          fetchPriority="high"
          sizes="(max-width: 1024px) 92vw, 470px"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/35 via-transparent to-transparent" aria-hidden />
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 sm:bottom-6 sm:left-6 sm:right-6">
          <div className="rounded-2xl border border-white/50 bg-paper/95 px-4 py-3 shadow-lift backdrop-blur">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Croissant className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <div className="leading-tight">
                <p className="text-[13px] font-semibold text-ink">Fresh from the oven</p>
                <p className="mt-0.5 text-[11px] text-muted">Small batches, big flavour.</p>
              </div>
            </div>
          </div>
          <span className="hidden rounded-full bg-paper/90 px-3 py-1.5 text-[11px] font-semibold text-ink shadow-sm backdrop-blur sm:inline-flex lg:mb-14">
            Made to order · {BUSINESS.city}
          </span>
        </div>
      </div>

      <div className="absolute -right-2 -top-4 z-10 animate-float sm:-right-4 lg:-right-7">
        <div className="-rotate-[5deg] rounded-2xl bg-gold px-4 py-2.5 text-espresso shadow-[0_14px_30px_-14px_rgba(34,27,22,0.55)]">
          <p className="flex items-center gap-1.5 font-display text-sm font-semibold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Handmade, always
          </p>
        </div>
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
      className="group flex animate-rise flex-col overflow-hidden rounded-[1.75rem] border border-line/80 bg-paper shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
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
          <span className="rounded-full bg-paper/92 px-2.5 py-1.5 text-[11px] font-semibold leading-none text-ink shadow-sm backdrop-blur">
            {item.category}
          </span>
          {available ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/92 px-2.5 py-1.5 text-[11px] font-semibold leading-none text-sage shadow-sm backdrop-blur">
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
                      : "border-line bg-paper text-muted hover:border-line-strong hover:text-ink",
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
        <div key={item} className="overflow-hidden rounded-[1.75rem] border border-line/70 bg-paper">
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
  const { mode, ready, menu } = useStore();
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
  const lastUpdated = useMemo(() => {
    if (visibleMenu.length === 0) return null;
    return visibleMenu.reduce((latest, item) => (item.updated_at > latest ? item.updated_at : latest), visibleMenu[0].updated_at);
  }, [visibleMenu]);

  return (
    <>
      <PublicHeader />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-brand/[0.055] blur-3xl" aria-hidden />
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-10 pt-8 sm:px-6 sm:pt-12 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14 lg:px-8 lg:pb-16 lg:pt-16">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
                <span className="h-px w-7 bg-brand" aria-hidden />
                Small-batch bakery · {BUSINESS.city}
                {mode === "demo" ? (
                  <span className="rounded-full bg-paper px-2 py-0.5 text-[9px] tracking-[0.14em] text-faint ring-1 ring-line">
                    DEMO
                  </span>
                ) : null}
              </div>
              <h1 className="mt-5 font-display text-[2.85rem] font-semibold leading-[0.98] tracking-[-0.035em] text-ink min-[390px]:text-[3.2rem] sm:text-[4.3rem] lg:text-[4.55rem]">
                Baked slowly.
                <br />
                <span className="font-light italic text-brand">Made for your moments.</span>
              </h1>
              <p className="mt-5 max-w-[30rem] text-[15px] leading-relaxed text-muted sm:text-base">
                Cakes, croissants and little indulgences — handmade in small batches, the morning of your delivery.
                Browse the menu, send a request, and Maya takes it from there.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#menu" className={buttonStyles({ size: "lg", className: "group rounded-full px-6" })}>
                  Explore the menu
                  <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
                </a>
                <a href="#how" className={buttonStyles({ variant: "ghost", size: "lg", className: "rounded-full px-4" })}>
                  How ordering works
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted">
                {["Baked fresh to order", "Confirmations on WhatsApp", "Pickup or delivery"].map((point) => (
                  <span key={point} className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sage-soft text-sage">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden />
                    </span>
                    {point}
                  </span>
                ))}
              </div>
            </div>

            <HeroVisual />
          </div>
        </section>

        {/* Ticker strip */}
        <div className="border-y border-line/70 bg-espresso text-paper">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-7 gap-y-2 px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/75 sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden />
              Baked to order
            </span>
            <span className="hidden h-1 w-1 rounded-full bg-gold/70 sm:block" aria-hidden />
            <span>No payment until confirmed</span>
            <span className="hidden h-1 w-1 rounded-full bg-gold/70 sm:block" aria-hidden />
            <span className="hidden sm:inline">Custom messages welcome</span>
          </div>
        </div>

        {/* Menu */}
        <section id="menu" className="scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 pb-4 pt-12 sm:px-6 sm:pt-16 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">The menu</p>
                <h2 className="mt-2.5 max-w-xl font-display text-[2.1rem] font-semibold leading-[1.04] text-ink sm:text-[2.6rem]">
                  Pick your next little celebration.
                </h2>
              </div>
              <p className="max-w-[15rem] text-xs leading-relaxed text-muted sm:text-right">
                {visibleMenu.length > 0
                  ? `${visibleMenu.length} bakes on the menu${lastUpdated ? ` · updated ${new Date(lastUpdated).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}`
                  : "The menu is being freshly prepared."}
              </p>
            </div>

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
                        : "border-line bg-paper text-muted hover:border-line-strong hover:text-ink",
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

        {/* How it works */}
        <section id="how" className="mt-20 scroll-mt-20 bg-espresso py-14 text-paper sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold">How ordering works</p>
                <h2 className="mt-2.5 max-w-2xl font-display text-[2.1rem] font-semibold leading-[1.05] text-paper sm:text-[2.65rem]">
                  From craving to warm box, in three easy steps.
                </h2>
              </div>
              <a href="#menu" className={buttonStyles({ variant: "secondary", size: "md", className: "shrink-0 self-start rounded-full border-white/15 bg-white/[0.06] text-paper shadow-none hover:border-white/30 hover:bg-white/[0.1] sm:self-auto" })}>
                Back to the menu
                <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6 lg:gap-10">
              {[
                {
                  step: "01",
                  icon: Croissant,
                  title: "Pick your bakes",
                  body: "Choose your favourites, the right size, and a date that works. Your bag stays with you while you browse.",
                },
                {
                  step: "02",
                  icon: MessageCircle,
                  title: "Send a request",
                  body: "Sign in with Google and tell Maya about the occasion, cake message or delivery notes. It takes under a minute.",
                },
                {
                  step: "03",
                  icon: Check,
                  title: "Confirm on WhatsApp",
                  body: "Maya checks her schedule, approves the order and messages you on WhatsApp with the final total and timing.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="relative">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.07] text-gold ring-1 ring-white/10">
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="font-display text-4xl font-light text-white/20">{item.step}</span>
                    </div>
                    <h3 className="mt-5 font-display text-[1.45rem] font-semibold text-paper">{item.title}</h3>
                    <p className="mt-2 max-w-xs text-sm leading-relaxed text-paper/60">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
