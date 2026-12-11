import { db } from "@/db";
import { storeSettings } from "@/db/schema";
import type { StoreInfo } from "@/lib/types";

const DEFAULT_STORE: StoreInfo = {
  name: "PT. MAKMUR JAYA",
  address: "",
  phone: "",
  footerNote: "Terima kasih telah berbelanja.",
};

export async function getStoreSettings(): Promise<StoreInfo & { id?: number }> {
  try {
    const [row] = await db.select().from(storeSettings).limit(1);
    if (!row) return DEFAULT_STORE;
    return {
      id: row.id,
      name: row.name,
      address: row.address,
      phone: row.phone,
      footerNote: row.footerNote,
    };
  } catch {
    return DEFAULT_STORE;
  }
}
