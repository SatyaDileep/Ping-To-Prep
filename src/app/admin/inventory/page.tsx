import type { Metadata } from "next";
import { Suspense } from "react";
import { InventoryManager } from "@/components/admin/inventory-manager";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Stock" };

function InventoryFallback() {
  return (
    <>
      <Skeleton className="h-8 w-28 rounded-full" />
      <Skeleton className="mt-4 h-11 w-4/5 max-w-xl" />
      <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-[124px] rounded-[1.6rem]" />
        ))}
      </div>
      <Skeleton className="mt-6 h-11 w-full max-w-md rounded-full" />
      <Skeleton className="mt-5 h-[380px] rounded-[1.6rem]" />
    </>
  );
}

export default function AdminInventoryPage() {
  return (
    <Suspense fallback={<InventoryFallback />}>
      <InventoryManager />
    </Suspense>
  );
}
