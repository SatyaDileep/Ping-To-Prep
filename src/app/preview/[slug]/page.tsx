import { Suspense } from "react";
import { PreviewStorefront } from "@/components/launch/preview-storefront";
import { Skeleton } from "@/components/ui";

async function PreviewLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PreviewStorefront slug={slug} />;
}

export default function PreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-cream px-4 py-10">
          <div className="mx-auto max-w-5xl space-y-6">
            <Skeleton className="h-9 w-48 rounded-full" />
            <Skeleton className="h-24 w-3/4 rounded-3xl" />
          </div>
        </div>
      }
    >
      <PreviewLoader params={params} />
    </Suspense>
  );
}
