import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, transactions, users } from "@/db/schema";
import { parseBody, route } from "@/lib/api";
import { createTransaction } from "@/lib/services/checkout";
import { allOf, txConditions } from "@/lib/services/filters";
import { getReceipt } from "@/lib/services/receipt";
import { checkoutSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

// Riwayat transaksi: Admin melihat semua, Kasir hanya transaksinya sendiri.
export const GET = route(null, async ({ req, user }) => {
  const sp = new URL(req.url).searchParams;
  const conds = txConditions(sp, { forceUserId: user.role === "kasir" ? user.id : undefined });
  const q = sp.get("q")?.trim();
  if (q) {
    const like = `%${q.replace(/[%_]/g, "\\$&")}%`;
    const cond = or(ilike(transactions.invoiceNo, like), ilike(customers.name, like));
    if (cond) conds.push(cond);
  }
  const where = allOf(conds);
  const pageSize = 10;
  const page = Math.max(1, Number(sp.get("page")) || 1);

  const [agg] = await db
    .select({
      count: sql<number>`count(*)::int`,
      sum: sql<number>`coalesce(sum(${transactions.total}), 0)::float8`,
    })
    .from(transactions)
    .innerJoin(users, eq(users.id, transactions.userId))
    .leftJoin(customers, eq(customers.id, transactions.customerId))
    .where(where);

  const rows = await db
    .select({
      id: transactions.id,
      invoiceNo: transactions.invoiceNo,
      createdAt: transactions.createdAt,
      cashier: users.name,
      customer: customers.name,
      paymentMethod: transactions.paymentMethod,
      total: transactions.total,
    })
    .from(transactions)
    .innerJoin(users, eq(users.id, transactions.userId))
    .leftJoin(customers, eq(customers.id, transactions.customerId))
    .where(where)
    .orderBy(desc(transactions.createdAt), desc(transactions.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { rows, count: agg.count, sum: agg.sum, page, pageSize };
});

// Simpan transaksi (stok berkurang otomatis & atomik)
export const POST = route(null, async ({ req, user }) => {
  const data = await parseBody(req, checkoutSchema);
  const id = await createTransaction(user.id, data);
  return getReceipt(id);
});
