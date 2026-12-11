import { eq } from "drizzle-orm";
import { db } from "@/db";
import { storeSettings } from "@/db/schema";
import { parseBody, route } from "@/lib/api";
import { getStoreSettings } from "@/lib/services/store";
import { settingsSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const GET = route(null, async () => getStoreSettings());

export const PUT = route(["admin"], async ({ req }) => {
  const data = await parseBody(req, settingsSchema);
  const current = await getStoreSettings();
  if (current.id) {
    await db.update(storeSettings).set(data).where(eq(storeSettings.id, current.id));
  } else {
    await db.insert(storeSettings).values(data);
  }
  return getStoreSettings();
});
