import { db } from "@/db";
import { sql } from "drizzle-orm";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
  try {
    await ensureSeed();
  } catch (e) {
    console.error("Seed gagal", e);
  }
  return Response.json({ ok: true });
}
