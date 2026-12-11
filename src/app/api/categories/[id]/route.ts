import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { HttpError, idParam, parseBody, route } from "@/lib/api";
import { categorySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const PUT = route(["admin"], async ({ req, params }) => {
  const id = idParam(params);
  const data = await parseBody(req, categorySchema);
  const [row] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
  if (!row) throw new HttpError(404, "Kategori tidak ditemukan");
  return row;
});

export const DELETE = route(["admin"], async ({ params }) => {
  const id = idParam(params);
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.categoryId, id));
  if (n > 0) {
    throw new HttpError(409, `Kategori masih dipakai oleh ${n} produk. Pindahkan produknya terlebih dahulu.`);
  }
  const deleted = await db.delete(categories).where(eq(categories.id, id)).returning();
  if (deleted.length === 0) throw new HttpError(404, "Kategori tidak ditemukan");
  return { ok: true };
});
