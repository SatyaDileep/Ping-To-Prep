import { EXPENSE_CATEGORY_META, ORDER_STATUS_META, SOURCE_META } from "./status";
import type { Expense, Order } from "./types";

function csvCell(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function ordersToCsv(orders: Order[]) {
  const header = [
    "Order ID",
    "Created",
    "Delivery",
    "Customer",
    "Phone",
    "Source",
    "Status",
    "Items",
    "Total price",
    "Estimated cost",
    "Extra cost",
    "Estimated profit",
    "Notes",
  ];
  const rows = orders.map((order) => {
    const items = order.items_json
      .map((item) => `${item.name} (${item.variant_label}) x${item.quantity} @ ${item.unit_price}`)
      .join("; ");
    const profit =
      order.total_price - (Number(order.estimated_cost) || 0) - (Number(order.extra_cost) || 0);
    return [
      order.id,
      order.created_at,
      order.delivery_datetime,
      order.customer_name,
      order.customer_phone,
      SOURCE_META[order.order_source].label,
      ORDER_STATUS_META[order.status].label,
      items,
      order.total_price,
      order.estimated_cost,
      order.extra_cost,
      profit,
      order.notes,
    ];
  });
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function expensesToCsv(expenses: Expense[]) {
  const header = ["Expense ID", "Date", "Title", "Category", "Amount", "Linked order", "Notes"];
  const rows = expenses.map((expense) => [
    expense.id,
    expense.expense_date,
    expense.title,
    EXPENSE_CATEGORY_META[expense.category].label,
    expense.amount,
    expense.linked_order_id ?? "",
    expense.notes,
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
