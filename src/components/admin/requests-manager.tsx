"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Check,
  ExternalLink,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Rocket,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/shell";
import { Button, EmptyState, Skeleton, buttonStyles } from "@/components/ui";
import {
  THEME_PRESETS,
  listDemoSitePreviews,
  updateDemoSitePreviewStatus,
  type SitePreviewData,
  type SiteRequestAdminRow,
} from "@/lib/builder";
import { cn, formatRelative } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type FilterTab = "review" | "approved" | "archived";

const STATUS_BADGE: Record<SitePreviewData["status"], { label: string; className: string }> = {
  new: { label: "New", className: "bg-amber-soft text-amber" },
  previewed: { label: "Go-live asked", className: "bg-brand-soft text-brand-dark" },
  approved: { label: "Approved", className: "bg-sage-soft text-sage" },
  pr_opened: { label: "PR opened", className: "bg-sky text-ink" },
  live: { label: "Live", className: "bg-sage text-white" },
  archived: { label: "Archived", className: "bg-cream-deep text-muted" },
};

export function RequestsManager() {
  const [rows, setRows] = useState<SiteRequestAdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [tab, setTab] = useState<FilterTab>("review");

  const loadRows = useCallback(async () => {
    setLoading(true);
    setForbidden(false);
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      try {
        const { data: isPlatformAdmin, error: roleError } = await supabase.rpc("is_platform_admin");
        if (!roleError && isPlatformAdmin === false) {
          setRows([]);
          setForbidden(true);
          setLoading(false);
          return;
        }
        const { data, error } = await supabase
          .from("site_requests")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) {
          if (error.code === "42501") {
            setRows([]);
            setForbidden(true);
            setLoading(false);
            return;
          }
        } else if (Array.isArray(data)) {
          setRows(
            data.map((row) => ({
              ...(row as SiteRequestAdminRow),
              sample_items: Array.isArray((row as SiteRequestAdminRow).sample_items_json)
                ? (row as SiteRequestAdminRow).sample_items_json!
                : [],
            })),
          );
          setLoading(false);
          return;
        }
      } catch {
        // Fall through to local preview list if migration 0004 isn't applied yet.
      }
    }
    setRows(listDemoSitePreviews());
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const counts = useMemo(
    () => ({
      review: rows.filter((r) => r.status === "new" || r.status === "previewed").length,
      approved: rows.filter((r) => r.status === "approved" || r.status === "pr_opened" || r.status === "live").length,
      archived: rows.filter((r) => r.status === "archived").length,
    }),
    [rows],
  );

  const visibleRows = useMemo(() => {
    if (tab === "review") return rows.filter((r) => r.status === "new" || r.status === "previewed");
    if (tab === "approved") return rows.filter((r) => r.status === "approved" || r.status === "pr_opened" || r.status === "live");
    return rows.filter((r) => r.status === "archived");
  }, [rows, tab]);

  async function setStatus(row: SiteRequestAdminRow, nextStatus: SitePreviewData["status"]) {
    setBusySlug(row.slug);
    const prev = rows;
    setRows((current) => current.map((item) => (item.slug === row.slug ? { ...item, status: nextStatus } : item)));

    const supabase = getSupabaseBrowserClient();
    try {
      if (supabase && !row.id.startsWith("local-")) {
        const { error } = await supabase
          .from("site_requests")
          .update({ status: nextStatus })
          .eq("id", row.id);
        if (error) throw error;
      } else {
        updateDemoSitePreviewStatus(row.slug, nextStatus);
      }

      toast.success(
        nextStatus === "approved"
          ? `${row.business_name} approved for Tier 2.`
          : nextStatus === "archived"
            ? `${row.business_name} archived.`
            : `${row.business_name} updated.`,
      );
    } catch (error) {
      setRows(prev);
      toast.error(error instanceof Error ? error.message : "Couldn't update request status.");
    } finally {
      setBusySlug(null);
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Requests"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="iconSm"
              className="h-9 w-9 rounded-full"
              onClick={() => void loadRows()}
              aria-label="Refresh requests"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
            </Button>
            <Link href="/launch" className={buttonStyles({ size: "md", className: "h-9 rounded-full px-3.5" })}>
              <Plus className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">New preview</span>
            </Link>
          </div>
        }
      />

      {/* Tabs */}
      <div className="mt-5 inline-flex items-center gap-1 rounded-full bg-cream-deep p-1" role="tablist" aria-label="Request status filter">
        {(
          [
            { id: "review", label: "Review", count: counts.review },
            { id: "approved", label: "Approved", count: counts.approved },
            { id: "archived", label: "Archived", count: counts.archived },
          ] as const
        ).map((entry) => {
          const active = tab === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(entry.id)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150",
                active ? "bg-paper text-ink shadow-sm" : "text-muted hover:text-ink",
              )}
            >
              {entry.label}
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold tabular-nums",
                  entry.id === "review" && entry.count > 0
                    ? active
                      ? "bg-brand text-white"
                      : "bg-brand-soft text-brand-dark"
                    : "bg-cream-deep/80 text-muted",
                )}
              >
                {entry.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 rounded-[1.6rem]" />
            <Skeleton className="h-28 rounded-[1.6rem]" />
          </div>
        ) : forbidden ? (
          <EmptyState
            icon={Rocket}
            title="Platform admin only."
            description="Add your user ID to public.platform_admins in Supabase to review site requests. Shop owners can't see this queue."
          />
        ) : visibleRows.length === 0 ? (
          <EmptyState
            icon={Rocket}
            title={
              tab === "review"
                ? "No new requests yet."
                : tab === "approved"
                  ? "Nothing approved yet."
                  : "Archive is empty."
            }
            description={
              tab === "review"
                ? "Share /launch with home businesses to generate instant previews."
                : undefined
            }
            action={
              tab === "review" ? (
                <Link href="/launch" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
                  Open /launch
                </Link>
              ) : undefined
            }
          />
        ) : (
          <ul className="space-y-3">
            {visibleRows.map((row) => {
              const badge = STATUS_BADGE[row.status] ?? STATUS_BADGE.new;
              const swatch = THEME_PRESETS[row.theme_preset]?.theme.brand ?? "#5b3322";
              const busy = busySlug === row.slug;
              const phoneDigits = (row.whatsapp_phone ?? "").replace(/[^\d]/g, "");

              return (
                <li
                  key={row.id}
                  className={cn("rounded-[1.6rem] glass-card p-4 sm:p-5", busy && "opacity-60")}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: swatch }}
                          aria-hidden
                        />
                        <h2 className="truncate font-display text-[1.2rem] font-semibold leading-tight text-ink">
                          {row.business_name}
                        </h2>
                        <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-bold", badge.className)}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {row.owner_name} · {row.city} · {row.vertical} ·{" "}
                        {row.storefront_ordering ? "Online requests" : "Ops-only"} · {formatRelative(row.created_at)}
                      </p>
                      {row.raw_notes ? (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{row.raw_notes}</p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {phoneDigits.length >= 10 ? (
                        <a
                          href={`https://api.whatsapp.com/send?phone=${phoneDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Message ${row.owner_name} on WhatsApp`}
                          className={buttonStyles({ variant: "secondary", size: "iconSm", className: "h-9 w-9 rounded-full" })}
                        >
                          <MessageCircle className="h-4 w-4 text-[#1f8f55]" aria-hidden />
                        </a>
                      ) : null}
                      {row.contact_email ? (
                        <a
                          href={`mailto:${row.contact_email}`}
                          aria-label={`Email ${row.owner_name}`}
                          className={buttonStyles({ variant: "secondary", size: "iconSm", className: "h-9 w-9 rounded-full" })}
                        >
                          <Mail className="h-4 w-4 text-muted" aria-hidden />
                        </a>
                      ) : null}
                      <Link
                        href={`/preview/${row.slug}`}
                        target="_blank"
                        className={buttonStyles({ variant: "secondary", size: "sm", className: "h-9 rounded-full px-3" })}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                        Preview
                      </Link>
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
                    {row.status !== "approved" && row.status !== "pr_opened" && row.status !== "live" ? (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void setStatus(row, "approved")}
                        className="h-8 rounded-full px-3.5"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden />
                        Approve
                      </Button>
                    ) : null}
                    {row.status !== "archived" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => void setStatus(row, "archived")}
                        className="h-8 rounded-full px-3 text-muted hover:text-ink"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden />
                        Archive
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        onClick={() => void setStatus(row, "new")}
                        className="h-8 rounded-full px-3"
                      >
                        Restore
                      </Button>
                    )}
                    <span className="ml-auto text-[11px] text-faint">/{row.slug}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
