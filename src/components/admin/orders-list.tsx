"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Ban,
  CalendarDays,
  Check,
  ChefHat,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Clock,
  Inbox,
  Plus,
  Search,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { OrderNote, OrderPhoneIcon } from "@/components/admin/order-card-parts";
import { AdminPageHeader } from "@/components/admin/shell";
import { WhatsAppButton } from "@/components/admin/whatsapp-button";
import { Button, EmptyState, buttonStyles } from "@/components/ui";
import { cn, firstName, formatDeliveryLabel, formatINR, shortOrderId } from "@/lib/format";
import { DELIVERY_PRIORITY_META, deliveryPriority } from "@/lib/admin-format";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type TabId = "requests" | "in_progress" | "leads" | "completed";

function isLeadOrder(order: Order) {
  return order.status === "pending" && order.order_source !== "web_request";
}

const TABS: Array<{ id: TabId; label: string; icon: typeof Inbox; match: (order: Order) => boolean }> = [
  {
    id: "requests",
    label: "Requests",
    icon: Inbox,
    match: (order) => order.status === "pending" && !isLeadOrder(order),
  },
  {
    id: "in_progress",
    label: "In progress",
    icon: ChefHat,
    match: (order) =>
      order.status === "approved" ||
      order.status === "in_progress" ||
      order.status === "dispatched",
  },
  {
    id: "leads",
    label: "Leads",
    icon: Clock,
    match: (order) => isLeadOrder(order),
  },
  {
    id: "completed",
    label: "Completed",
    icon: CircleCheck,
    match: (order) => order.status === "completed",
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

function resolveTab(param: string | null): TabId {
  if (param === "pending" || param === "leads") return "leads";
  if (param === "in_progress" || param === "completed" || param === "requests") return param;
  return "requests";
}

export function OrdersList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { orders, updateOrder } = useStore();

  const tabParam = searchParams.get("tab");
  const [tab, setTab] = useState<TabId>(() => resolveTab(tabParam));
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    setTab(resolveTab(searchParams.get("tab")));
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
    const url = next === "requests" ? "/admin/orders" : `/admin/orders?tab=${next}`;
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
            ? `${firstName(order.customer_name)}'s order approved.`
            : status === "in_progress"
              ? `Baking ${firstName(order.customer_name)}'s order.`
              : status === "dispatched"
                ? `${firstName(order.customer_name)}'s order dispatched.`
                : `${firstName(order.customer_name)}'s order completed.`,
          {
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
      <AdminPageHeader title="Orders" />

      {/* Toolbar */}
      <div className="mt-6 space-y-3">
        <div
          className="grid w-full grid-cols-4 gap-1 rounded-2xl border border-line/60 bg-white/55 p-1 shadow-xs backdrop-blur-md"
          role="tablist"
          aria-label="Order filters"
        >
          {TABS.map((entry) => {
            const active = entry.id === tab;
            const mobileLabel =
              entry.id === "in_progress"
                ? "Active"
                : entry.id === "completed"
                  ? "Done"
                  : entry.label;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${entry.label} (${counts[entry.id]})`}
                onClick={() => changeTab(entry.id)}
                className={cn(
                  "flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2.5",
                  active
                    ? "bg-espresso text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_6px_14px_-8px_rgba(31,25,21,0.65)]"
                    : "text-muted hover:bg-white/70 hover:text-ink",
                )}
              >
                <span className="flex items-center gap-1">
                  <entry.icon
                    className={cn("h-3.5 w-3.5 shrink-0", active ? "text-gold" : "text-faint")}
                    aria-hidden
                  />
                  <span
                    className={cn(
                      "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none tabular-nums",
                      active ? "bg-white/15 text-gold" : "bg-cream-deep text-muted",
                    )}
                  >
                    {counts[entry.id]}
                  </span>
                </span>
                <span className="truncate text-[11px] font-semibold leading-tight sm:text-[13px]">
                  <span className="sm:hidden">{mobileLabel}</span>
                  <span className="hidden sm:inline">{entry.label}</span>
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
          icon={tab === "requests" && !normalizedQuery ? Check : ClipboardList}
          className="mt-6"
          title={
            normalizedQuery
              ? `No orders match “${query.trim()}”`
              : tab === "requests"
                ? "All caught up."
                : tab === "in_progress"
                  ? "Nothing in progress."
                  : tab === "leads"
                    ? "No leads right now."
                    : "No completed orders yet."
          }
          description={
            normalizedQuery
              ? `Nothing in “${activeTab.label}” matches.`
              : undefined
          }
          action={
            normalizedQuery ? (
              <Button
                variant="secondary"
                size="md"
                className="rounded-full"
                onClick={() => setQuery("")}
              >
                Clear search
              </Button>
            ) : (
              <Link href="/admin/orders/new" className={buttonStyles({ size: "md", className: "rounded-full px-5" })}>
                <Plus className="h-4 w-4" aria-hidden />
                New order
              </Link>
            )
          }
        />
      ) : (
        <div className="mt-5 overflow-hidden rounded-[1.5rem] glass-card">
          <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_100px_auto] items-center gap-3 border-b border-line/70 bg-white/40 px-5 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-faint md:grid">
            <span>Order</span>
            <span>When</span>
            <span className="text-right">Total</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-line/70">
            {visible.map((order) => {
              const busy = busyId === order.id;
              const isActive =
                order.status === "pending" ||
                order.status === "approved" ||
                order.status === "in_progress" ||
                order.status === "dispatched";
              const priority = deliveryPriority(order.delivery_datetime);
              const priorityMeta = DELIVERY_PRIORITY_META[priority];
              const itemCount = order.items_json.reduce((sum, item) => sum + item.quantity, 0);

              const statusIconMeta: Record<OrderStatus, { icon: typeof Clock; className: string; label: string }> = {
                pending: { icon: Clock, className: "bg-amber-soft text-amber", label: "Lead" },
                approved: { icon: Check, className: "bg-sage-soft text-sage", label: "Approved" },
                in_progress: { icon: ChefHat, className: "bg-brand-soft text-brand", label: "In the oven" },
                dispatched: { icon: Send, className: "bg-espresso text-gold", label: "Dispatched" },
                completed: { icon: CircleCheck, className: "bg-sage-soft text-sage", label: "Completed" },
                cancelled: { icon: Ban, className: "bg-cream-deep text-faint", label: "Cancelled" },
                rejected: { icon: Ban, className: "bg-cream-deep text-faint", label: "Rejected" },
              };
              const sMeta = statusIconMeta[order.status];
              const StatusIcon = sMeta.icon;

              const nextAction: { status: OrderStatus; label: string } | null =
                order.status === "pending"
                  ? { status: "approved", label: "Confirm" }
                  : order.status === "approved"
                    ? { status: "in_progress", label: "Bake" }
                    : order.status === "in_progress"
                      ? { status: "dispatched", label: "Send" }
                      : order.status === "dispatched"
                        ? { status: "completed", label: "Done" }
                        : null;

              const waKind =
                order.status === "approved"
                  ? "approved"
                  : order.status === "in_progress"
                    ? "in_progress"
                    : order.status === "dispatched"
                      ? "dispatched"
                      : order.status === "completed"
                        ? "completed"
                        : null;

              const itemLabel =
                itemCount > 0 ? `${itemCount} ${itemCount === 1 ? "item" : "items"}` : "Lead";
              const priceLabel =
                order.status === "pending" && order.total_price === 0 ? "TBD" : formatINR(order.total_price);

              return (
                <li
                  key={order.id}
                  className="grid grid-cols-1 gap-2.5 p-3.5 transition-colors hover:bg-white/35 sm:px-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_100px_auto] md:items-center md:gap-3 md:py-3"
                >
                  {/* Row 1 / Col 1: Status icon + Name + Items count + Mobile total */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      title={sMeta.label}
                      aria-label={sMeta.label}
                      className={cn(
                        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                        sMeta.className,
                      )}
                    >
                      <StatusIcon className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="block truncate font-display text-[1.08rem] font-semibold leading-tight text-ink transition-colors hover:text-brand"
                      >
                        {order.customer_name}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {itemLabel}
                        <span className="md:hidden">
                          {" "}
                          ·{" "}
                          <span className={cn(isActive && priority === "overdue" && "font-semibold text-brand-dark")}>
                            {formatDeliveryLabel(order.delivery_datetime)}
                          </span>
                        </span>
                      </p>
                    </div>
                    <p className="shrink-0 font-display text-[1.12rem] font-semibold tabular-nums text-ink md:hidden">
                      {priceLabel}
                    </p>
                  </div>

                  {/* Col 2 (desktop): Delivery time */}
                  <div className="hidden md:flex md:items-center">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                        isActive && priority !== "later" ? priorityMeta.className : "bg-cream text-muted",
                      )}
                    >
                      <CalendarDays className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                      <span className="truncate">{formatDeliveryLabel(order.delivery_datetime)}</span>
                    </span>
                  </div>

                  {/* Col 3 (desktop): Total */}
                  <p className="hidden text-right font-display text-[1.15rem] font-semibold tabular-nums text-ink md:block">
                    {priceLabel}
                  </p>

                  {/* Row 2 / Col 4: Compact actions */}
                  <div className="flex items-center gap-1.5 pl-12 md:justify-end md:pl-0">
                    {nextAction ? (
                      <Button
                        size="sm"
                        className="h-8 rounded-full px-3.5 text-xs"
                        loading={busy}
                        onClick={() => void changeStatus(order, nextAction.status, true)}
                      >
                        {nextAction.label}
                      </Button>
                    ) : null}
                    {waKind ? (
                      <WhatsAppButton
                        order={order}
                        kind={waKind}
                        label="WA"
                        size="sm"
                        variant="secondary"
                        className="h-8 rounded-full px-2.5 text-xs"
                      />
                    ) : null}
                    <OrderPhoneIcon name={order.customer_name} phone={order.customer_phone} />
                    <OrderNote notes={order.notes} customerName={order.customer_name} />
                    <Link
                      href={`/admin/orders/${order.id}`}
                      aria-label="Open order"
                      className={buttonStyles({
                        variant: "ghost",
                        size: "iconSm",
                        className: "ml-auto h-7 w-7 rounded-full text-muted md:ml-0",
                      })}
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
