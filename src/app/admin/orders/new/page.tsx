import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderNew } from "@/components/admin/order-new";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "New order" };

function NewOrderFallback() {
  return (
    <div className="mx-auto max-w-4xl">
      <Skeleton className="h-8 w-28 rounded-full" />
      <Skeleton className="mt-4 h-11 w-3/4 max-w-lg" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-28 rounded-[1.5rem]" />
        <Skeleton className="h-28 rounded-[1.5rem]" />
      </div>
      <Skeleton className="mt-6 h-[420px] rounded-[1.8rem]" />
    </div>
  );
}

export default function NewOrderPage() {
  return (
    <Suspense fallback={<NewOrderFallback />}>
      <OrderNew />
    </Suspense>
  );
}
