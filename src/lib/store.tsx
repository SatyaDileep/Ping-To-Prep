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
import type { Session } from "@supabase/supabase-js";
import { DEMO_DATA_KEY, DEMO_ROLE_KEY, DEMO_USERS, OWNER_LOGIN } from "./config";
import { createDemoData } from "./demo-data";
import { isSupabaseConfigured } from "./supabase/config";
import { getSupabaseBrowserClient } from "./supabase/browser";
import {
  createOrderInputToRow,
  expenseInputToRow,
  ingredientInputToRow,
  menuInputToRow,
  orderPatchToRow,
  rowToExpense,
  rowToIngredient,
  rowToMenuItem,
  rowToOrder,
  type ExpenseRow,
  type IngredientRow,
  type MenuRow,
  type OrderRow,
} from "./supabase/mappers";
import type {
  AppUser,
  CreateOrderInput,
  DemoData,
  Expense,
  ExpenseInput,
  Ingredient,
  IngredientInput,
  IngredientStatus,
  MenuItem,
  MenuItemInput,
  Order,
  OrderPatch,
  Role,
  SubmitOrderRequestInput,
} from "./types";

export type StoreMode = "demo" | "live";
export type DemoRole = "admin" | "customer";

interface StoreValue {
  mode: StoreMode;
  ready: boolean;
  authLoading: boolean;
  dataError: string | null;
  user: AppUser | null;
  menu: MenuItem[];
  orders: Order[];
  ingredients: Ingredient[];
  expenses: Expense[];
  signInDemo: (role: DemoRole) => void;
  signInOwner: (email: string, password: string) => Promise<void>;
  signInWithGoogle: (next?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  resetDemo: () => Promise<void>;
  saveMenuItem: (input: MenuItemInput) => Promise<MenuItem>;
  setMenuItemArchived: (id: string, archived: boolean) => Promise<void>;
  toggleMenuItemAvailability: (id: string, available: boolean) => Promise<void>;
  createOrder: (input: CreateOrderInput) => Promise<Order>;
  updateOrder: (id: string, patch: OrderPatch) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  submitOrderRequest: (input: SubmitOrderRequestInput) => Promise<Order>;
  saveIngredient: (input: IngredientInput) => Promise<void>;
  updateIngredientStatus: (id: string, status: IngredientStatus) => Promise<void>;
  deleteIngredient: (id: string) => Promise<void>;
  saveExpense: (input: ExpenseInput) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readDemoData(): DemoData {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(DEMO_DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoData;
        if (
          Array.isArray(parsed.menuItems) &&
          Array.isArray(parsed.orders) &&
          Array.isArray(parsed.ingredients) &&
          Array.isArray(parsed.expenses)
        ) {
          return parsed;
        }
      }
    } catch {
      // Corrupt local state falls through to a fresh seed.
    }
  }
  const fresh = createDemoData();
  writeDemoData(fresh);
  return fresh;
}

function writeDemoData(data: DemoData) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(data));
  } catch {
    // Storage can be unavailable in private browsing; the session still works in memory.
  }
}

function stripCosts(item: MenuItem): MenuItem {
  return {
    ...item,
    base_estimated_cost: undefined,
    variants: item.variants.map((variant) => ({
      label: variant.label,
      selling_price: variant.selling_price,
    })),
  };
}

function buildMenuItem(
  input: MenuItemInput,
  existing: MenuItem | undefined,
  id: string,
  now: string,
  sortOrder: number,
): MenuItem {
  const variants = input.variants.map((variant) => ({
    label: variant.label.trim(),
    selling_price: variant.selling_price,
    base_estimated_cost: variant.base_estimated_cost,
  }));
  const primary = variants[0];
  return {
    id,
    name: input.name.trim(),
    description: input.description.trim(),
    category: input.category.trim(),
    variant_label: primary.label,
    selling_price: primary.selling_price,
    base_estimated_cost: primary.base_estimated_cost,
    variants,
    is_available: input.is_available,
    is_archived: input.is_archived ?? existing?.is_archived ?? false,
    image_url: input.image_url || null,
    sort_order: input.sort_order ?? existing?.sort_order ?? sortOrder,
    updated_at: now,
  };
}

function sortMenu(items: MenuItem[]) {
  return [...items].sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100) || a.name.localeCompare(b.name));
}

function sortOrders(orders: Order[]) {
  return [...orders].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Something went wrong. Please try again.";
}

function check<T extends { error: unknown }>(result: T): T {
  if (result.error) throw new Error(errorMessage(result.error));
  return result;
}

function demoUserFor(role: DemoRole | null): AppUser | null {
  if (!role) return null;
  const source = DEMO_USERS[role];
  return {
    id: source.id,
    name: source.name,
    email: source.email,
    role,
    avatar_url: null,
  };
}

const mode: StoreMode = isSupabaseConfigured ? "live" : "demo";

export function StoreProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const [ready, setReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [demoAuthResolved, setDemoAuthResolved] = useState(false);
  const [demoRole, setDemoRole] = useState<DemoRole | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const reloadDemo = useCallback((role: DemoRole | null) => {
    const data = readDemoData();
    const isAdmin = role === "admin";
    const isCustomer = role === "customer";
    setMenu(
      sortMenu(
        isAdmin
          ? data.menuItems
          : data.menuItems.filter((item) => !item.is_archived).map((item) => stripCosts(item)),
      ),
    );
    setOrders(
      isAdmin
        ? sortOrders(data.orders)
        : isCustomer
          ? sortOrders(data.orders.filter((order) => order.customer_user_id === DEMO_USERS.customer.id))
          : [],
    );
    setIngredients(isAdmin ? data.ingredients : []);
    setExpenses(isAdmin ? data.expenses : []);
    setDataError(null);
  }, []);

  // Local demo: restore the chosen demo role from localStorage.
  useEffect(() => {
    if (mode !== "demo") return;
    let role: DemoRole | null = null;
    try {
      const stored = window.localStorage.getItem(DEMO_ROLE_KEY);
      if (stored === "admin" || stored === "customer") role = stored;
    } catch {
      role = null;
    }
    setDemoRole(role);
    setDemoAuthResolved(true);
    setAuthLoading(false);
  }, []);

  // Local demo: hydrate data for the current role / refresh tick.
  useEffect(() => {
    if (mode !== "demo" || !demoAuthResolved) return;
    setUser(demoUserFor(demoRole));
    reloadDemo(demoRole);
    setReady(true);
  }, [demoAuthResolved, demoRole, tick, reloadDemo]);

  // Live: resolve Supabase session and role.
  useEffect(() => {
    if (mode !== "live" || !supabase) return;
    let active = true;

    async function resolveSession(session: Session | null) {
      if (!active) return;
      if (!session?.user) {
        setUser(null);
        setAuthLoading(false);
        return;
      }
      const authUser = session.user;
      let role: Role = "customer";
      try {
        const { data } = await supabase!.rpc("get_my_role");
        role = data === "admin" ? "admin" : "customer";
      } catch {
        role = "customer";
      }
      const metadata = (authUser.user_metadata ?? {}) as Record<string, unknown>;
      const name =
        (typeof metadata.full_name === "string" && metadata.full_name) ||
        (typeof metadata.name === "string" && metadata.name) ||
        authUser.email?.split("@")[0] ||
        "Customer";
      if (!active) return;
      setUser({
        id: authUser.id,
        name,
        email: authUser.email ?? "",
        role,
        avatar_url: typeof metadata.avatar_url === "string" ? metadata.avatar_url : null,
      });
      setAuthLoading(false);
    }

    void supabase.auth.getSession().then(({ data }) => resolveSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUser(null);
        setAuthLoading(false);
      } else {
        window.setTimeout(() => void resolveSession(session), 0);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;

  // Live: fetch data according to the authenticated role (RLS is the final guard).
  useEffect(() => {
    if (mode !== "live" || !supabase || authLoading) return;
    let active = true;

    async function load() {
      setDataError(null);
      try {
        if (userRole === "admin") {
          const [menuRes, ordersRes, ingredientsRes, expensesRes] = await Promise.all([
            supabase!.from("menu_items").select("*").order("sort_order", { ascending: true }),
            supabase!.from("orders").select("*").order("created_at", { ascending: false }),
            supabase!.from("ingredients").select("*").order("created_at", { ascending: true }),
            supabase!.from("expenses").select("*").order("expense_date", { ascending: false }),
          ]);
          check(menuRes);
          check(ordersRes);
          check(ingredientsRes);
          check(expensesRes);
          if (!active) return;
          setMenu(sortMenu(((menuRes.data ?? []) as unknown as MenuRow[]).map((row) => rowToMenuItem(row, true))));
          setOrders(sortOrders(((ordersRes.data ?? []) as unknown as OrderRow[]).map(rowToOrder)));
          setIngredients(((ingredientsRes.data ?? []) as unknown as IngredientRow[]).map(rowToIngredient));
          setExpenses(((expensesRes.data ?? []) as unknown as ExpenseRow[]).map(rowToExpense));
        } else {
          const menuQuery = supabase!
            .from("public_menu_items")
            .select("*")
            .order("sort_order", { ascending: true });
          // Customers read only their own orders through a cost-free view.
          // The base orders table (which holds estimated costs and margins) is admin-only.
          const ordersQuery = userId
            ? supabase!
                .from("public_customer_orders")
                .select("*")
                .order("created_at", { ascending: false })
            : Promise.resolve({ data: [] as OrderRow[], error: null });
          const [menuRes, ordersRes] = await Promise.all([menuQuery, ordersQuery]);
          check(menuRes);
          check(ordersRes);
          if (!active) return;
          setMenu(sortMenu(((menuRes.data ?? []) as unknown as MenuRow[]).map((row) => rowToMenuItem(row, false))));
          setOrders(sortOrders(((ordersRes.data ?? []) as unknown as OrderRow[]).map(rowToOrder)));
          setIngredients([]);
          setExpenses([]);
        }
      } catch (error) {
        if (active) setDataError(errorMessage(error));
      } finally {
        if (active) {
          setReady(true);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [supabase, authLoading, userId, userRole]);

  const refresh = useCallback(async () => {
    setTick((value) => value + 1);
  }, []);

  const signInDemo = useCallback((role: DemoRole) => {
    try {
      window.localStorage.setItem(DEMO_ROLE_KEY, role);
    } catch {
      // ignore storage failures; role still applies for this tab
    }
    setReady(false);
    setDemoRole(role);
  }, []);

  const signInOwner = useCallback(
    async (email: string, password: string) => {
      if (mode === "demo") {
        const emailOk = email.trim().toLowerCase() === OWNER_LOGIN.email.toLowerCase();
        if (!emailOk || password !== OWNER_LOGIN.password) {
          throw new Error("Those owner details don't match. Check the email and password.");
        }
        signInDemo("admin");
        return;
      }
      if (!supabase) throw new Error("Sign-in is not configured.");
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw new Error(error.message);
      if (!data.session) throw new Error("We couldn't start your session. Please try again.");
    },
    [signInDemo, supabase],
  );

  const signInWithGoogle = useCallback(
    async (next = "/") => {
      if (mode === "demo") {
        signInDemo("customer");
        return;
      }
      if (!supabase) throw new Error("Sign-in is not configured.");
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, queryParams: { prompt: "select_account" } },
      });
      if (error) throw new Error(error.message);
    },
    [supabase, signInDemo],
  );

  const signOut = useCallback(async () => {
    if (mode === "demo") {
      try {
        window.localStorage.removeItem(DEMO_ROLE_KEY);
      } catch {
        // ignore
      }
      setReady(false);
      setDemoRole(null);
      return;
    }
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    setUser(null);
    setOrders([]);
    setIngredients([]);
    setExpenses([]);
  }, [supabase]);

  const resetDemo = useCallback(async () => {
    if (mode !== "demo") return;
    try {
      window.localStorage.removeItem(DEMO_DATA_KEY);
    } catch {
      // ignore
    }
    reloadDemo(demoRole);
  }, [demoRole, reloadDemo]);

  const saveMenuItem = useCallback(
    async (input: MenuItemInput): Promise<MenuItem> => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        const now = new Date().toISOString();
        if (input.id) {
          const index = data.menuItems.findIndex((item) => item.id === input.id);
          if (index < 0) throw new Error("That menu item no longer exists.");
          const updated = buildMenuItem(input, data.menuItems[index], input.id, now, data.menuItems[index].sort_order ?? 100);
          data.menuItems[index] = updated;
          writeDemoData(data);
          reloadDemo(demoRole);
          return updated;
        }
        const maxSort = data.menuItems.reduce((max, item) => Math.max(max, item.sort_order ?? 0), 0);
        const created = buildMenuItem(input, undefined, uid(), now, maxSort + 1);
        data.menuItems.push(created);
        writeDemoData(data);
        reloadDemo(demoRole);
        return created;
      }

      if (!supabase) throw new Error("Supabase is not configured.");
      const row = menuInputToRow(input);
      let savedRow: MenuRow;
      if (input.id) {
        const result = check(await supabase.from("menu_items").update(row).eq("id", input.id).select("*").single());
        savedRow = result.data as unknown as MenuRow;
      } else {
        const result = check(await supabase.from("menu_items").insert(row).select("*").single());
        savedRow = result.data as unknown as MenuRow;
      }
      const savedItem = rowToMenuItem(savedRow, true);
      setMenu((prev) => {
        const exists = prev.some((item) => item.id === savedItem.id);
        return exists
          ? prev.map((item) => (item.id === savedItem.id ? savedItem : item))
          : [...prev, savedItem];
      });
      setTick((value) => value + 1);
      return savedItem;
    },
    [demoRole, reloadDemo, supabase],
  );

  const setMenuItemArchived = useCallback(
    async (id: string, archived: boolean) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        const item = data.menuItems.find((entry) => entry.id === id);
        if (!item) throw new Error("That menu item no longer exists.");
        item.is_archived = archived;
        if (archived) item.is_available = false;
        item.updated_at = new Date().toISOString();
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      let prevSnapshot: MenuItem[] | null = null;
      setMenu((prev) => {
        prevSnapshot = prev;
        return prev.map((item) =>
          item.id === id
            ? { ...item, is_archived: archived, is_available: archived ? false : item.is_available }
            : item,
        );
      });
      try {
        check(
          await supabase
            .from("menu_items")
            .update(archived ? { is_archived: true, is_available: false } : { is_archived: false })
            .eq("id", id),
        );
      } catch (err) {
        if (prevSnapshot) setMenu(prevSnapshot);
        throw err;
      }
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const toggleMenuItemAvailability = useCallback(
    async (id: string, available: boolean) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        const item = data.menuItems.find((entry) => entry.id === id);
        if (!item) throw new Error("That menu item no longer exists.");
        item.is_available = available;
        item.updated_at = new Date().toISOString();
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      let prevSnapshot: MenuItem[] | null = null;
      setMenu((prev) => {
        prevSnapshot = prev;
        return prev.map((item) => (item.id === id ? { ...item, is_available: available } : item));
      });
      try {
        check(await supabase.from("menu_items").update({ is_available: available }).eq("id", id));
      } catch (err) {
        if (prevSnapshot) setMenu(prevSnapshot);
        throw err;
      }
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const createOrder = useCallback(
    async (input: CreateOrderInput): Promise<Order> => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        const now = new Date().toISOString();
        const order: Order = {
          id: `ord-${uid()}`,
          ...input,
          customer_user_id: input.customer_user_id ?? null,
          notes: input.notes.trim(),
          created_at: now,
          updated_at: now,
        };
        data.orders.unshift(order);
        writeDemoData(data);
        reloadDemo(demoRole);
        return order;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      const result = check(
        await supabase.from("orders").insert(createOrderInputToRow(input)).select("*").single(),
      );
      const order = rowToOrder(result.data as unknown as OrderRow);
      setOrders((prev) => [order, ...prev.filter((entry) => entry.id !== order.id)]);
      setTick((value) => value + 1);
      return order;
    },
    [demoRole, reloadDemo, supabase],
  );

  const updateOrder = useCallback(
    async (id: string, patch: OrderPatch) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        const order = data.orders.find((entry) => entry.id === id);
        if (!order) throw new Error("That order no longer exists.");
        Object.assign(order, patch, { updated_at: new Date().toISOString() });
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      check(await supabase.from("orders").update(orderPatchToRow(patch)).eq("id", id));
      setOrders((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, ...patch, updated_at: new Date().toISOString() } : entry,
        ),
      );
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const deleteOrder = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        data.orders = data.orders.filter((entry) => entry.id !== id);
        data.expenses = data.expenses.map((expense) =>
          expense.linked_order_id === id ? { ...expense, linked_order_id: null } : expense,
        );
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      check(await supabase.from("orders").delete().eq("id", id));
      setOrders((prev) => prev.filter((entry) => entry.id !== id));
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const submitOrderRequest = useCallback(
    async (input: SubmitOrderRequestInput): Promise<Order> => {
      if (mode === "demo") {
        if (input.items.length === 0) throw new Error("Your order is empty.");
        const data = readDemoData();
        const items = input.items.map((requested) => {
          const menuItem = data.menuItems.find((entry) => entry.id === requested.menu_item_id);
          if (!menuItem || menuItem.is_archived) throw new Error("An item in your order is no longer on the menu.");
          if (!menuItem.is_available) throw new Error(`${menuItem.name} is sold out right now. Please remove it to continue.`);
          const variant = menuItem.variants.find((entry) => entry.label === requested.variant_label);
          if (!variant) throw new Error(`${menuItem.name} — that size is not available.`);
          const quantity = Math.max(1, Math.min(100, Math.round(requested.quantity)));
          return {
            menu_item_id: menuItem.id,
            name: menuItem.name,
            variant_label: variant.label,
            quantity,
            unit_price: variant.selling_price,
            unit_cost: variant.base_estimated_cost ?? 0,
          };
        });
        const now = new Date().toISOString();
        const order: Order = {
          id: `ord-${uid()}`,
          order_source: "web_request",
          customer_user_id: demoRole === "customer" ? DEMO_USERS.customer.id : null,
          customer_name: input.customer_name.trim(),
          customer_phone: input.customer_phone.trim(),
          delivery_datetime: input.delivery_datetime,
          status: "pending",
          items_json: items,
          total_price: items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0),
          estimated_cost: items.reduce((sum, item) => sum + item.unit_cost * item.quantity, 0),
          extra_cost: 0,
          notes: input.notes.trim(),
          created_at: now,
          updated_at: now,
        };
        data.orders.unshift(order);
        writeDemoData(data);
        reloadDemo(demoRole);
        return order;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      const result = check(
        await supabase.rpc("submit_order_request", {
          p_customer_name: input.customer_name.trim(),
          p_customer_phone: input.customer_phone.trim(),
          p_delivery_datetime: input.delivery_datetime,
          p_notes: input.notes.trim(),
          p_items: input.items,
        }),
      );
      const order = rowToOrder(result.data as unknown as OrderRow);
      setTick((value) => value + 1);
      return order;
    },
    [demoRole, reloadDemo, supabase],
  );

  const saveIngredient = useCallback(
    async (input: IngredientInput) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        const now = new Date().toISOString();
        if (input.id) {
          const ingredient = data.ingredients.find((entry) => entry.id === input.id);
          if (!ingredient) throw new Error("That ingredient no longer exists.");
          Object.assign(ingredient, {
            name: input.name.trim(),
            quantity_text: input.quantity_text.trim(),
            status: input.status,
            last_cost: input.last_cost,
            updated_at: now,
          });
        } else {
          data.ingredients.push({
            id: uid(),
            name: input.name.trim(),
            quantity_text: input.quantity_text.trim(),
            status: input.status,
            last_cost: input.last_cost,
            updated_at: now,
          });
        }
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      const row = ingredientInputToRow(input);
      if (input.id) {
        const result = check(
          await supabase.from("ingredients").update(row).eq("id", input.id).select("*").single(),
        );
        const saved = rowToIngredient(result.data as unknown as IngredientRow);
        setIngredients((prev) => prev.map((entry) => (entry.id === saved.id ? saved : entry)));
      } else {
        const result = check(await supabase.from("ingredients").insert(row).select("*").single());
        const saved = rowToIngredient(result.data as unknown as IngredientRow);
        setIngredients((prev) => [...prev, saved]);
      }
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const updateIngredientStatus = useCallback(
    async (id: string, status: IngredientStatus) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        const ingredient = data.ingredients.find((entry) => entry.id === id);
        if (!ingredient) throw new Error("That ingredient no longer exists.");
        ingredient.status = status;
        ingredient.updated_at = new Date().toISOString();
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      let prevSnapshot: Ingredient[] | null = null;
      setIngredients((prev) => {
        prevSnapshot = prev;
        return prev.map((entry) =>
          entry.id === id ? { ...entry, status, updated_at: new Date().toISOString() } : entry,
        );
      });
      try {
        check(await supabase.from("ingredients").update({ status }).eq("id", id));
      } catch (err) {
        if (prevSnapshot) setIngredients(prevSnapshot);
        throw err;
      }
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const deleteIngredient = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        data.ingredients = data.ingredients.filter((entry) => entry.id !== id);
        data.expenses = data.expenses.map((expense) =>
          expense.ingredient_id === id ? { ...expense, ingredient_id: null } : expense,
        );
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      check(await supabase.from("ingredients").delete().eq("id", id));
      setIngredients((prev) => prev.filter((entry) => entry.id !== id));
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const saveExpense = useCallback(
    async (input: ExpenseInput) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        const row = expenseInputToRow(input);
        if (input.id) {
          const expense = data.expenses.find((entry) => entry.id === input.id);
          if (!expense) throw new Error("That expense no longer exists.");
          Object.assign(expense, row);
        } else {
          data.expenses.unshift({
            id: uid(),
            ...row,
            created_at: new Date().toISOString(),
          });
        }
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      const row = expenseInputToRow(input);
      if (input.id) {
        const result = check(
          await supabase.from("expenses").update(row).eq("id", input.id).select("*").single(),
        );
        const saved = rowToExpense(result.data as unknown as ExpenseRow);
        setExpenses((prev) => prev.map((entry) => (entry.id === saved.id ? saved : entry)));
      } else {
        const result = check(await supabase.from("expenses").insert(row).select("*").single());
        const saved = rowToExpense(result.data as unknown as ExpenseRow);
        setExpenses((prev) => [saved, ...prev]);
      }
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      if (mode === "demo") {
        if (demoRole !== "admin") throw new Error("Owner access is required.");
        const data = readDemoData();
        data.expenses = data.expenses.filter((entry) => entry.id !== id);
        writeDemoData(data);
        reloadDemo(demoRole);
        return;
      }
      if (!supabase) throw new Error("Supabase is not configured.");
      check(await supabase.from("expenses").delete().eq("id", id));
      setExpenses((prev) => prev.filter((entry) => entry.id !== id));
      setTick((value) => value + 1);
    },
    [demoRole, reloadDemo, supabase],
  );

  const value = useMemo<StoreValue>(
    () => ({
      mode,
      ready,
      authLoading,
      dataError,
      user,
      menu,
      orders,
      ingredients,
      expenses,
      signInDemo,
      signInOwner,
      signInWithGoogle,
      signOut,
      refresh,
      resetDemo,
      saveMenuItem,
      setMenuItemArchived,
      toggleMenuItemAvailability,
      createOrder,
      updateOrder,
      deleteOrder,
      submitOrderRequest,
      saveIngredient,
      updateIngredientStatus,
      deleteIngredient,
      saveExpense,
      deleteExpense,
    }),
    [
      ready,
      authLoading,
      dataError,
      user,
      menu,
      orders,
      ingredients,
      expenses,
      signInDemo,
      signInOwner,
      signInWithGoogle,
      signOut,
      refresh,
      resetDemo,
      saveMenuItem,
      setMenuItemArchived,
      toggleMenuItemAvailability,
      createOrder,
      updateOrder,
      deleteOrder,
      submitOrderRequest,
      saveIngredient,
      updateIngredientStatus,
      deleteIngredient,
      saveExpense,
      deleteExpense,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
