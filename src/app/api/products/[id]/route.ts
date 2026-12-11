import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { HttpError, idParam, parseBody, route } from "@/lib/api";
import { productSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

// Stok tidak diubah lewat endpoint ini; gunakan Manajemen Stok agar tercatat di log.
export const PUT = route(["admin"], async ({ req, params }) => {
  const id = idParam(params);
  const { stock: _stock, ...data } = await parseBody(req, productSchema);
  void _stock;
  const [row] = await db.update(products).set(data).where(eq(products.id, id)).returning();
  if (!row) throw new HttpError(404, "Produk tidak ditemukan");
  return row;
});

export const DELETE = route(["admin"], async ({ params }) => {
  const id = idParam(params);
  const deleted = await db.delete(products).where(eq(products.id, id)).returning();
  if (deleted.length === 0) throw new HttpError(404, "Produk tidak ditemukan");
  return { ok: true };
});
