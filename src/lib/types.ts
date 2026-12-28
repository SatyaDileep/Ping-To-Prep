export type Role = "admin" | "customer";

export type OrderStatus =
  | "pending"
  | "approved"
  | "in_progress"
  | "dispatched"
  | "completed"
  | "rejected"
  | "cancelled";

export type OrderSource = "voice" | "whatsapp_ocr" | "manual" | "web_request";

export type IngredientStatus = "in_stock" | "low" | "out";

export type ExpenseCategory = "ingredients" | "packaging" | "delivery" | "other";

export type FinancePeriod = "week" | "month" | "thirty_days";

export interface MenuVariant {
  label: string;
  selling_price: number;
  /** Admin-only. Stripped from every public payload by the database view. */
  base_estimated_cost?: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  variant_label: string;
  selling_price: number;
  /** Admin-only. Undefined for public/customer payloads. */
  base_estimated_cost?: number;
  variants: MenuVariant[];
  is_available: boolean;
  is_archived?: boolean;
  image_url: string | null;
  sort_order?: number;
  updated_at: string;
}

export interface MenuItemInput {
  id?: string;
  name: string;
  description: string;
  category: string;
  variants: Array<{
    label: string;
    selling_price: number;
    base_estimated_cost: number;
  }>;
  image_url: string | null;
  is_available: boolean;
  is_archived?: boolean;
  sort_order?: number;
}

export interface OrderItem {
  menu_item_id: string | null;
  name: string;
  variant_label: string;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  notes?: string;
}

export interface Order {
  id: string;
  order_source: OrderSource;
  customer_user_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_datetime: string;
  status: OrderStatus;
  items_json: OrderItem[];
  total_price: number;
  estimated_cost: number;
  extra_cost: number;
  notes: string;
  created_at: string;
  updated_at?: string;
}

export interface CreateOrderInput {
  order_source: OrderSource;
  customer_user_id?: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_datetime: string;
  status: "pending" | "approved";
  items_json: OrderItem[];
  total_price: number;
  estimated_cost: number;
  extra_cost: number;
  notes: string;
}

export interface OrderPatch {
  customer_name?: string;
  customer_phone?: string;
  delivery_datetime?: string;
  status?: OrderStatus;
  notes?: string;
  extra_cost?: number;
  total_price?: number;
}

export interface SubmitOrderItemInput {
  menu_item_id: string;
  variant_label: string;
  quantity: number;
}

export interface SubmitOrderRequestInput {
  customer_name: string;
  customer_phone: string;
  delivery_datetime: string;
  notes: string;
  items: SubmitOrderItemInput[];
}

export interface Ingredient {
  id: string;
  name: string;
  quantity_text: string;
  status: IngredientStatus;
  last_cost: number;
  updated_at: string;
}

export interface IngredientInput {
  id?: string;
  name: string;
  quantity_text: string;
  status: IngredientStatus;
  last_cost: number;
}

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  expense_date: string;
  linked_order_id: string | null;
  ingredient_id: string | null;
  notes: string;
  created_at: string;
}

export interface ExpenseInput {
  id?: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  expense_date: string;
  linked_order_id?: string | null;
  ingredient_id?: string | null;
  notes?: string;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar_url?: string | null;
}

export interface ParsedOrderItem {
  item_name: string;
  quantity_or_weight: string;
  quantity: number;
  notes?: string | null;
}

export interface ParsedOrder {
  customer_name: string | null;
  phone: string | null;
  items: ParsedOrderItem[];
  delivery_date: string | null;
  delivery_time: string | null;
  custom_notes: string | null;
  quoted_price: number | null;
  confidence: "high" | "medium" | "low";
  is_lead?: boolean;
  transcript?: string | null;
}

export interface DemoData {
  menuItems: MenuItem[];
  orders: Order[];
  ingredients: Ingredient[];
  expenses: Expense[];
}
