"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, Field, Input, Textarea } from "@/components/ui";
import {
  THEME_PRESETS,
  VERTICAL_OPTIONS,
  makeSlug,
  saveDemoSitePreview,
  themeToCssVars,
  type SitePreviewData,
  type SiteSampleItem,
  type ThemePresetId,
  type VerticalId,
} from "@/lib/builder";
import { cn } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

const THEME_LIST = Object.values(THEME_PRESETS);

export function LaunchForm() {
  const router = useRouter();

  const [vertical, setVertical] = useState<VerticalId>("bakery");
  const [themePreset, setThemePreset] = useState<ThemePresetId>("chocolate");
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [city, setCity] = useState("");
  const [tagline, setTagline] = useState("");
  const [storefrontOrdering, setStorefrontOrdering] = useState(false);
  const [items, setItems] = useState<SiteSampleItem[]>(() =>
    VERTICAL_OPTIONS[0].sampleItems.map((entry) => ({ ...entry })),
  );
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const activeTheme = THEME_PRESETS[themePreset].theme;
  const activeVertical = VERTICAL_OPTIONS.find((v) => v.id === vertical) ?? VERTICAL_OPTIONS[0];

  function handleSelectVertical(nextId: VerticalId) {
    setVertical(nextId);
    const meta = VERTICAL_OPTIONS.find((v) => v.id === nextId);
    if (!meta) return;
    setThemePreset(meta.defaultTheme);
    setItems(meta.sampleItems.map((entry) => ({ ...entry })));
  }

  function updateItem(index: number, patch: Partial<SiteSampleItem>) {
    setItems((current) => current.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  function addItem() {
    if (items.length >= 6) return;
    setItems((current) => [...current, { name: "", variant_label: "Standard", price: 0 }]);
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;
    setItems((current) => current.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (honeypot.trim().length > 0) return;

    const cleanBusiness = businessName.trim();
    const cleanOwner = ownerName.trim();
    const cleanCity = city.trim();
    if (cleanBusiness.length < 2) {
      toast.error("Add your business name.");
      return;
    }
    if (cleanOwner.length < 2) {
      toast.error("Add the owner's name.");
      return;
    }
    if (cleanCity.length < 2) {
      toast.error("Add your city.");
      return;
    }

    const cleanItems = items
      .map((entry) => ({
        name: entry.name.trim(),
        variant_label: entry.variant_label.trim() || "Standard",
        price: Number.isFinite(Number(entry.price)) ? Math.max(0, Number(entry.price)) : 0,
      }))
      .filter((entry) => entry.name.length >= 2);

    const effectiveTagline = tagline.trim() || activeVertical.taglineHint;
    setSubmitting(true);

    const supabase = getSupabaseBrowserClient();
    try {
      let preview: SitePreviewData;

      if (supabase) {
        const { data, error } = await supabase.rpc("submit_site_request", {
          p_business_name: cleanBusiness,
          p_owner_name: cleanOwner,
          p_city: cleanCity,
          p_vertical: vertical,
          p_theme_preset: themePreset,
          p_storefront_ordering: storefrontOrdering,
          p_tagline: effectiveTagline,
          p_whatsapp_phone: whatsappPhone.trim() || null,
          p_contact_email: contactEmail.trim() || null,
          p_sample_items: cleanItems,
          p_raw_notes: notes.trim() || null,
        });

        if (error) {
          throw error;
        }
        preview = data as SitePreviewData;
        // Also cache locally so immediate navigation always renders seamlessly.
        saveDemoSitePreview(preview);
      } else {
        preview = {
          id: `local-${Date.now()}`,
          slug: makeSlug(cleanBusiness),
          status: "new",
          business_name: cleanBusiness,
          owner_name: cleanOwner,
          city: cleanCity,
          vertical,
          theme_preset: themePreset,
          storefront_ordering: storefrontOrdering,
          tagline: effectiveTagline,
          sample_items: cleanItems,
          created_at: new Date().toISOString(),
        };
        saveDemoSitePreview(preview);
      }

      toast.success("Preview ready!");
      router.push(`/preview/${preview.slug}`);
    } catch {
      // Graceful fallback to instant local preview if migration 0004 isn't run yet.
      const fallback: SitePreviewData = {
        id: `local-${Date.now()}`,
        slug: makeSlug(cleanBusiness),
        status: "new",
        business_name: cleanBusiness,
        owner_name: cleanOwner,
        city: cleanCity,
        vertical,
        theme_preset: themePreset,
        storefront_ordering: storefrontOrdering,
        tagline: effectiveTagline,
        sample_items: cleanItems,
        created_at: new Date().toISOString(),
      };
      saveDemoSitePreview(fallback);
      toast.success("Instant preview created.");
      router.push(`/preview/${fallback.slug}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={themeToCssVars(activeTheme)} className="min-h-dvh bg-cream text-ink transition-colors duration-300">
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full glass-chip px-3.5 text-xs font-semibold text-muted transition hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back
          </Link>
          <span className="rounded-full bg-brand-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
            Instant preview
          </span>
        </div>

        <header className="mt-7">
          <h1 className="font-display text-[2.2rem] font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-[2.85rem]">
            Preview your shop in 60 seconds.
          </h1>
          <p className="mt-2.5 max-w-lg text-[15px] leading-relaxed text-muted">
            Tell us a few basics. We&apos;ll generate a live clickable preview you can tap around and share right away.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {/* Honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
            className="hidden"
            aria-hidden
          />

          {/* Business kind */}
          <section className="rounded-[1.8rem] glass-card p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">What do you make or sell?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {VERTICAL_OPTIONS.map((option) => {
                const active = option.id === vertical;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleSelectVertical(option.id)}
                    className={cn(
                      "rounded-full border px-4 py-2 text-[13px] font-semibold transition",
                      active
                        ? "border-espresso bg-espresso text-paper shadow-sm"
                        : "glass-chip text-muted hover:text-ink",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Color vibe</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {THEME_LIST.map((entry) => {
                const active = entry.id === themePreset;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setThemePreset(entry.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border py-1.5 pl-2 pr-3.5 text-xs font-semibold transition",
                      active ? "border-ink bg-paper text-ink shadow-sm" : "border-line bg-white/50 text-muted hover:text-ink",
                    )}
                  >
                    <span
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full"
                      style={{ backgroundColor: entry.theme.brand }}
                      aria-hidden
                    >
                      {active ? <Check className="h-3 w-3 text-white" strokeWidth={3} /> : null}
                    </span>
                    {entry.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Basics */}
          <section className="rounded-[1.8rem] glass-card p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Basics</p>
            <div className="mt-4 space-y-4">
              <Field label="Business name" htmlFor="launch-business">
                <Input
                  id="launch-business"
                  value={businessName}
                  onChange={(event) => setBusinessName(event.target.value)}
                  placeholder="e.g. Meera's Homemade Pickles"
                  maxLength={80}
                  required
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Owner name" htmlFor="launch-owner">
                  <Input
                    id="launch-owner"
                    value={ownerName}
                    onChange={(event) => setOwnerName(event.target.value)}
                    placeholder="e.g. Meera"
                    maxLength={60}
                    required
                  />
                </Field>
                <Field label="City" htmlFor="launch-city">
                  <Input
                    id="launch-city"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder="e.g. Hyderabad"
                    maxLength={60}
                    required
                  />
                </Field>
              </div>

              <Field label="Short tagline" htmlFor="launch-tagline" optional>
                <Input
                  id="launch-tagline"
                  value={tagline}
                  onChange={(event) => setTagline(event.target.value)}
                  placeholder={activeVertical.taglineHint}
                  maxLength={160}
                />
              </Field>

              <div>
                <p className="mb-2 text-[13px] font-semibold text-ink">How do you want to use it?</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setStorefrontOrdering(false)}
                    className={cn(
                      "rounded-2xl border p-3.5 text-left transition",
                      !storefrontOrdering
                        ? "border-brand bg-brand-soft/60 text-ink"
                        : "border-line bg-white/50 text-muted hover:text-ink",
                    )}
                  >
                    <p className="text-sm font-semibold text-ink">Ops-only + menu</p>
                    <p className="mt-0.5 text-xs text-muted">Share prices &amp; log orders yourself.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStorefrontOrdering(true)}
                    className={cn(
                      "rounded-2xl border p-3.5 text-left transition",
                      storefrontOrdering
                        ? "border-brand bg-brand-soft/60 text-ink"
                        : "border-line bg-white/50 text-muted hover:text-ink",
                    )}
                  >
                    <p className="text-sm font-semibold text-ink">Menu + online requests</p>
                    <p className="mt-0.5 text-xs text-muted">Let customers send requests from the link.</p>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Sample items */}
          <section className="rounded-[1.8rem] glass-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">A few sample items</p>
              {items.length < 6 ? (
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-brand transition hover:bg-brand-soft"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                  Add
                </button>
              ) : null}
            </div>

            <div className="mt-3 space-y-2.5">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1fr_auto] gap-2 rounded-2xl bg-white/55 p-2.5 ring-1 ring-line/70 sm:grid-cols-[1.4fr_0.9fr_0.7fr_auto]"
                >
                  <Input
                    value={item.name}
                    onChange={(event) => updateItem(idx, { name: event.target.value })}
                    placeholder="Item name"
                    className="h-10 rounded-xl bg-white/80"
                    aria-label={`Item ${idx + 1} name`}
                  />
                  <Input
                    value={item.variant_label}
                    onChange={(event) => updateItem(idx, { variant_label: event.target.value })}
                    placeholder="500 g"
                    className="hidden h-10 rounded-xl bg-white/80 sm:block"
                    aria-label={`Item ${idx + 1} size`}
                  />
                  <Input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={item.price === 0 ? "" : item.price}
                    onChange={(event) => updateItem(idx, { price: Number(event.target.value) || 0 })}
                    placeholder="₹ Price"
                    className="hidden h-10 rounded-xl bg-white/80 sm:block"
                    aria-label={`Item ${idx + 1} price`}
                  />
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => removeItem(idx)}
                    aria-label={`Remove item ${idx + 1}`}
                    className="inline-flex h-10 w-9 items-center justify-center rounded-xl text-faint transition hover:bg-[#fbe4e1] hover:text-[#a33a2c] disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                  <div className="col-span-2 grid grid-cols-2 gap-2 sm:hidden">
                    <Input
                      value={item.variant_label}
                      onChange={(event) => updateItem(idx, { variant_label: event.target.value })}
                      placeholder="Size (e.g. 500 g)"
                      className="h-10 rounded-xl bg-white/80"
                    />
                    <Input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={item.price === 0 ? "" : item.price}
                      onChange={(event) => updateItem(idx, { price: Number(event.target.value) || 0 })}
                      placeholder="₹ Price"
                      className="h-10 rounded-xl bg-white/80"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Optional contact */}
          <section className="rounded-[1.8rem] glass-card p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-faint">Optional contact (private)</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="WhatsApp number" htmlFor="launch-phone" optional>
                <Input
                  id="launch-phone"
                  value={whatsappPhone}
                  onChange={(event) => setWhatsappPhone(event.target.value)}
                  placeholder="+91 98765 43210"
                  inputMode="tel"
                />
              </Field>
              <Field label="Email" htmlFor="launch-email" optional>
                <Input
                  id="launch-email"
                  type="email"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  placeholder="you@example.com"
                />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Anything special?" htmlFor="launch-notes" optional>
                <Textarea
                  id="launch-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Weekly batches, custom messages, delivery area…"
                  rows={2}
                  maxLength={800}
                />
              </Field>
            </div>
          </section>

          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="h-[54px] w-full rounded-full text-[15px] shadow-[0_14px_28px_-14px_rgba(0,0,0,0.38)]"
          >
            {submitting ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                Creating preview…
              </>
            ) : (
              <>
                Generate live preview
                <ArrowRight className="h-4 w-4" aria-hidden />
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
