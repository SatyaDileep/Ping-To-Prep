import type { Metadata } from "next";
import { Suspense } from "react";
import { FinanceDashboard } from "@/components/admin/finance-dashboard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Money" };

function FinanceFallback() {
  return (
    <>
      <Skeleton className="h-8 w-28 rounded-full" />
      <Skeleton className="mt-4 h-11 w-4/5 max-w-xl" />
      <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
      <Skeleton className="mt-6 h-[68px] rounded-[1.5rem]" />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-[140px] rounded-[1.6rem]" />
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.62fr)_minmax(300px,1fr)]">
        <Skeleton className="h-[460px] rounded-[1.7rem]" />
        <div className="space-y-5">
          <Skeleton className="h-[220px] rounded-[1.7rem]" />
          <Skeleton className="h-[220px] rounded-[1.7rem]" />
        </div>
      </div>
    </>
  );
}

export default function AdminFinancesPage() {
  return (
    <Suspense fallback={<FinanceFallback />}>
      <FinanceDashboard />
    </Suspense>
  );
}
