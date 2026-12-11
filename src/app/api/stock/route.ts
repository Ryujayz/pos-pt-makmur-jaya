import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, stockLogs, users } from "@/db/schema";
import { HttpError, parseBody, route } from "@/lib/api";
import { stockSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route(["admin"], async ({ req }) => {
  const type = new URL(req.url).searchParams.get("type");
  const where =
    type === "masuk" || type === "keluar" || type === "penyesuaian"
      ? eq(stockLogs.type, type)
      : undefined;
  return db
    .select({
      id: stockLogs.id,
      createdAt: stockLogs.createdAt,
      productName: products.name,
      sku: products.sku,
      unit: products.unit,
      type: stockLogs.type,
      qty: stockLogs.qty,
      stockBefore: stockLogs.stockBefore,
      stockAfter: stockLogs.stockAfter,
      note: stockLogs.note,
      userName: users.name,
    })
    .from(stockLogs)
    .innerJoin(products, eq(products.id, stockLogs.productId))
    .leftJoin(users, eq(users.id, stockLogs.userId))
    .where(where)
    .orderBy(desc(stockLogs.createdAt), desc(stockLogs.id))
    .limit(100);
});

// Restock (masuk) dan penyesuaian stok (+/-) secara atomik, dengan log.
export const POST = route(["admin"], async ({ req, user }) => {
  const data = await parseBody(req, stockSchema);
  return db.transaction(async (tx) => {
    const [p] = await tx
      .select()
      .from(products)
      .where(eq(products.id, data.productId))
      .for("update");
    if (!p) throw new HttpError(404, "Produk tidak ditemukan");
    const after = p.stock + data.qty;
    if (after < 0) {
      throw new HttpError(400, `Stok tidak boleh negatif (stok saat ini ${p.stock} ${p.unit})`);
    }
    await tx
      .update(products)
      .set({ stock: sql`${products.stock} + ${data.qty}` })
      .where(eq(products.id, p.id));
    await tx.insert(stockLogs).values({
      productId: p.id,
      type: data.type,
      qty: data.qty,
      stockBefore: p.stock,
      stockAfter: after,
      note: data.note || (data.type === "masuk" ? "Restock barang" : "Penyesuaian stok"),
      userId: user.id,
    });
    return { productId: p.id, stockBefore: p.stock, stockAfter: after };
  });
});
