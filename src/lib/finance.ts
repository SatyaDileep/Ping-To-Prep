import {
  addDays,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isWithinInterval,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";
import { isRevenueOrder, orderEstimatedCost } from "./status";
import type { Expense, ExpenseCategory, FinancePeriod, Order } from "./types";

export interface FinanceRange {
  start: Date;
  end: Date;
  label: string;
}

export interface FinanceSummary {
  revenue: number;
  estimatedOrderCosts: number;
  estimatedProfit: number;
  margin: number;
  loggedExpenses: number;
  orderCount: number;
  expenseCount: number;
  averageOrderValue: number;
}

export interface FinanceBucket {
  label: string;
  revenue: number;
  estimatedOrderCosts: number;
  loggedExpenses: number;
}

export const PERIOD_LABELS: Record<FinancePeriod, string> = {
  week: "This week",
  month: "This month",
  thirty_days: "Last 30 days",
};

export function getPeriodRange(period: FinancePeriod, now = new Date()): FinanceRange {
  if (period === "week") {
    const start = startOfWeek(now, { weekStartsOn: 1 });
    const end = endOfWeek(now, { weekStartsOn: 1 });
    return {
      start,
      end,
      label: `${format(start, "d MMM")} – ${format(end, "d MMM")}`,
    };
  }
  if (period === "month") {
    const start = startOfMonth(now);
    const end = endOfMonth(now);
    return {
      start,
      end,
      label: format(start, "MMMM yyyy"),
    };
  }
  const end = endOfDay(now);
  const start = startOfDay(subDays(now, 29));
  return {
    start,
    end,
    label: `${format(start, "d MMM")} – ${format(end, "d MMM")}`,
  };
}

export function expenseDateToDate(expenseDate: string) {
  const [year, month, day] = expenseDate.split("-").map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12, 0, 0, 0);
}

export function revenueOrdersInRange(orders: Order[], range: FinanceRange) {
  return orders.filter((order) => {
    if (!isRevenueOrder(order)) return false;
    const date = new Date(order.delivery_datetime);
    return isWithinInterval(date, { start: range.start, end: range.end });
  });
}

export function expensesInRange(expenses: Expense[], range: FinanceRange) {
  return expenses.filter((expense) =>
    isWithinInterval(expenseDateToDate(expense.expense_date), {
      start: range.start,
      end: range.end,
    }),
  );
}

export function summarizeFinance(orders: Order[], expenses: Expense[], range: FinanceRange): FinanceSummary {
  const revenueOrders = revenueOrdersInRange(orders, range);
  const periodExpenses = expensesInRange(expenses, range);
  const revenue = revenueOrders.reduce((sum, order) => sum + (Number(order.total_price) || 0), 0);
  const estimatedOrderCosts = revenueOrders.reduce(
    (sum, order) => sum + orderEstimatedCost(order),
    0,
  );
  const estimatedProfit = revenue - estimatedOrderCosts;
  const loggedExpenses = periodExpenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  return {
    revenue,
    estimatedOrderCosts,
    estimatedProfit,
    margin: revenue > 0 ? (estimatedProfit / revenue) * 100 : 0,
    loggedExpenses,
    orderCount: revenueOrders.length,
    expenseCount: periodExpenses.length,
    averageOrderValue: revenueOrders.length > 0 ? revenue / revenueOrders.length : 0,
  };
}

export function buildFinanceSeries(
  orders: Order[],
  expenses: Expense[],
  period: FinancePeriod,
  now = new Date(),
): FinanceBucket[] {
  const range = getPeriodRange(period, now);
  const buckets: Array<{ label: string; start: Date; end: Date }> = [];

  if (period === "week") {
    eachDayOfInterval({ start: range.start, end: range.end }).forEach((day) => {
      buckets.push({
        label: format(day, "EEE"),
        start: startOfDay(day),
        end: endOfDay(day),
      });
    });
  } else if (period === "month") {
    let cursor = startOfMonth(now);
    while (cursor <= range.end) {
      const chunkEnd = endOfDay(
        new Date(cursor.getFullYear(), cursor.getMonth(), Math.min(cursor.getDate() + 6, endOfMonth(now).getDate())),
      );
      buckets.push({
        label: `${format(cursor, "d")}–${format(chunkEnd, "d")}`,
        start: startOfDay(cursor),
        end: chunkEnd,
      });
      cursor = addDays(chunkEnd, 1);
    }
  } else {
    const start = startOfDay(subDays(now, 29));
    for (let i = 0; i < 6; i += 1) {
      const bucketStart = startOfDay(addDays(start, i * 5));
      const bucketEnd = endOfDay(addDays(start, i * 5 + 4));
      buckets.push({
        label: `${format(bucketStart, "d MMM")}`,
        start: bucketStart,
        end: bucketEnd,
      });
    }
  }

  return buckets.map((bucket) => {
    const bucketRange: FinanceRange = { start: bucket.start, end: bucket.end, label: bucket.label };
    const summary = summarizeFinance(orders, expenses, bucketRange);
    return {
      label: bucket.label,
      revenue: summary.revenue,
      estimatedOrderCosts: summary.estimatedOrderCosts,
      loggedExpenses: summary.loggedExpenses,
    };
  });
}

export function expenseCategoryTotals(expenses: Expense[]) {
  const categories: ExpenseCategory[] = ["ingredients", "packaging", "delivery", "other"];
  const totals = Object.fromEntries(categories.map((category) => [category, 0])) as Record<
    ExpenseCategory,
    number
  >;
  expenses.forEach((expense) => {
    totals[expense.category] = (totals[expense.category] ?? 0) + (Number(expense.amount) || 0);
  });
  return totals;
}
