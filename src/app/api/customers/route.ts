import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, transactions } from "@/db/schema";
import { parseBody, route } from "@/lib/api";
import { customerSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

// Pelanggan dapat dikelola oleh Admin maupun Kasir
export const GET = route(null, async () => {
  return db
    .select({
      id: customers.id,
      name: customers.name,
      phone: customers.phone,
      address: customers.address,
      isDefault: customers.isDefault,
      txCount: sql<number>`count(${transactions.id})::int`,
      totalSpent: sql<number>`coalesce(sum(${transactions.total}), 0)::float8`,
    })
    .from(customers)
    .leftJoin(transactions, eq(transactions.customerId, customers.id))
    .groupBy(customers.id)
    .orderBy(sql`${customers.isDefault} desc`, customers.name);
});

export const POST = route(null, async ({ req }) => {
  const data = await parseBody(req, customerSchema);
  const [row] = await db.insert(customers).values(data).returning();
  return row;
});
