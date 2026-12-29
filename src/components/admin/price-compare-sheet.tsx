"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, LoaderCircle, Plus, Search, Trash2, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { Button, Field, Input, Sheet } from "@/components/ui";
import { cn, formatINR, formatRelative } from "@/lib/format";
import {
  POPULAR_INGREDIENTS,
  PRICE_PLATFORMS,
  getPlatformMeta,
  loadPriceSnapshots,
  normalizeQueryKey,
  savePriceSnapshots,
  type PricePlatformId,
  type PriceSnapshot,
} from "@/lib/price-tracker";

interface LiveOffer {
  platform: PricePlatformId;
  title: string;
  price: number;
  url?: string;
}

export function PriceCompareSheet({
  open,
  onClose,
  initialQuery = "",
  lastCost,
}: {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
  lastCost?: number;
}) {
  const [query, setQuery] = useState(initialQuery || POPULAR_INGREDIENTS[0]);
  const [snapshots, setSnapshots] = useState<PriceSnapshot[]>([]);
  const [liveOffers, setLiveOffers] = useState<LiveOffer[]>([]);
  const [feedMode, setFeedMode] = useState<"idle" | "links" | "live">("idle");
  const [checking, setChecking] = useState(false);

  const [logPlatform, setLogPlatform] = useState<PricePlatformId>("instamart");
  const [logPrice, setLogPrice] = useState("");
  const [logPack, setLogPack] = useState("");

  useEffect(() => {
    if (open) {
      setSnapshots(loadPriceSnapshots());
      if (initialQuery) {
        setQuery(initialQuery);
      }
      setLiveOffers([]);
      setFeedMode("idle");
    }
  }, [open, initialQuery]);

  const queryKey = normalizeQueryKey(query);
  const matchingSnapshots = useMemo(
    () =>
      snapshots
        .filter((entry) => normalizeQueryKey(entry.query) === queryKey)
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()),
    [snapshots, queryKey],
  );

  const lowestByPlatform = useMemo(() => {
    const map = new Map<PricePlatformId, PriceSnapshot>();
    matchingSnapshots.forEach((entry) => {
      const existing = map.get(entry.platform);
      if (!existing || entry.price < existing.price) {
        map.set(entry.platform, entry);
      }
    });
    return map;
  }, [matchingSnapshots]);

  const bestSnapshot = useMemo(() => {
    if (matchingSnapshots.length === 0) return null;
    return matchingSnapshots.reduce((min, cur) => (cur.price < min.price ? cur : min));
  }, [matchingSnapshots]);

  async function runPriceCheck(targetQuery: string) {
    const trimmed = targetQuery.trim();
    if (trimmed.length < 2) return;
    setChecking(true);
    try {
      const res = await fetch("/api/price-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = (await res.json()) as {
        mode?: "links" | "live";
        offers?: LiveOffer[];
        error?: string;
      };
      if (!res.ok) {
        toast.error(data.error ?? "Couldn't check prices right now.");
        return;
      }
      setFeedMode(data.mode ?? "links");
      setLiveOffers(Array.isArray(data.offers) ? data.offers : []);
    } catch {
      toast.error("Couldn't reach price check. You can still tap any store link below.");
    } finally {
      setChecking(false);
    }
  }

  function handleAddSnapshot() {
    const price = Number(logPrice);
    if (!query.trim()) {
      toast.error("Enter an ingredient name first.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      toast.error("Enter a valid price above ₹0.");
      return;
    }
    const nextEntry: PriceSnapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      query: query.trim(),
      platform: logPlatform,
      price: Math.round(price * 100) / 100,
      packLabel: logPack.trim() || "1 pack",
      recordedAt: new Date().toISOString(),
    };
    const updated = [nextEntry, ...snapshots];
    setSnapshots(updated);
    savePriceSnapshots(updated);
    setLogPrice("");
    setLogPack("");
    toast.success(`Saved ${formatINR(nextEntry.price)} on ${getPlatformMeta(logPlatform).shortName}.`);
  }

  function handleDeleteSnapshot(id: string) {
    const updated = snapshots.filter((entry) => entry.id !== id);
    setSnapshots(updated);
    savePriceSnapshots(updated);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="Price tracker · MVP"
      title="Compare ingredient prices"
      description="Quick-check Swiggy Instamart, Blinkit, Amazon & Flipkart and log the lowest price you spot."
      size="lg"
    >
      <div className="space-y-5">
        {/* Search input */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setFeedMode("idle");
                setLiveOffers([]);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void runPriceCheck(query);
                }
              }}
              placeholder="e.g. Nutella 350g, Corn flour, Almonds"
              className="pl-10"
              aria-label="Ingredient to compare"
            />
          </div>
          <Button
            variant="dark"
            size="md"
            className="h-11 shrink-0 rounded-2xl px-4"
            disabled={checking || query.trim().length < 2}
            onClick={() => void runPriceCheck(query)}
          >
            {checking ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <TrendingDown className="h-4 w-4" aria-hidden />}
            <span className="hidden sm:inline">Check</span>
          </Button>
        </div>

        {/* Popular staple chips */}
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {POPULAR_INGREDIENTS.map((item) => {
            const active = normalizeQueryKey(item) === queryKey;
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setQuery(item);
                  setFeedMode("idle");
                  setLiveOffers([]);
                }}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                  active
                    ? "border-espresso bg-espresso text-paper"
                    : "glass-chip text-muted hover:text-ink",
                )}
              >
                {item}
              </button>
            );
          })}
        </div>

        {/* Best price summary */}
        {bestSnapshot ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sage-soft px-4 py-3 text-sage">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] opacity-80">Best logged price</p>
              <p className="mt-0.5 font-display text-xl font-semibold text-ink">
                {formatINR(bestSnapshot.price)}{" "}
                <span className="font-sans text-xs font-medium text-muted">
                  · {bestSnapshot.packLabel} on {getPlatformMeta(bestSnapshot.platform).shortName}
                </span>
              </p>
            </div>
            {typeof lastCost === "number" && lastCost > bestSnapshot.price ? (
              <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-sage">
                Save {formatINR(lastCost - bestSnapshot.price)} vs last paid
              </span>
            ) : null}
          </div>
        ) : null}

        {/* 4 Platform cards */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {PRICE_PLATFORMS.map((platform) => {
            const logged = lowestByPlatform.get(platform.id);
            const live = liveOffers.find((offer) => offer.platform === platform.id);
            const href = live?.url || platform.searchUrl(query.trim() || "baking ingredients");
            return (
              <a
                key={platform.id}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-2xl glass-soft p-3.5 transition hover:border-line-strong hover:bg-white/80"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: platform.dotColor }}
                      aria-hidden
                    />
                    <p className="truncate text-sm font-semibold text-ink">{platform.name}</p>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {live ? (
                      <span className="font-semibold text-sage">Live: {formatINR(live.price)}</span>
                    ) : logged ? (
                      <>
                        Logged <span className="font-semibold text-ink">{formatINR(logged.price)}</span> · {logged.packLabel}
                      </>
                    ) : (
                      platform.kind
                    )}
                  </p>
                </div>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-muted transition group-hover:bg-espresso group-hover:text-paper">
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </span>
              </a>
            );
          })}
        </div>

        {feedMode === "links" ? (
          <p className="rounded-2xl border border-line/80 bg-white/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            Instant store search is live at ₹0 cost. Tap any store above to check today&apos;s rate, then log it below. Automated live feeds activate automatically when <code className="rounded bg-cream-deep px-1 py-0.5 text-[11px] text-ink">PRICE_AGGREGATOR_URL</code> is configured.
          </p>
        ) : null}

        {/* Log price snapshot form */}
        <div className="rounded-2xl border border-line/80 bg-white/55 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-faint">Log a price you saw</p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-[1.2fr_0.9fr_1fr_auto] sm:items-end">
            <Field label="Store" htmlFor="log-platform">
              <select
                id="log-platform"
                value={logPlatform}
                onChange={(event) => setLogPlatform(event.target.value as PricePlatformId)}
                className="glass-input h-10 w-full rounded-xl px-3 text-sm text-ink focus:border-brand/55 focus:outline-none"
              >
                {PRICE_PLATFORMS.map((platform) => (
                  <option key={platform.id} value={platform.id}>
                    {platform.shortName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Price (₹)" htmlFor="log-price">
              <Input
                id="log-price"
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                value={logPrice}
                onChange={(event) => setLogPrice(event.target.value)}
                placeholder="e.g. 349"
                className="h-10 rounded-xl"
              />
            </Field>
            <Field label="Pack size" htmlFor="log-pack">
              <Input
                id="log-pack"
                value={logPack}
                onChange={(event) => setLogPack(event.target.value)}
                placeholder="e.g. 350 g"
                className="h-10 rounded-xl"
              />
            </Field>
            <Button size="md" className="h-10 rounded-xl px-4" onClick={handleAddSnapshot}>
              <Plus className="h-4 w-4" aria-hidden />
              Save
            </Button>
          </div>
        </div>

        {/* Saved history for this ingredient */}
        {matchingSnapshots.length > 0 ? (
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-faint">
              Saved rates for {query.trim()}
            </p>
            <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl glass-soft">
              {matchingSnapshots.map((entry) => {
                const meta = getPlatformMeta(entry.platform);
                const isBest = bestSnapshot?.id === entry.id;
                return (
                  <li key={entry.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", meta.badgeClass)}>
                          {meta.shortName}
                        </span>
                        <span className="text-sm font-semibold tabular-nums text-ink">{formatINR(entry.price)}</span>
                        <span className="text-xs text-muted">{entry.packLabel}</span>
                        {isBest ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-sage-soft px-2 py-0.5 text-[10.5px] font-bold text-sage">
                            <Check className="h-3 w-3" aria-hidden />
                            Lowest
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] text-faint">{formatRelative(entry.recordedAt)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnapshot(entry.id)}
                      aria-label={`Remove logged price from ${meta.shortName}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-faint transition hover:bg-[#fbe4e1] hover:text-[#a33a2c]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
    </Sheet>
  );
}
