import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactionItems, transactions, users } from "@/db/schema";
import { route } from "@/lib/api";
import { allOf, txConditions } from "@/lib/services/filters";

export const dynamic = "force-dynamic";

export const GET = route(["admin"], async ({ req }) => {
  const sp = new URL(req.url).searchParams;
  const where = allOf(txConditions(sp));

  const [tx] = await db
    .select({
      count: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${transactions.total}), 0)::float8`,
      discount: sql<number>`coalesce(sum(${transactions.discount}), 0)::float8`,
    })
    .from(transactions)
    .where(where);

  const [items] = await db
    .select({
      qty: sql<number>`coalesce(sum(${transactionItems.qty}), 0)::int`,
      gross: sql<number>`coalesce(sum((${transactionItems.price} - ${transactionItems.buyPrice}) * ${transactionItems.qty}), 0)::float8`,
    })
    .from(transactionItems)
    .innerJoin(transactions, eq(transactions.id, transactionItems.transactionId))
    .where(where);

  const dayExpr = sql<string>`to_char(${transactions.createdAt} at time zone 'Asia/Jakarta', 'YYYY-MM-DD')`;
  const daily = await db
    .select({
      date: dayExpr,
      count: sql<number>`count(*)::int`,
      revenue: sql<number>`sum(${transactions.total})::float8`,
    })
    .from(transactions)
    .where(where)
    .groupBy(dayExpr)
    .orderBy(desc(dayExpr));

  const topProducts = await db
    .select({
      name: transactionItems.name,
      unit: transactionItems.unit,
      qty: sql<number>`sum(${transactionItems.qty})::int`,
      revenue: sql<number>`sum(${transactionItems.subtotal})::float8`,
    })
    .from(transactionItems)
    .innerJoin(transactions, eq(transactions.id, transactionItems.transactionId))
    .where(where)
    .groupBy(transactionItems.productId, transactionItems.name, transactionItems.unit)
    .orderBy(desc(sql`sum(${transactionItems.qty})`))
    .limit(10);

  const byCashier = await db
    .select({
      name: users.name,
      count: sql<number>`count(*)::int`,
      revenue: sql<number>`sum(${transactions.total})::float8`,
    })
    .from(transactions)
    .innerJoin(users, eq(users.id, transactions.userId))
    .where(where)
    .groupBy(users.id, users.name)
    .orderBy(desc(sql`sum(${transactions.total})`));

  return {
    summary: {
      count: tx.count,
      revenue: tx.revenue,
      discount: tx.discount,
      itemsSold: items.qty,
      profit: items.gross - tx.discount,
      average: tx.count ? Math.round(tx.revenue / tx.count) : 0,
    },
    daily,
    topProducts,
    byCashier,
  };
});
