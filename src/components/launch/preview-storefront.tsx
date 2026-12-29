"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, Check, ChefHat, Lock, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button, Skeleton, buttonStyles } from "@/components/ui";
import {
  THEME_PRESETS,
  loadDemoSitePreview,
  themeToCssVars,
  type SitePreviewData,
} from "@/lib/builder";
import { formatINR } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export function PreviewStorefront({ slug }: { slug: string }) {
  const [data, setData] = useState<SitePreviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [requested, setRequested] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      const local = loadDemoSitePreview(slug);
      const supabase = getSupabaseBrowserClient();

      if (supabase) {
        try {
          const { data: remote, error } = await supabase.rpc("get_site_preview", {
            p_slug: slug,
          });
          if (!error && remote && active) {
            setData(remote as SitePreviewData);
            setRequested((remote as SitePreviewData).status !== "new");
            setLoading(false);
            return;
          }
        } catch {
          // Fall back to localStorage preview if RPC isn't available yet.
        }
      }

      if (active) {
        setData(local);
        setRequested(Boolean(local && local.status !== "new"));
        setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  async function handleGoLiveRequest() {
    if (!data || requesting || requested) return;
    setRequesting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.rpc("request_site_golive", { p_slug: data.slug });
      }
      setRequested(true);
      toast.success("Go-live request noted! We'll reach out to finalize details.");
    } catch {
      setRequested(true);
      toast.success("Go-live request noted.");
    } finally {
      setRequesting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-cream px-4 py-10">
        <div className="mx-auto max-w-5xl space-y-6">
          <Skeleton className="h-9 w-48 rounded-full" />
          <Skeleton className="h-24 w-3/4 rounded-3xl" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-56 rounded-[1.75rem]" />
            <Skeleton className="h-56 rounded-[1.75rem]" />
            <Skeleton className="h-56 rounded-[1.75rem]" />
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-4 text-center">
        <span className="glass-chip mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl text-brand">
          <ChefHat className="h-5 w-5" aria-hidden />
        </span>
        <h1 className="font-display text-2xl font-semibold text-ink">Preview not found</h1>
        <p className="mt-2 max-w-sm text-sm text-muted">
          Create a fresh live preview for your business in about a minute.
        </p>
        <Link href="/launch" className={buttonStyles({ size: "lg", className: "mt-6 rounded-full px-6" })}>
          Create a preview
        </Link>
      </div>
    );
  }

  const theme = THEME_PRESETS[data.theme_preset]?.theme ?? THEME_PRESETS.chocolate.theme;
  const ownerFirst = data.owner_name.trim().split(" ")[0] || data.owner_name;

  return (
    <div style={themeToCssVars(theme)} className="min-h-dvh bg-cream pb-28 text-ink">
      {/* Storefront header */}
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex h-9 min-w-0 items-center gap-2 rounded-full bg-white/75 px-3.5 text-[11px] font-bold uppercase tracking-[0.14em] text-muted shadow-sm ring-1 ring-white/80">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
            <span className="truncate">{data.business_name}</span>
            <span className="hidden sm:inline">· {data.city}</span>
          </div>

          <span className={buttonStyles({ variant: "secondary", size: "sm", className: "h-9 shrink-0 rounded-full px-3.5" })}>
            <Lock className="h-3.5 w-3.5 text-brand" aria-hidden />
            Owner login
          </span>
        </div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6 sm:pt-14 lg:px-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-[2.6rem] font-semibold leading-[1.03] tracking-[-0.032em] text-ink sm:text-[4rem]">
            {data.business_name},
            <br />
            <span className="font-light italic text-brand">fresh in {data.city}.</span>
          </h1>
          {data.tagline ? (
            <p className="mt-5 max-w-lg text-[15.5px] leading-relaxed text-muted sm:text-[17px]">
              {data.tagline} By {ownerFirst}.
            </p>
          ) : null}
          <div className="mt-8">
            <a
              href="#preview-menu"
              className={buttonStyles({ size: "lg", className: "group rounded-full px-7" })}
            >
              {data.storefront_ordering ? "Order now" : "View menu"}
              <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
            </a>
          </div>
        </div>
      </section>

      {/* Catalog preview */}
      <section id="preview-menu" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-[2rem] font-semibold text-ink sm:text-[2.4rem]">Menu</h2>

        {data.sample_items.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-line-strong bg-white/45 px-6 py-12 text-center">
            <p className="font-display text-xl font-semibold text-ink">Ready for your items</p>
            <p className="mt-1.5 text-sm text-muted">Add your catalog right after setup.</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.sample_items.map((item, idx) => (
              <article
                key={`${item.name}-${idx}`}
                className="flex flex-col overflow-hidden rounded-[1.75rem] glass-card p-5"
              >
                <div className="flex h-36 items-center justify-center rounded-2xl bg-cream-deep/80">
                  <span className="font-display text-4xl font-light italic text-brand/45">
                    {item.name.charAt(0)}
                  </span>
                </div>
                <div className="mt-4 flex items-start justify-between gap-3">
                  <h3 className="font-display text-[1.25rem] font-semibold leading-snug text-ink">
                    {item.name}
                  </h3>
                  <span className="shrink-0 font-display text-[1.2rem] font-semibold text-ink">
                    {item.price > 0 ? formatINR(item.price) : "Quote"}
                  </span>
                </div>
                <span className="mt-3 inline-flex w-fit rounded-full bg-cream px-3 py-1 text-xs font-semibold text-muted">
                  {item.variant_label}
                </span>
                {data.storefront_ordering ? (
                  <div className="mt-5 flex flex-1 items-end">
                    <Button
                      size="md"
                      className="w-full rounded-2xl"
                      onClick={() => toast("Demo preview — live requests turn on once deployed.")}
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                      Add to order
                    </Button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Calm sticky preview bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 px-3">
        <div className="glass-pill-dark pointer-events-auto mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full py-2 pl-4 pr-2 text-paper">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
              <Sparkles className="h-3 w-3" aria-hidden />
              Live preview
            </p>
            <p className="truncate text-xs font-semibold text-paper/85">{data.business_name}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/launch"
              className="inline-flex h-9 items-center rounded-full bg-white/10 px-3 text-xs font-semibold text-paper transition hover:bg-white/20"
            >
              New
            </Link>
            <button
              type="button"
              disabled={requesting || requested}
              onClick={() => void handleGoLiveRequest()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-3.5 text-xs font-semibold text-white transition hover:bg-brand-dark disabled:opacity-80"
            >
              {requested ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden />
                  Requested
                </>
              ) : (
                "Make this live"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
