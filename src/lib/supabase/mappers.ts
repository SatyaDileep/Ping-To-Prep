import type {
  CreateOrderInput,
  Expense,
  ExpenseInput,
  Ingredient,
  IngredientInput,
  MenuItem,
  MenuItemInput,
  Order,
  OrderItem,
  OrderPatch,
} from "../types";

export interface MenuRow {
  id: string;
  name: string;
  description: string | null;
  category: string;
  variant_label: string | null;
  selling_price: number | string | null;
  base_estimated_cost?: number | string | null;
  variants?: unknown;
  is_available: boolean;
  is_archived?: boolean;
  image_url: string | null;
  sort_order?: number | null;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  order_source: Order["order_source"];
  customer_user_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_datetime: string;
  status: Order["status"];
  items_json: unknown;
  total_price: number | string | null;
  estimated_cost: number | string | null;
  extra_cost: number | string | null;
  notes: string | null;
  created_at: string;
  updated_at?: string;
}

export interface IngredientRow {
  id: string;
  name: string;
  quantity_text: string;
  status: Ingredient["status"];
  last_cost: number | string | null;
  updated_at: string;
}

export interface ExpenseRow {
  id: string;
  title: string;
  category: Expense["category"];
  amount: number | string | null;
  expense_date: string;
  linked_order_id: string | null;
  ingredient_id: string | null;
  notes: string | null;
  created_at: string;
}

function num(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function normalizeOrderItems(value: unknown): OrderItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      menu_item_id: typeof item.menu_item_id === "string" ? item.menu_item_id : null,
      name: String(item.name ?? "Item"),
      variant_label: String(item.variant_label ?? "Standard"),
      quantity: Math.max(1, Math.round(num(item.quantity, 1))),
      unit_price: num(item.unit_price, 0),
      unit_cost: num(item.unit_cost, 0),
      ...(typeof item.notes === "string" && item.notes.length > 0 ? { notes: item.notes } : {}),
    }));
}

/**
 * Maps a database row to a MenuItem. When includeCosts is false (public/customer
 * payloads), cost fields are omitted defensively even though the public view
 * already strips them.
 */
export function rowToMenuItem(row: MenuRow, includeCosts: boolean): MenuItem {
  const rawVariants = Array.isArray(row.variants) ? row.variants : [];
  const variants = rawVariants
    .filter((variant): variant is Record<string, unknown> => Boolean(variant) && typeof variant === "object")
    .map((variant) => ({
      label: String(variant.label ?? "Standard"),
      selling_price: num(variant.selling_price, 0),
      ...(includeCosts ? { base_estimated_cost: num(variant.base_estimated_cost, 0) } : {}),
    }))
    .filter((variant) => variant.label.length > 0);

  const fallbackVariant = {
    label: row.variant_label || "Standard",
    selling_price: num(row.selling_price, 0),
    ...(includeCosts ? { base_estimated_cost: num(row.base_estimated_cost, 0) } : {}),
  };

  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    category: row.category,
    variant_label: row.variant_label || fallbackVariant.label,
    selling_price: num(row.selling_price, 0),
    ...(includeCosts ? { base_estimated_cost: num(row.base_estimated_cost, 0) } : {}),
    variants: variants.length > 0 ? variants : [fallbackVariant],
    is_available: Boolean(row.is_available),
    ...(row.is_archived !== undefined ? { is_archived: Boolean(row.is_archived) } : {}),
    image_url: row.image_url,
    ...(row.sort_order !== undefined && row.sort_order !== null ? { sort_order: row.sort_order } : {}),
    updated_at: row.updated_at,
  };
}

export function menuInputToRow(input: MenuItemInput) {
  const primary = input.variants[0];
  return {
    name: input.name.trim(),
    description: input.description.trim(),
    category: input.category.trim(),
    variant_label: primary.label.trim(),
    selling_price: primary.selling_price,
    base_estimated_cost: primary.base_estimated_cost,
    variants: input.variants.map((variant) => ({
      label: variant.label.trim(),
      selling_price: variant.selling_price,
      base_estimated_cost: variant.base_estimated_cost,
    })),
    image_url: input.image_url || null,
    is_available: input.is_available,
    ...(input.is_archived !== undefined ? { is_archived: input.is_archived } : {}),
    ...(input.sort_order !== undefined ? { sort_order: input.sort_order } : {}),
  };
}

export function rowToOrder(row: OrderRow): Order {
  return {
    id: row.id,
    order_source: row.order_source,
    customer_user_id: row.customer_user_id,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    delivery_datetime: row.delivery_datetime,
    status: row.status,
    items_json: normalizeOrderItems(row.items_json),
    total_price: num(row.total_price, 0),
    estimated_cost: num(row.estimated_cost, 0),
    extra_cost: num(row.extra_cost, 0),
    notes: row.notes ?? "",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function createOrderInputToRow(input: CreateOrderInput) {
  return {
    order_source: input.order_source,
    customer_user_id: input.customer_user_id ?? null,
    customer_name: input.customer_name.trim(),
    customer_phone: input.customer_phone.trim(),
    delivery_datetime: input.delivery_datetime,
    status: input.status,
    items_json: input.items_json,
    total_price: input.total_price,
    estimated_cost: input.estimated_cost,
    extra_cost: input.extra_cost,
    notes: input.notes.trim(),
  };
}

export function orderPatchToRow(patch: OrderPatch) {
  const row: Record<string, unknown> = {};
  if (patch.customer_name !== undefined) row.customer_name = patch.customer_name.trim();
  if (patch.customer_phone !== undefined) row.customer_phone = patch.customer_phone.trim();
  if (patch.delivery_datetime !== undefined) row.delivery_datetime = patch.delivery_datetime;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.notes !== undefined) row.notes = patch.notes.trim();
  if (patch.extra_cost !== undefined) row.extra_cost = patch.extra_cost;
  if (patch.total_price !== undefined) row.total_price = patch.total_price;
  return row;
}

export function rowToIngredient(row: IngredientRow): Ingredient {
  return {
    id: row.id,
    name: row.name,
    quantity_text: row.quantity_text,
    status: row.status,
    last_cost: num(row.last_cost, 0),
    updated_at: row.updated_at,
  };
}

export function ingredientInputToRow(input: IngredientInput) {
  return {
    name: input.name.trim(),
    quantity_text: input.quantity_text.trim(),
    status: input.status,
    last_cost: input.last_cost,
  };
}

export function rowToExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    amount: num(row.amount, 0),
    expense_date: row.expense_date,
    linked_order_id: row.linked_order_id,
    ingredient_id: row.ingredient_id,
    notes: row.notes ?? "",
    created_at: row.created_at,
  };
}

export function expenseInputToRow(input: ExpenseInput) {
  return {
    title: input.title.trim(),
    category: input.category,
    amount: input.amount,
    expense_date: input.expense_date,
    linked_order_id: input.linked_order_id || null,
    ingredient_id: input.ingredient_id || null,
    notes: input.notes?.trim() ?? "",
  };
}
