import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "kasir"] }).notNull().default("kasir"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull().default(""),
  createdAt: createdAt(),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    unit: text("unit").notNull().default("pcs"),
    buyPrice: integer("buy_price").notNull().default(0),
    sellPrice: integer("sell_price").notNull().default(0),
    stock: integer("stock").notNull().default(0),
    minStock: integer("min_stock").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("products_category_idx").on(t.categoryId)],
);

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  address: text("address").notNull().default(""),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: createdAt(),
});

export const transactions = pgTable(
  "transactions",
  {
    id: serial("id").primaryKey(),
    invoiceNo: text("invoice_no").notNull().unique(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    customerId: integer("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull().default(0),
    total: integer("total").notNull(),
    paid: integer("paid").notNull(),
    changeAmount: integer("change_amount").notNull().default(0),
    paymentMethod: text("payment_method").notNull().default("tunai"),
    createdAt: createdAt(),
  },
  (t) => [
    index("transactions_created_idx").on(t.createdAt),
    index("transactions_user_idx").on(t.userId),
  ],
);

export const transactionItems = pgTable(
  "transaction_items",
  {
    id: serial("id").primaryKey(),
    transactionId: integer("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    sku: text("sku").notNull(),
    name: text("name").notNull(),
    unit: text("unit").notNull(),
    price: integer("price").notNull(),
    buyPrice: integer("buy_price").notNull().default(0),
    qty: integer("qty").notNull(),
    subtotal: integer("subtotal").notNull(),
  },
  (t) => [index("transaction_items_tx_idx").on(t.transactionId)],
);

export const stockLogs = pgTable(
  "stock_logs",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["masuk", "keluar", "penyesuaian"] }).notNull(),
    qty: integer("qty").notNull(),
    stockBefore: integer("stock_before").notNull(),
    stockAfter: integer("stock_after").notNull(),
    note: text("note").notNull().default(""),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (t) => [index("stock_logs_created_idx").on(t.createdAt)],
);

export const storeSettings = pgTable("store_settings", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  footerNote: text("footer_note").notNull().default(""),
});
