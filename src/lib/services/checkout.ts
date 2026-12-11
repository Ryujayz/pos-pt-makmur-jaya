import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, products, stockLogs, transactionItems, transactions } from "@/db/schema";
import { HttpError } from "@/lib/api";
import { todayWIB } from "@/lib/format";

type CheckoutInput = {
  customerId?: number | null;
  items: { productId: number; qty: number }[];
  discount: number;
  paid: number;
};

/**
 * Simpan transaksi penjualan secara atomik:
 * kunci baris produk -> validasi stok -> kurangi stok -> simpan transaksi, item, dan log stok.
 * Semua dalam satu transaksi database; jika ada yang gagal seluruhnya dibatalkan.
 */
export async function createTransaction(userId: number, input: CheckoutInput): Promise<number> {
  // gabungkan item duplikat
  const merged = new Map<number, number>();
  for (const it of input.items) merged.set(it.productId, (merged.get(it.productId) ?? 0) + it.qty);
  const ids = [...merged.keys()].sort((a, b) => a - b);

  return db.transaction(async (tx) => {
    // Kunci produk (urut ID agar bebas deadlock)
    const rows = await tx
      .select()
      .from(products)
      .where(inArray(products.id, ids))
      .orderBy(products.id)
      .for("update");

    if (rows.length !== ids.length) throw new HttpError(400, "Ada produk yang tidak ditemukan");

    let subtotal = 0;
    for (const p of rows) {
      const qty = merged.get(p.id)!;
      if (!p.isActive) throw new HttpError(400, `Produk "${p.name}" tidak aktif`);
      if (p.stock <= 0) throw new HttpError(400, `Stok "${p.name}" habis`);
      if (qty > p.stock) {
        throw new HttpError(400, `Qty "${p.name}" melebihi stok tersedia (${p.stock} ${p.unit})`);
      }
      subtotal += p.sellPrice * qty;
    }

    if (input.discount > subtotal) throw new HttpError(400, "Diskon tidak boleh melebihi subtotal");
    const total = subtotal - input.discount;
    if (input.paid < total) throw new HttpError(400, "Uang bayar kurang dari total akhir");
    const changeAmount = input.paid - total;

    // Pelanggan (default: Pelanggan Umum)
    let customerId = input.customerId ?? null;
    if (customerId) {
      const [c] = await tx.select({ id: customers.id }).from(customers).where(eq(customers.id, customerId));
      if (!c) throw new HttpError(400, "Pelanggan tidak ditemukan");
    } else {
      const [d] = await tx.select({ id: customers.id }).from(customers).where(eq(customers.isDefault, true)).limit(1);
      customerId = d?.id ?? null;
    }

    // Nomor invoice unik: INV-YYYYMMDD-NNN (serial per hari, dilindungi advisory lock)
    await tx.execute(sql`select pg_advisory_xact_lock(7001)`);
    const prefix = `INV-${todayWIB().replace(/-/g, "")}-`;
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(transactions)
      .where(sql`${transactions.invoiceNo} like ${prefix + "%"}`);
    const invoiceNo = `${prefix}${String(n + 1).padStart(3, "0")}`;

    const [created] = await tx
      .insert(transactions)
      .values({
        invoiceNo,
        userId,
        customerId,
        subtotal,
        discount: input.discount,
        total,
        paid: input.paid,
        changeAmount,
        paymentMethod: "tunai",
      })
      .returning({ id: transactions.id });

    for (const p of rows) {
      const qty = merged.get(p.id)!;
      // Pengurangan stok atomik dengan guard stok >= qty
      const updated = await tx
        .update(products)
        .set({ stock: sql`${products.stock} - ${qty}` })
        .where(sql`${products.id} = ${p.id} and ${products.stock} >= ${qty}`)
        .returning({ stock: products.stock });
      if (updated.length === 0) throw new HttpError(409, `Stok "${p.name}" tidak mencukupi`);

      await tx.insert(transactionItems).values({
        transactionId: created.id,
        productId: p.id,
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        price: p.sellPrice,
        buyPrice: p.buyPrice,
        qty,
        subtotal: p.sellPrice * qty,
      });
      await tx.insert(stockLogs).values({
        productId: p.id,
        type: "keluar",
        qty: -qty,
        stockBefore: p.stock,
        stockAfter: updated[0].stock,
        note: `Penjualan ${invoiceNo}`,
        userId,
      });
    }

    return created.id;
  });
}
