"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { CartProvider } from "@/lib/cart";
import { PwaProvider } from "@/lib/pwa";
import { StoreProvider } from "@/lib/store";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <CartProvider>
        <PwaProvider>
          {children}
          <Toaster
            position="top-center"
            offset={16}
            duration={3600}
            toastOptions={{
              style: {
                background: "#fffdf9",
                color: "#221b16",
                border: "1px solid #e8dfd3",
                fontFamily: "var(--font-sans)",
                fontSize: "13.5px",
                fontWeight: 500,
                padding: "12px 16px",
              },
            }}
          />
        </PwaProvider>
      </CartProvider>
    </StoreProvider>
  );
}
