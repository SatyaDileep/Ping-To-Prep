"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Ban,
  CalendarDays,
  Check,
  ChefHat,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Clock,
  Inbox,
  Layers,
  Plus,
  Quote,
  Search,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/shell";
import { WhatsAppButton, WhatsAppIcon } from "@/components/admin/whatsapp-button";
import { Avatar, Button, EmptyState, StatusPill, buttonStyles } from "@/components/ui";
import { cn, firstName, formatDeliveryLabel, formatINR, pluralize, shortOrderId } from "@/lib/format";
import { DELIVERY_PRIORITY_META, deliveryPriority } from "@/lib/admin-format";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type TabId = "open" | "pending" | "completed" | "closed" | "all";

const TABS: Array<{ id: TabId; label: string; icon: typeof Inbox; match: (order: Order) => boolean }> = [
  {
    id: "open",
    label: "Open",
    icon: Inbox,
    match: (order) =>
      order.status === "pending" ||
      order.status === "approved" ||
      order.status === "in_progress" ||
      order.status === "dispatched",
  },
  { id: "pending", label: "Pending", icon: Clock, match: (order) => order.status === "pending" },
  { id: "completed", label: "Completed", icon: CircleCheck, match: (order) => order.status === "completed" },
  {
    id: "closed",
    label: "Closed",
    icon: Ban,
    match: (order) => order.status === "rejected" || order.status === "cancelled",
  },
  { id: "all", label: "All", icon: Layers, match: () => true },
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

export function OrdersList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { orders, updateOrder } = useStore();

  const tabParam = searchParams.get("tab");
  const [tab, setTab] = useState<TabId>(() =>
    TABS.some((entry) => entry.id === tabParam) ? (tabParam as TabId) : "open",
  );
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const next = searchParams.get("tab");
    setTab(TABS.some((entry) => entry.id === next) ? (next as TabId) : "open");
  }, [searchParams]);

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
    const url = next === "open" ? "/admin/orders" : `/admin/orders?tab=${next}`;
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
        title="All orders"
        subtitle="One list for every order. Move each order to its next step."
        actions={
          <Link href="/admin/orders/new" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
            <Plus className="h-4 w-4" aria-hidden />
            New order
          </Link>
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
                    ? "border-espresso bg-espresso text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_10px_20px_-12px_rgba(31,25,21,0.7)]"
                    : "border-white/70 bg-white/45 text-muted backdrop-blur-lg hover:border-white hover:bg-white/70 hover:text-ink",
                )}
              >
                <entry.icon className={cn("h-4 w-4", active ? "text-gold" : "text-faint")} aria-hidden />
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
            className="h-11 w-full rounded-full glass-chip pl-10 pr-10 text-sm text-ink placeholder:text-faint shadow-sm transition focus:border-brand/55 focus:outline-none focus:ring-4 focus:ring-brand/10"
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
              : tab === "open"
                ? "No open orders right now."
                : tab === "pending"
                  ? "No pending requests."
                  : tab === "completed"
                    ? "No completed orders yet."
                    : tab === "closed"
                      ? "No closed orders."
                      : "No orders yet."
          }
          description={
            normalizedQuery
              ? tab === "all"
                ? "Try a shorter search, or check the spelling."
                : `Nothing in “${activeTab.label}” matches that. Search all orders instead?`
              : tab === "open"
                ? "New orders show here until they are completed or closed."
                : tab === "pending"
                  ? "New website requests and pending entries land here."
                  : tab === "closed"
                    ? "Cancelled and rejected orders stay here."
                    : "Add a quick order to get started."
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
            ) : tab === "open" || tab === "pending" || tab === "completed" ? (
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
            const isActive = order.status === "pending" || order.status === "approved" || order.status === "in_progress" || order.status === "dispatched";
            const priority = deliveryPriority(order.delivery_datetime);
            const priorityMeta = DELIVERY_PRIORITY_META[priority];
            return (
              <article
                key={order.id}
                className="animate-rise overflow-hidden rounded-[1.5rem] glass-card transition duration-200 hover:shadow-lift"
              >
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={order.status} />
                    {isActive && (priority === "today" || priority === "tomorrow" || priority === "overdue") ? (
                      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold", priorityMeta.className)}>
                        <span className={cn("h-1.5 w-1.5 rounded-full", priorityMeta.dotClassName)} aria-hidden />
                        {priorityMeta.label}
                      </span>
                    ) : null}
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
                      <p className="mt-0.5 text-xs text-muted">{order.customer_phone || "No phone saved"}</p>
                    </div>
                    <p className="shrink-0 font-display text-[1.3rem] font-semibold leading-none tabular-nums text-ink">
                      {formatINR(order.total_price)}
                    </p>
                  </div>

                  <p className="mt-3 rounded-2xl bg-white/45 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink ring-1 ring-line/60">
                    {order.items_json.map((item, index) => (
                      <span key={`${item.name}-${index}`}>
                        {index > 0 ? <span className="text-faint"> · </span> : null}
                        <span className="font-semibold">{item.name}</span>
                        <span className="text-muted"> · {item.variant_label} × {item.quantity}</span>
                      </span>
                    ))}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-cream px-2.5 py-1.5 text-xs font-semibold text-ink">
                      <CalendarDays className="h-3.5 w-3.5 text-brand" aria-hidden />
                      {formatDeliveryLabel(order.delivery_datetime)}
                    </span>
                  </div>

                  {order.notes ? (
                    <p className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-soft/45 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink ring-1 ring-line/50">
                      <Quote className="mt-1 h-3.5 w-3.5 shrink-0 text-brand/70" aria-hidden />
                      <span>{order.notes}</span>
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3.5">
                    {order.status === "pending" ? (
                      <Button
                        size="md"
                        className="flex-1 rounded-full sm:flex-none sm:px-5"
                        loading={busy}
                        onClick={() => void changeStatus(order, "approved", true)}
                      >
                        {!busy ? <Check className="h-4 w-4" aria-hidden /> : null}
                        {busy ? "Approving…" : "Approve"}
                      </Button>
                    ) : null}

                    {order.status === "approved" ? (
                      <>
                        <Button
                          size="md"
                          className="flex-1 rounded-full sm:flex-none sm:px-5"
                          loading={busy}
                          onClick={() => void changeStatus(order, "in_progress", true)}
                        >
                          {!busy ? <ChefHat className="h-4 w-4" aria-hidden /> : null}
                          {busy ? "Updating…" : "Start baking"}
                        </Button>
                        <WhatsAppButton order={order} kind="approved" label="Notify" size="md" variant="secondary" className="flex-1 rounded-full sm:flex-none" />
                      </>
                    ) : null}

                    {order.status === "in_progress" ? (
                      <>
                        <Button
                          size="md"
                          className="flex-1 rounded-full sm:flex-none sm:px-5"
                          loading={busy}
                          onClick={() => void changeStatus(order, "dispatched", true)}
                        >
                          {!busy ? <Send className="h-4 w-4" aria-hidden /> : null}
                          {busy ? "Updating…" : "Dispatch"}
                        </Button>
                        <WhatsAppButton order={order} kind="in_progress" label="Notify" size="md" variant="secondary" className="flex-1 rounded-full sm:flex-none" />
                      </>
                    ) : null}

                    {order.status === "dispatched" ? (
                      <>
                        <Button
                          size="md"
                          className="flex-1 rounded-full sm:flex-none sm:px-5"
                          loading={busy}
                          onClick={() => void changeStatus(order, "completed", true)}
                        >
                          {!busy ? <Check className="h-4 w-4" aria-hidden /> : null}
                          {busy ? "Updating…" : "Complete"}
                        </Button>
                        <WhatsAppButton order={order} kind="dispatched" label="Notify" size="md" variant="secondary" className="flex-1 rounded-full sm:flex-none" />
                      </>
                    ) : null}

                    {order.status === "completed" ? (
                      <WhatsAppButton order={order} kind="completed" label="Send thanks" size="md" variant="secondary" className="rounded-full" />
                    ) : null}

                    <Link
                      href={`/admin/orders/${order.id}`}
                      aria-label="Open order"
                      title="Open order"
                      className={buttonStyles({
                        variant: "secondary",
                        size: "iconSm",
                        className: "ml-auto rounded-full text-muted",
                      })}
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </Link>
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
          {normalizedQuery ? " matching your search" : ""}
        </p>
      ) : null}
    </>
  );
}
