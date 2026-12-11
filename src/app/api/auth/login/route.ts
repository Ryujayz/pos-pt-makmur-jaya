import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { errorResponse, HttpError, parseBody } from "@/lib/api";
import { startSession, verifyPassword } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { loginSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureSeed();
    const { username, password } = await parseBody(req, loginSchema);
    const [u] = await db
      .select()
      .from(users)
      .where(eq(sql`lower(${users.username})`, username.toLowerCase()))
      .limit(1);
    if (!u || !verifyPassword(password, u.passwordHash)) {
      throw new HttpError(401, "Username atau password salah");
    }
    if (!u.isActive) throw new HttpError(403, "Akun Anda dinonaktifkan. Hubungi admin.");
    await startSession(u.id);
    return Response.json({ id: u.id, name: u.name, role: u.role });
  } catch (e) {
    return errorResponse(e);
  }
}
