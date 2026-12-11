import { and, desc, eq, gte, lt, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, customers, products, transactions, users } from "@/db/schema";
import { route } from "@/lib/api";
import { addDays, startOfDayWIB, todayWIB } from "@/lib/format";

export const dynamic = "force-dynamic";

export const GET = route(null, async ({ user }) => {
  const today = todayWIB();
  const todayStart = startOfDayWIB(today);
  const tomorrowStart = startOfDayWIB(addDays(today, 1));
  const yesterdayStart = startOfDayWIB(addDays(today, -1));
  const own = user.role === "kasir" ? eq(transactions.userId, user.id) : undefined;

  const sumFor = async (from: Date, to: Date) => {
    const [r] = await db
      .select({
        count: sql<number>`count(*)::int`,
        sum: sql<number>`coalesce(sum(${transactions.total}), 0)::float8`,
      })
      .from(transactions)
      .where(and(gte(transactions.createdAt, from), lt(transactions.createdAt, to), own));
    return r;
  };

  const [todayAgg, yesterdayAgg] = await Promise.all([
    sumFor(todayStart, tomorrowStart),
    sumFor(yesterdayStart, todayStart),
  ]);

  const [{ productCount }] = await db
    .select({ productCount: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.isActive, true));
  const [{ categoryCount }] = await db
    .select({ categoryCount: sql<number>`count(*)::int` })
    .from(categories);
  const lowCond = and(eq(products.isActive, true), lte(products.stock, products.minStock));
  const [{ lowCount }] = await db
    .select({ lowCount: sql<number>`count(*)::int` })
    .from(products)
    .where(lowCond);

  const lowStock = await db
    .select({
      id: products.id,
      sku: products.sku,
      name: products.name,
      stock: products.stock,
      unit: products.unit,
    })
    .from(products)
    .where(lowCond)
    .orderBy(products.stock, products.name)
    .limit(8);

  const recent = await db
    .select({
      id: transactions.id,
      invoiceNo: transactions.invoiceNo,
      createdAt: transactions.createdAt,
      cashier: users.name,
      customer: customers.name,
      total: transactions.total,
    })
    .from(transactions)
    .innerJoin(users, eq(users.id, transactions.userId))
    .leftJoin(customers, eq(customers.id, transactions.customerId))
    .where(own)
    .orderBy(desc(transactions.createdAt), desc(transactions.id))
    .limit(5);

  const growth =
    yesterdayAgg.sum > 0
      ? ((todayAgg.sum - yesterdayAgg.sum) / yesterdayAgg.sum) * 100
      : null;

  return {
    todaySales: todayAgg.sum,
    todayCount: todayAgg.count,
    average: todayAgg.count ? Math.round(todayAgg.sum / todayAgg.count) : 0,
    growth,
    productCount,
    categoryCount,
    lowCount,
    lowStock,
    recent,
  };
});
