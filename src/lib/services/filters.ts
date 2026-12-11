import { and, gte, lt, eq, type SQL } from "drizzle-orm";
import { transactions } from "@/db/schema";
import { dayRange } from "@/lib/format";

/** Kondisi filter tanggal (WIB) + kasir yang dipakai bersama oleh riwayat & laporan. */
export function txConditions(
  sp: URLSearchParams,
  opts: { forceUserId?: number } = {},
): SQL[] {
  const { start, end } = dayRange(sp.get("from"), sp.get("to"));
  const conds: SQL[] = [];
  if (start) conds.push(gte(transactions.createdAt, start));
  if (end) conds.push(lt(transactions.createdAt, end));
  const uid = opts.forceUserId ?? Number(sp.get("userId"));
  if (Number.isInteger(uid) && uid > 0) conds.push(eq(transactions.userId, uid));
  return conds;
}

export const allOf = (conds: SQL[]) => (conds.length ? and(...conds) : undefined);
