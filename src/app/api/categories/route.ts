import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { parseBody, route } from "@/lib/api";
import { categorySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route(null, async () => {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      description: categories.description,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(categories.name);
});

export const POST = route(["admin"], async ({ req }) => {
  const data = await parseBody(req, categorySchema);
  const [row] = await db.insert(categories).values(data).returning();
  return row;
});
