"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CART_KEY } from "./config";
import type { MenuItem, MenuVariant } from "./types";

export interface CartLine {
  key: string;
  menu_item_id: string;
  name: string;
  image_url: string | null;
  variant_label: string;
  unit_price: number;
  quantity: number;
}

interface CartValue {
  lines: CartLine[];
  hydrated: boolean;
  count: number;
  subtotal: number;
  isCheckoutOpen: boolean;
  openCheckout: () => void;
  closeCheckout: () => void;
  addLine: (item: MenuItem, variant: MenuVariant) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clear: () => void;
  quantityFor: (menuItemId: string, variantLabel?: string) => number;
}

const CartContext = createContext<CartValue | null>(null);

function lineKey(menuItemId: string, variantLabel: string) {
  return `${menuItemId}::${variantLabel}`;
}

function sanitizeLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((line): line is Record<string, unknown> => Boolean(line) && typeof line === "object")
    .map((line) => ({
      key: String(line.key ?? lineKey(String(line.menu_item_id ?? ""), String(line.variant_label ?? ""))),
      menu_item_id: String(line.menu_item_id ?? ""),
      name: String(line.name ?? "Item"),
      image_url: typeof line.image_url === "string" ? line.image_url : null,
      variant_label: String(line.variant_label ?? "Standard"),
      unit_price: Math.max(0, Number(line.unit_price) || 0),
      quantity: Math.max(1, Math.min(100, Math.round(Number(line.quantity) || 1))),
    }))
    .filter((line) => line.menu_item_id.length > 0);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const openCheckout = useCallback(() => setIsCheckoutOpen(true), []);
  const closeCheckout = useCallback(() => setIsCheckoutOpen(false), []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      if (raw) setLines(sanitizeLines(JSON.parse(raw)));
    } catch {
      // start with an empty cart
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
    } catch {
      // ignore storage failures
    }
  }, [lines, hydrated]);

  const addLine = useCallback((item: MenuItem, variant: MenuVariant) => {
    const key = lineKey(item.id, variant.label);
    setLines((current) => {
      const existing = current.find((line) => line.key === key);
      if (existing) {
        return current.map((line) =>
          line.key === key ? { ...line, quantity: Math.min(100, line.quantity + 1) } : line,
        );
      }
      return [
        ...current,
        {
          key,
          menu_item_id: item.id,
          name: item.name,
          image_url: item.image_url,
          variant_label: variant.label,
          unit_price: variant.selling_price,
          quantity: 1,
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setLines((current) => current.filter((line) => line.key !== key));
      return;
    }
    setLines((current) =>
      current.map((line) =>
        line.key === key ? { ...line, quantity: Math.max(1, Math.min(100, Math.round(quantity))) } : line,
      ),
    );
  }, []);

  const removeLine = useCallback((key: string) => {
    setLines((current) => current.filter((line) => line.key !== key));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const quantityFor = useCallback(
    (menuItemId: string, variantLabel?: string) =>
      lines
        .filter(
          (line) =>
            line.menu_item_id === menuItemId &&
            (variantLabel === undefined || line.variant_label === variantLabel),
        )
        .reduce((sum, line) => sum + line.quantity, 0),
    [lines],
  );

  const value = useMemo<CartValue>(() => {
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);
    const subtotal = lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0);
    return {
      lines,
      hydrated,
      count,
      subtotal,
      isCheckoutOpen,
      openCheckout,
      closeCheckout,
      addLine,
      setQuantity,
      removeLine,
      clear,
      quantityFor,
    };
  }, [
    lines,
    hydrated,
    isCheckoutOpen,
    openCheckout,
    closeCheckout,
    addLine,
    setQuantity,
    removeLine,
    clear,
    quantityFor,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
