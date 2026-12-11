import { idParam, route } from "@/lib/api";
import { getReceipt } from "@/lib/services/receipt";

export const dynamic = "force-dynamic";

// Data struk untuk cetak ulang. Kasir hanya boleh melihat transaksinya sendiri.
export const GET = route(null, async ({ params, user }) => {
  return getReceipt(idParam(params), user.role === "kasir" ? user.id : undefined);
});
