import { eq } from "drizzle-orm";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { HttpError, idParam, parseBody, route } from "@/lib/api";
import { customerSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const PUT = route(null, async ({ req, params }) => {
  const id = idParam(params);
  const data = await parseBody(req, customerSchema);
  const [row] = await db.update(customers).set(data).where(eq(customers.id, id)).returning();
  if (!row) throw new HttpError(404, "Pelanggan tidak ditemukan");
  return row;
});

export const DELETE = route(["admin"], async ({ params }) => {
  const id = idParam(params);
  const [c] = await db.select().from(customers).where(eq(customers.id, id));
  if (!c) throw new HttpError(404, "Pelanggan tidak ditemukan");
  if (c.isDefault) throw new HttpError(409, "Pelanggan Umum (default) tidak dapat dihapus");
  await db.delete(customers).where(eq(customers.id, id));
  return { ok: true };
});
