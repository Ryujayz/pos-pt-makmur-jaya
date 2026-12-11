import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { HttpError, idParam, parseBody, route } from "@/lib/api";
import { userUpdateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

async function otherActiveAdmins(excludeId: number): Promise<number> {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(and(eq(users.role, "admin"), eq(users.isActive, true), ne(users.id, excludeId)));
  return n;
}

export const PUT = route(["admin"], async ({ req, params, user }) => {
  const id = idParam(params);
  const { password, ...data } = await parseBody(req, userUpdateSchema);

  const [current] = await db.select().from(users).where(eq(users.id, id));
  if (!current) throw new HttpError(404, "Pengguna tidak ditemukan");

  if (id === user.id && (!data.isActive || data.role !== "admin")) {
    throw new HttpError(400, "Anda tidak dapat menonaktifkan akun atau menurunkan peran Anda sendiri");
  }
  if (
    current.role === "admin" &&
    (data.role !== "admin" || !data.isActive) &&
    (await otherActiveAdmins(id)) === 0
  ) {
    throw new HttpError(400, "Harus tersisa minimal satu Admin aktif");
  }

  const [row] = await db
    .update(users)
    .set({ ...data, ...(password ? { passwordHash: hashPassword(password) } : {}) })
    .where(eq(users.id, id))
    .returning({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
      isActive: users.isActive,
    });
  return row;
});

export const DELETE = route(["admin"], async ({ params, user }) => {
  const id = idParam(params);
  if (id === user.id) throw new HttpError(400, "Anda tidak dapat menghapus akun Anda sendiri");
  const [current] = await db.select().from(users).where(eq(users.id, id));
  if (!current) throw new HttpError(404, "Pengguna tidak ditemukan");
  if (current.role === "admin" && (await otherActiveAdmins(id)) === 0) {
    throw new HttpError(400, "Harus tersisa minimal satu Admin aktif");
  }
  await db.delete(users).where(eq(users.id, id));
  return { ok: true };
});
