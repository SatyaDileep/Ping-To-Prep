import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersList } from "@/components/admin/orders-list";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Orders" };

function OrdersFallback() {
  return (
    <>
      <Skeleton className="h-8 w-28 rounded-full" />
      <Skeleton className="mt-4 h-11 w-3/4 max-w-lg" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl" />
      <div className="mt-6 flex flex-wrap gap-2">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} className="h-10 w-28 rounded-full" />
        ))}
      </div>
      <Skeleton className="mt-4 h-11 w-full max-w-md rounded-full" />
      <div className="mt-6 space-y-4">
        <Skeleton className="h-60 w-full rounded-[1.6rem]" />
        <Skeleton className="h-60 w-full rounded-[1.6rem]" />
      </div>
    </>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<OrdersFallback />}>
      <OrdersList />
    </Suspense>
  );
}
