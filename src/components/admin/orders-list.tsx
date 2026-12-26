"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChefHat,
  ChevronRight,
  ClipboardList,
  Clock,
  MessageCircle,
  Plus,
  Quote,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/shell";
import { WhatsAppButton, WhatsAppIcon } from "@/components/admin/whatsapp-button";
import { Avatar, Button, EmptyState, StatusPill, buttonStyles } from "@/components/ui";
import { cn, firstName, formatDeliveryLabel, formatINR, formatRelative, pluralize, shortOrderId } from "@/lib/format";
import { SOURCE_META } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type TabId = "all" | "pending" | "upcoming" | "dispatched" | "completed" | "closed";

const TABS: Array<{ id: TabId; label: string; match: (order: Order) => boolean }> = [
  { id: "all", label: "All", match: () => true },
  { id: "pending", label: "Pending", match: (order) => order.status === "pending" },
  {
    id: "upcoming",
    label: "Upcoming",
    match: (order) => order.status === "approved" || order.status === "in_progress",
  },
  { id: "dispatched", label: "Dispatched", match: (order) => order.status === "dispatched" },
  { id: "completed", label: "Completed", match: (order) => order.status === "completed" },
  {
    id: "closed",
    label: "Closed",
    match: (order) => order.status === "rejected" || order.status === "cancelled",
  },
];

const PRIORITY: Record<OrderStatus, number> = {
  pending: 0,
  in_progress: 1,
  approved: 2,
  dispatched: 3,
  completed: 4,
  cancelled: 5,
  rejected: 6,
};

function sortOrders(orders: Order[]) {
  return [...orders].sort((a, b) => {
    const priority = PRIORITY[a.status] - PRIORITY[b.status];
    if (priority !== 0) return priority;
    if (a.status === "pending") {
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
    if (a.status === "approved" || a.status === "in_progress" || a.status === "dispatched") {
      return new Date(a.delivery_datetime).getTime() - new Date(b.delivery_datetime).getTime();
    }
    return new Date(b.delivery_datetime).getTime() - new Date(a.delivery_datetime).getTime();
  });
}

function SourceChip({ order }: { order: Order }) {
  const meta = SOURCE_META[order.order_source];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-2.5 py-1 text-[11px] font-semibold text-muted">
      {order.order_source === "whatsapp_ocr" ? (
        <MessageCircle className="h-3 w-3 text-sage" aria-hidden />
      ) : order.order_source === "web_request" ? (
        <Sparkles className="h-3 w-3 text-brand" aria-hidden />
      ) : (
        <Clock className="h-3 w-3 text-amber" aria-hidden />
      )}
      {meta.shortLabel}
    </span>
  );
}

export function OrdersList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { orders, menu, updateOrder } = useStore();

  const tabParam = searchParams.get("tab");
  const [tab, setTab] = useState<TabId>(() =>
    TABS.some((entry) => entry.id === tabParam) ? (tabParam as TabId) : "all",
  );
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const next = searchParams.get("tab");
    setTab(TABS.some((entry) => entry.id === next) ? (next as TabId) : "all");
  }, [searchParams]);

  const imageByMenuId = useMemo(() => {
    const map = new Map<string, string | null>();
    menu.forEach((item) => map.set(item.id, item.image_url));
    return map;
  }, [menu]);

  const sorted = useMemo(() => sortOrders(orders), [orders]);
  const counts = useMemo(() => {
    const result = {} as Record<TabId, number>;
    TABS.forEach((entry) => {
      result[entry.id] = sorted.filter((order) => entry.match(order)).length;
    });
    return result;
  }, [sorted]);

  const activeTab = TABS.find((entry) => entry.id === tab) ?? TABS[0];
  const normalizedQuery = query.trim().toLowerCase();
  const queryDigits = normalizedQuery.replace(/\D/g, "");

  const visible = useMemo(() => {
    return sorted.filter((order) => {
      if (!activeTab.match(order)) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        order.customer_name,
        order.customer_phone,
        order.id,
        shortOrderId(order.id),
        order.notes,
        ...order.items_json.map((item) => `${item.name} ${item.variant_label}`),
      ]
        .join(" ")
        .toLowerCase();
      if (haystack.includes(normalizedQuery)) return true;
      if (queryDigits.length >= 3 && order.customer_phone.replace(/\D/g, "").includes(queryDigits)) return true;
      return false;
    });
  }, [sorted, activeTab, normalizedQuery, queryDigits]);

  function changeTab(next: TabId) {
    setTab(next);
    const url = next === "all" ? "/admin/orders" : `/admin/orders?tab=${next}`;
    router.replace(url, { scroll: false });
  }

  async function changeStatus(order: Order, status: OrderStatus, announce: boolean) {
    setBusyId(order.id);
    try {
      await updateOrder(order.id, { status });
      if (announce) {
        const next = { ...order, status };
        const kind =
          status === "approved"
            ? "approved"
            : status === "in_progress"
              ? "in_progress"
              : status === "dispatched"
                ? "dispatched"
                : "completed";
        toast.success(
          status === "approved"
            ? `${firstName(order.customer_name)}'s order is approved.`
            : status === "in_progress"
              ? `Started baking ${firstName(order.customer_name)}'s order.`
              : status === "dispatched"
                ? `${firstName(order.customer_name)}'s order is on the way.`
                : `${firstName(order.customer_name)}'s order is complete.`,
          {
            description: "Send the WhatsApp update while it's fresh.",
            duration: 6500,
            action: {
              label: "Notify on WhatsApp",
              onClick: () => window.open(buildWhatsAppUrl(next, kind), "_blank", "noopener,noreferrer"),
            },
          },
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update the order. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <AdminPageHeader
        eyebrow="Order board"
        title="Every order, from chat to box."
        subtitle="Website requests, WhatsApp screenshots and quick entries in one queue. Approve, bake, dispatch — then send the update on WhatsApp."
        actions={
          <>
            <Link
              href="/admin/orders/new?mode=ocr"
              className={buttonStyles({ variant: "secondary", size: "md", className: "rounded-full" })}
            >
              <MessageCircle className="h-4 w-4 text-sage" aria-hidden />
              <span className="hidden sm:inline">Import screenshot</span>
              <span className="sm:hidden">Screenshot</span>
            </Link>
            <Link href="/admin/orders/new" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
              <Plus className="h-4 w-4" aria-hidden />
              New order
            </Link>
          </>
        }
      />

      {/* Toolbar */}
      <div className="mt-6 space-y-3">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Order filters">
          {TABS.map((entry) => {
            const active = entry.id === tab;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => changeTab(entry.id)}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "border-espresso bg-espresso text-paper shadow-[0_8px_18px_-10px_rgba(34,27,22,0.6)]"
                    : "border-line bg-paper text-muted hover:border-line-strong hover:text-ink",
                )}
              >
                {entry.label}
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                    active ? "bg-white/15 text-gold" : "bg-cream-deep text-muted",
                  )}
                >
                  {counts[entry.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, phone, item or order #"
            aria-label="Search orders"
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

      {/* List */}
      {visible.length === 0 ? (
        <EmptyState
          icon={tab === "pending" && !normalizedQuery ? Check : ClipboardList}
          className="mt-6"
          title={
            normalizedQuery
              ? `No orders match “${query.trim()}”`
              : tab === "pending"
                ? "Inbox zero on requests."
                : tab === "upcoming"
                  ? "Nothing on the baking queue yet."
                  : tab === "dispatched"
                    ? "Nothing out for delivery right now."
                    : tab === "completed"
                      ? "No completed orders yet."
                      : tab === "closed"
                        ? "No cancelled or rejected orders."
                        : "No orders yet."
          }
          description={
            normalizedQuery
              ? tab === "all"
                ? "Try a shorter search, or check the spelling."
                : `Nothing in “${activeTab.label}” matches that. Search all orders instead?`
              : tab === "pending"
                ? "New website requests and pending entries land here the moment they're created."
                : tab === "upcoming"
                  ? "Approve a pending request, or add a phone or WhatsApp order to start the queue."
                  : tab === "closed"
                    ? "Cancelled and rejected orders settle here so your active board stays clean."
                    : "Add a quick order or import a WhatsApp screenshot to get started."
          }
          action={
            normalizedQuery && tab !== "all" ? (
              <Button
                variant="secondary"
                size="md"
                className="rounded-full"
                onClick={() => {
                  setQuery("");
                  changeTab("all");
                }}
              >
                Search all orders
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            ) : tab === "upcoming" || tab === "pending" || tab === "completed" ? (
              <Link href="/admin/orders/new" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
                <Plus className="h-4 w-4" aria-hidden />
                Add an order
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="mt-6 space-y-4">
          {visible.map((order) => {
            const busy = busyId === order.id;
            const profit = order.total_price - (order.estimated_cost + order.extra_cost);
            const margin = order.total_price > 0 ? (profit / order.total_price) * 100 : 0;
            return (
              <article
                key={order.id}
                className="animate-rise overflow-hidden rounded-[1.6rem] border border-line/80 bg-paper shadow-card transition duration-200 hover:shadow-lift"
              >
                <div className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-stretch">
                  {/* Main */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={order.status} />
                      <SourceChip order={order} />
                      <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-semibold tabular-nums text-faint">
                        #{shortOrderId(order.id)}
                      </span>
                      <span className="ml-auto hidden text-[11px] text-faint sm:inline">
                        {formatRelative(order.created_at)}
                      </span>
                    </div>

                    <div className="mt-3.5 flex items-start gap-3">
                      <Avatar name={order.customer_name} size="md" tone={order.status === "pending" ? "warm" : "sage"} />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="font-display text-[1.25rem] font-semibold leading-tight text-ink transition hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                        >
                          {order.customer_name}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted">
                          {order.customer_phone || "No phone saved"}
                          {order.order_source === "web_request" ? " · requested on the website" : ""}
                        </p>
                      </div>
                    </div>

                    <ul className="mt-4 space-y-2">
                      {order.items_json.map((item, index) => {
                        const image = item.menu_item_id ? imageByMenuId.get(item.menu_item_id) : null;
                        return (
                          <li key={`${item.name}-${index}`} className="flex items-center gap-3">
                            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-cream-deep">
                              {image ? (
                                <Image src={image} alt="" fill sizes="36px" className="object-cover" />
                              ) : (
                                <span className="flex h-full w-full items-center justify-center font-display text-sm text-brand/50">
                                  {item.name.charAt(0)}
                                </span>
                              )}
                            </div>
                            <p className="min-w-0 flex-1 truncate text-[13px] text-ink">
                              <span className="font-semibold">{item.name}</span>
                              <span className="text-muted"> · {item.variant_label} × {item.quantity}</span>
                            </p>
                            <span className="shrink-0 text-[13px] font-medium tabular-nums text-muted">
                              {formatINR(item.unit_price * item.quantity)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-2.5 py-1.5 text-xs font-semibold text-ink">
                        <CalendarDays className="h-3.5 w-3.5 text-brand" aria-hidden />
                        {formatDeliveryLabel(order.delivery_datetime)}
                      </span>
                      {order.notes ? (
                        <span className="inline-flex min-w-0 flex-1 items-start gap-1.5 text-xs leading-relaxed text-muted">
                          <Quote className="mt-0.5 h-3 w-3 shrink-0 text-brand/60" aria-hidden />
                          <span className="line-clamp-2">{order.notes}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Side: money & actions */}
                  <div className="flex shrink-0 flex-col gap-3 border-t border-line/70 pt-4 xl:w-[220px] xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
                    <div className="flex items-end justify-between gap-3 xl:block">
                      <div className="xl:text-right">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">Order total</p>
                        <p className="mt-1 font-display text-[1.6rem] font-semibold leading-none tabular-nums text-ink xl:mt-1.5">
                          {formatINR(order.total_price)}
                        </p>
                      </div>
                      <p
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-semibold xl:mt-2.5 xl:inline-flex",
                          profit >= 0 ? "bg-sage-soft text-sage" : "bg-[#fbe4e1] text-[#a33a2c]",
                        )}
                      >
                        {formatINR(profit)} est. profit · {margin.toFixed(0)}%
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 xl:mt-auto xl:flex-col xl:items-stretch">
                      {order.status === "pending" ? (
                        <Button
                          size="md"
                          className="flex-1 rounded-2xl xl:flex-none"
                          loading={busy}
                          onClick={() => void changeStatus(order, "approved", true)}
                        >
                          {!busy ? <Check className="h-4 w-4" aria-hidden /> : null}
                          {busy ? "Approving…" : "Approve order"}
                        </Button>
                      ) : null}

                      {order.status === "approved" ? (
                        <>
                          <Button
                            size="md"
                            className="flex-1 rounded-2xl xl:flex-none"
                            loading={busy}
                            onClick={() => void changeStatus(order, "in_progress", true)}
                          >
                            {!busy ? <ChefHat className="h-4 w-4" aria-hidden /> : null}
                            {busy ? "Updating…" : "Start baking"}
                          </Button>
                          <WhatsAppButton order={order} kind="approved" label="Notify" size="md" variant="secondary" className="flex-1 rounded-2xl xl:flex-none" />
                        </>
                      ) : null}

                      {order.status === "in_progress" ? (
                        <>
                          <Button
                            size="md"
                            className="flex-1 rounded-2xl xl:flex-none"
                            loading={busy}
                            onClick={() => void changeStatus(order, "dispatched", true)}
                          >
                            {!busy ? <Send className="h-4 w-4" aria-hidden /> : null}
                            {busy ? "Updating…" : "Mark dispatched"}
                          </Button>
                          <WhatsAppButton order={order} kind="in_progress" label="Notify" size="md" variant="secondary" className="flex-1 rounded-2xl xl:flex-none" />
                        </>
                      ) : null}

                      {order.status === "dispatched" ? (
                        <>
                          <Button
                            size="md"
                            className="flex-1 rounded-2xl xl:flex-none"
                            loading={busy}
                            onClick={() => void changeStatus(order, "completed", true)}
                          >
                            {!busy ? <Check className="h-4 w-4" aria-hidden /> : null}
                            {busy ? "Updating…" : "Mark completed"}
                          </Button>
                          <WhatsAppButton order={order} kind="dispatched" label="Notify" size="md" variant="secondary" className="flex-1 rounded-2xl xl:flex-none" />
                        </>
                      ) : null}

                      {order.status === "completed" ? (
                        <WhatsAppButton order={order} kind="completed" label="Send thanks" size="md" variant="secondary" className="flex-1 rounded-2xl xl:flex-none" />
                      ) : null}

                      <Link
                        href={`/admin/orders/${order.id}`}
                        className={buttonStyles({
                          variant: "ghost",
                          size: "md",
                          className: "flex-1 rounded-2xl text-muted xl:flex-none",
                        })}
                      >
                        {order.status === "pending" ? "Review details" : "Open order"}
                        <ChevronRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {visible.length > 0 ? (
        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-faint">
          <WhatsAppIcon className="h-3.5 w-3.5 text-sage" />
          Showing {pluralize(visible.length, "order")}
          {activeTab.id !== "all" ? ` in ${activeTab.label}` : ""}
          {normalizedQuery ? " matching your search" : ""} · newest updates first
        </p>
      ) : null}
    </>
  );
}
