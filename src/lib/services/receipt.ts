import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, transactionItems, transactions, users } from "@/db/schema";
import { HttpError } from "@/lib/api";
import { getStoreSettings } from "@/lib/services/store";
import type { Receipt } from "@/lib/types";

export async function getReceipt(id: number, onlyUserId?: number): Promise<Receipt> {
  const [tx] = await db
    .select({
      id: transactions.id,
      userId: transactions.userId,
      invoiceNo: transactions.invoiceNo,
      createdAt: transactions.createdAt,
      cashier: users.name,
      customer: customers.name,
      subtotal: transactions.subtotal,
      discount: transactions.discount,
      total: transactions.total,
      paid: transactions.paid,
      changeAmount: transactions.changeAmount,
      paymentMethod: transactions.paymentMethod,
    })
    .from(transactions)
    .innerJoin(users, eq(users.id, transactions.userId))
    .leftJoin(customers, eq(customers.id, transactions.customerId))
    .where(eq(transactions.id, id))
    .limit(1);

  if (!tx || (onlyUserId !== undefined && tx.userId !== onlyUserId)) {
    throw new HttpError(404, "Transaksi tidak ditemukan");
  }

  const items = await db
    .select({
      name: transactionItems.name,
      qty: transactionItems.qty,
      unit: transactionItems.unit,
      price: transactionItems.price,
      subtotal: transactionItems.subtotal,
    })
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, id))
    .orderBy(asc(transactionItems.id));

  const store = await getStoreSettings();

  return {
    invoiceNo: tx.invoiceNo,
    createdAt: tx.createdAt.toISOString(),
    cashier: tx.cashier,
    customer: tx.customer ?? "Pelanggan Umum",
    items,
    subtotal: tx.subtotal,
    discount: tx.discount,
    total: tx.total,
    paid: tx.paid,
    changeAmount: tx.changeAmount,
    paymentMethod: tx.paymentMethod,
    store: { name: store.name, address: store.address, phone: store.phone, footerNote: store.footerNote },
  };
}
