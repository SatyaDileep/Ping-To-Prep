import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestsManager } from "@/components/admin/requests-manager";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Site requests" };

export default function AdminRequestsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-44 rounded-full" />
          <Skeleton className="h-28 rounded-[1.6rem]" />
        </div>
      }
    >
      <RequestsManager />
    </Suspense>
  );
}
