import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin/dashboard";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Today" };

function DashboardFallback() {
  return (
    <>
      <Skeleton className="h-8 w-36 rounded-full" />
      <Skeleton className="mt-4 h-11 w-4/5 max-w-xl" />
      <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-[142px] rounded-[1.6rem]" />
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.62fr)_minmax(300px,1fr)]">
        <div className="space-y-5">
          <Skeleton className="h-7 w-52" />
          <div className="grid gap-3.5 md:grid-cols-2">
            <Skeleton className="h-[186px] rounded-[1.6rem]" />
            <Skeleton className="h-[186px] rounded-[1.6rem]" />
          </div>
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-[240px] rounded-[1.6rem]" />
        </div>
        <div className="space-y-5">
          <Skeleton className="h-[290px] rounded-[1.7rem]" />
          <Skeleton className="h-[230px] rounded-[1.7rem]" />
        </div>
      </div>
    </>
  );
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <AdminDashboard />
    </Suspense>
  );
}
