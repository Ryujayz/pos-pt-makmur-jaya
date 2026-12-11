import { db } from "@/db";
import { categories, products, stockLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { parseBody, route } from "@/lib/api";
import { productSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route(null, async ({ user }) => {
  const rows = await db
    .select({
      id: products.id,
      sku: products.sku,
      name: products.name,
      categoryId: products.categoryId,
      categoryName: categories.name,
      unit: products.unit,
      buyPrice: products.buyPrice,
      sellPrice: products.sellPrice,
      stock: products.stock,
      minStock: products.minStock,
      isActive: products.isActive,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .orderBy(products.name);
  // Harga beli hanya untuk admin
  return user.role === "admin" ? rows : rows.map((r) => ({ ...r, buyPrice: 0 }));
});

export const POST = route(["admin"], async ({ req, user }) => {
  const data = await parseBody(req, productSchema);
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(products).values(data).returning();
    if (row.stock > 0) {
      await tx.insert(stockLogs).values({
        productId: row.id,
        type: "masuk",
        qty: row.stock,
        stockBefore: 0,
        stockAfter: row.stock,
        note: "Stok awal",
        userId: user.id,
      });
    }
    return row;
  });
});
