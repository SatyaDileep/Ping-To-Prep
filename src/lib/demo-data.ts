import type {
  DemoData,
  Expense,
  Ingredient,
  MenuItem,
  Order,
  OrderItem,
} from "./types";

function at(dayOffset: number, hour: number, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function line(
  menu_item_id: string,
  name: string,
  variant_label: string,
  quantity: number,
  unit_price: number,
  unit_cost: number,
  notes?: string,
): OrderItem {
  return { menu_item_id, name, variant_label, quantity, unit_price, unit_cost, ...(notes ? { notes } : {}) };
}

function totals(items: OrderItem[], extra = 0) {
  return {
    total_price: items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0),
    estimated_cost: items.reduce((sum, item) => sum + item.unit_cost * item.quantity, 0),
    extra_cost: extra,
  };
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: "6a0f3c11-0001-4a10-9001-000000000001",
    name: "Egg Blondie",
    description:
      "Buttery blondie with white chocolate chunks, chewy centre and crackle top. Assorted flavours — Biscoff, Nutella & Pista — at extra cost.",
    category: "Blondies",
    variant_label: "500 g",
    selling_price: 320,
    base_estimated_cost: 120,
    variants: [{ label: "500 g", selling_price: 320, base_estimated_cost: 120 }],
    is_available: true,
    is_archived: false,
    image_url: "/images/menu/egg-blondie.png",
    sort_order: 1,
    updated_at: hoursAgo(5),
  },
  {
    id: "6a0f3c11-0002-4a10-9001-000000000002",
    name: "Eggless Blondie",
    description:
      "Egg-free version of our buttery blondie — same chewy centre, same crackle top. Assorted flavours at extra cost.",
    category: "Blondies",
    variant_label: "500 g",
    selling_price: 299,
    base_estimated_cost: 115,
    variants: [{ label: "500 g", selling_price: 299, base_estimated_cost: 115 }],
    is_available: true,
    is_archived: false,
    image_url: "/images/menu/eggless-blondie.png",
    sort_order: 2,
    updated_at: hoursAgo(18),
  },
  {
    id: "6a0f3c11-0003-4a10-9001-000000000003",
    name: "Egg Cakey Brownie",
    description:
      "Light, cakey chocolate brownie with a soft crumb — perfect with chai. Assorted flavours at extra cost.",
    category: "Brownies",
    variant_label: "500 g",
    selling_price: 380,
    base_estimated_cost: 140,
    variants: [{ label: "500 g", selling_price: 380, base_estimated_cost: 140 }],
    is_available: true,
    is_archived: false,
    image_url: "/images/menu/egg-cakey-brownie.png",
    sort_order: 3,
    updated_at: hoursAgo(9),
  },
  {
    id: "6a0f3c11-0004-4a10-9001-000000000004",
    name: "Eggless Cakey Brownie",
    description:
      "Egg-free cakey brownie — soft crumb, deep cocoa flavour. Assorted flavours at extra cost.",
    category: "Brownies",
    variant_label: "500 g",
    selling_price: 350,
    base_estimated_cost: 130,
    variants: [{ label: "500 g", selling_price: 350, base_estimated_cost: 130 }],
    is_available: false,
    is_archived: false,
    image_url: "/images/menu/eggless-cakey-brownie.png",
    sort_order: 4,
    updated_at: hoursAgo(28),
  },
  {
    id: "6a0f3c11-0005-4a10-9001-000000000005",
    name: "Eggless Fudgy Brownie",
    description:
      "Dense, fudgy and deeply chocolate — the eggless one everyone reorders. Assorted flavours at extra cost.",
    category: "Brownies",
    variant_label: "500 g",
    selling_price: 380,
    base_estimated_cost: 140,
    variants: [{ label: "500 g", selling_price: 380, base_estimated_cost: 140 }],
    is_available: true,
    is_archived: false,
    image_url: "/images/menu/eggless-fudgy-brownie.png",
    sort_order: 5,
    updated_at: hoursAgo(3),
  },
  {
    id: "6a0f3c11-0006-4a10-9001-000000000006",
    name: "Egg-Based Fudgy Brownie",
    description:
      "The original fudgy brownie — dense, glossy and rich. Assorted flavours at extra cost.",
    category: "Brownies",
    variant_label: "500 g",
    selling_price: 399,
    base_estimated_cost: 145,
    variants: [{ label: "500 g", selling_price: 399, base_estimated_cost: 145 }],
    is_available: true,
    is_archived: false,
    image_url: "/images/menu/egg-fudgy-brownie.png",
    sort_order: 6,
    updated_at: hoursAgo(36),
  },
];

const INGREDIENTS: Ingredient[] = [
  {
    id: "ing-chocolate",
    name: "Dark chocolate compound",
    quantity_text: "2 kg",
    status: "in_stock",
    last_cost: 900,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-flour",
    name: "All-purpose flour",
    quantity_text: "2 kg",
    status: "in_stock",
    last_cost: 120,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-butter",
    name: "Unsalted cultured butter",
    quantity_text: "2 kg",
    status: "in_stock",
    last_cost: 1120,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-cream",
    name: "Whipping cream",
    quantity_text: "2 L",
    status: "in_stock",
    last_cost: 420,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-cheese",
    name: "Cream cheese",
    quantity_text: "2 kg",
    status: "in_stock",
    last_cost: 1240,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-eggs",
    name: "Farm eggs",
    quantity_text: "2 trays",
    status: "in_stock",
    last_cost: 420,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-boxes",
    name: "Cake & brownie boxes",
    quantity_text: "2 packs",
    status: "in_stock",
    last_cost: 350,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-almond",
    name: "Almond flour",
    quantity_text: "2 kg",
    status: "in_stock",
    last_cost: 1920,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-cocoa",
    name: "Dutch cocoa powder",
    quantity_text: "2 kg",
    status: "in_stock",
    last_cost: 1280,
    updated_at: hoursAgo(2),
  },
  {
    id: "ing-vanilla",
    name: "Vanilla bean paste",
    quantity_text: "200 ml",
    status: "in_stock",
    last_cost: 680,
    updated_at: hoursAgo(2),
  },
];

export function createDemoData(): DemoData {
  const orders: Order[] = [];

  const expenses: Expense[] = [
    {
      id: "exp-init-1",
      title: "Dark chocolate compound — 2 kg",
      category: "ingredients",
      amount: 900,
      expense_date: daysAgo(0),
      linked_order_id: null,
      ingredient_id: "ing-chocolate",
      notes: "Initial stock purchase, ready for orders.",
      created_at: hoursAgo(2),
    },
    {
      id: "exp-init-2",
      title: "All-purpose flour — 2 kg",
      category: "ingredients",
      amount: 120,
      expense_date: daysAgo(0),
      linked_order_id: null,
      ingredient_id: "ing-flour",
      notes: "Initial stock purchase.",
      created_at: hoursAgo(2),
    },
    {
      id: "exp-init-3",
      title: "Unsalted cultured butter — 2 kg",
      category: "ingredients",
      amount: 1120,
      expense_date: daysAgo(0),
      linked_order_id: null,
      ingredient_id: "ing-butter",
      notes: "Initial stock purchase.",
      created_at: hoursAgo(2),
    },
    {
      id: "exp-init-4",
      title: "Dutch cocoa powder — 2 kg",
      category: "ingredients",
      amount: 1280,
      expense_date: daysAgo(0),
      linked_order_id: null,
      ingredient_id: "ing-cocoa",
      notes: "Initial stock purchase.",
      created_at: hoursAgo(2),
    },
    {
      id: "exp-init-5",
      title: "Almond flour — 2 kg",
      category: "ingredients",
      amount: 1920,
      expense_date: daysAgo(0),
      linked_order_id: null,
      ingredient_id: "ing-almond",
      notes: "Initial stock purchase.",
      created_at: hoursAgo(2),
    },
    {
      id: "exp-init-6",
      title: "Cream cheese — 2 kg & whipping cream — 2 L",
      category: "ingredients",
      amount: 1660,
      expense_date: daysAgo(0),
      linked_order_id: null,
      ingredient_id: "ing-cheese",
      notes: "Initial chilled stock.",
      created_at: hoursAgo(2),
    },
    {
      id: "exp-init-7",
      title: "Farm eggs — 2 trays & vanilla paste",
      category: "ingredients",
      amount: 1100,
      expense_date: daysAgo(0),
      linked_order_id: null,
      ingredient_id: "ing-eggs",
      notes: "Initial baking prep stock.",
      created_at: hoursAgo(2),
    },
    {
      id: "exp-init-8",
      title: "Cake & brownie boxes — 2 packs",
      category: "packaging",
      amount: 350,
      expense_date: daysAgo(0),
      linked_order_id: null,
      ingredient_id: "ing-boxes",
      notes: "Ready for packing first orders.",
      created_at: hoursAgo(2),
    },
  ];

  return {
    menuItems: MENU_ITEMS.map((item) => ({
      ...item,
      variants: item.variants.map((variant) => ({ ...variant })),
    })),
    orders,
    ingredients: INGREDIENTS,
    expenses,
  };
}
