import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { parseBody, route } from "@/lib/api";
import { userCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

const publicCols = {
  id: users.id,
  name: users.name,
  username: users.username,
  role: users.role,
  isActive: users.isActive,
};

export const GET = route(["admin"], async () => {
  return db.select(publicCols).from(users).orderBy(users.name);
});

export const POST = route(["admin"], async ({ req }) => {
  const { password, ...data } = await parseBody(req, userCreateSchema);
  const [row] = await db
    .insert(users)
    .values({ ...data, passwordHash: hashPassword(password) })
    .returning(publicCols);
  return row;
});
