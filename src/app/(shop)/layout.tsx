import { Suspense, type ReactNode } from "react";
import { cacheLife } from "next/cache";
import { CartBar, ShopBottomNav, ShopFooter } from "@/components/shop/chrome";
import { OrderSheet } from "@/components/shop/order-sheet";

// The storefront chrome (bag bar, bottom tabs, checkout sheet) depends on the
// current route and browser-stored bag, which only exist at request time.
export const instant = false;

async function getCopyrightYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const year = await getCopyrightYear();
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex-1">{children}</div>
      <ShopFooter year={year} />
      <ShopBottomNav />
      <CartBar />
      <Suspense fallback={null}>
        <OrderSheet />
      </Suspense>
    </div>
  );
}
