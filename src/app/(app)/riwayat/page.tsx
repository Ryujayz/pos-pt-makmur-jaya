"use client";

import { Banknote, FileText, Filter, ReceiptText, Search, BarChart3 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/app-shell";
import { ReceiptModal } from "@/components/receipt-modal";
import { Badge, Button, Card, Empty, Field, Input, PageHeader, Pagination, Select, Spinner, StatCard, Td, Th, inputCls, useToast } from "@/components/ui";
import { api, qs } from "@/lib/client";
import { formatDateTime, rupiah } from "@/lib/format";
import type { Receipt, TransactionRow, UserRow } from "@/lib/types";

type Result = { rows: TransactionRow[]; count: number; sum: number; page: number; pageSize: number };

export default function HistoryPage() {
  const user = useUser();
  const toast = useToast();
  const isAdmin = user.role === "admin";
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [cashier, setCashier] = useState("");
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState({ from: "", to: "", userId: "", q: "", page: 1 });
  const [cashiers, setCashiers] = useState<UserRow[]>([]);
  const [data, setData] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);

  useEffect(() => {
    if (isAdmin) api<UserRow[]>("/api/users").then(setCashiers).catch(() => {});
  }, [isAdmin]);

  // Pencarian nota (debounce)
  useEffect(() => {
    const t = setTimeout(() => setApplied((a) => (a.q === search.trim() ? a : { ...a, q: search.trim(), page: 1 })), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api<Result>("/api/transactions" + qs(applied)));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat", "error");
    } finally {
      setLoading(false);
    }
  }, [applied, toast]);

  useEffect(() => {
    load();
  }, [load]);

  function apply() {
    if (from && to && from > to) return toast("Tanggal awal tidak boleh setelah tanggal akhir", "error");
    setApplied((a) => ({ ...a, from, to, userId: cashier, page: 1 }));
  }

  async function openReceipt(id: number) {
    setOpeningId(id);
    try {
      setReceipt(await api<Receipt>(`/api/transactions/${id}`));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat struk", "error");
    } finally {
      setOpeningId(null);
    }
  }

  const avg = data && data.count ? Math.round(data.sum / data.count) : 0;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Riwayat Transaksi"
        desc={isAdmin ? "Pantau seluruh transaksi kasir dan ringkasan omzet toko secara real-time." : "Lihat transaksi Anda dan cetak ulang struk."}
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Dari Tanggal" className="w-44"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="Sampai Tanggal" className="w-44"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          {isAdmin && (
            <Field label="Filter Kasir" className="w-52">
              <Select value={cashier} onChange={(e) => setCashier(e.target.value)}>
                <option value="">Semua Kasir</option>
                {cashiers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
          )}
          <Button variant="outline" onClick={apply}><Filter className="h-4 w-4" /> Terapkan</Button>
          <Button
            variant="ghost"
            onClick={() => {
              setFrom(""); setTo(""); setCashier(""); setSearch("");
              setApplied({ from: "", to: "", userId: "", q: "", page: 1 });
            }}
          >
            Reset
          </Button>
        </div>
      </Card>

      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <StatCard label="Total Omzet" value={rupiah(data?.sum ?? 0)} icon={<Banknote className="h-5 w-5" />} />
        <StatCard label="Jumlah Transaksi" value={`${data?.count ?? 0} Transaksi`} icon={<ReceiptText className="h-5 w-5" />} tone="blue" />
        <StatCard label="Rata-rata Nilai Transaksi" value={rupiah(avg)} icon={<BarChart3 className="h-5 w-5" />} tone="amber" sub="Pembayaran tunai" />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h3 className="font-bold text-slate-900">
            Daftar Transaksi <Badge className="ml-2">{data?.count ?? 0} transaksi</Badge>
          </h3>
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input className={inputCls + " pl-9"} placeholder="Cari No. Invoice atau pelanggan..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        {!data ? (
          <Spinner />
        ) : data.rows.length === 0 ? (
          <Empty>Tidak ada transaksi yang ditemukan.</Empty>
        ) : (
          <div className={"overflow-x-auto " + (loading ? "opacity-60" : "")}>
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <Th>No. Invoice</Th>
                  <Th>Tanggal &amp; Waktu</Th>
                  <Th>Kasir</Th>
                  <Th>Pelanggan</Th>
                  <Th>Metode</Th>
                  <Th right>Total Belanja</Th>
                  <Th>Status</Th>
                  <Th right>Aksi</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.map((t) => (
                  <tr key={t.id}>
                    <Td className="whitespace-nowrap font-bold text-slate-900">{t.invoiceNo}</Td>
                    <Td className="whitespace-nowrap">{formatDateTime(t.createdAt)}</Td>
                    <Td>{t.cashier}</Td>
                    <Td>{t.customer ?? "Pelanggan Umum"}</Td>
                    <Td><Badge className="capitalize">{t.paymentMethod}</Badge></Td>
                    <Td right className="whitespace-nowrap font-bold text-slate-900">{rupiah(t.total)}</Td>
                    <Td><Badge tone="green">Selesai</Badge></Td>
                    <Td right>
                      <Button size="sm" variant="outline" loading={openingId === t.id} onClick={() => openReceipt(t.id)}>
                        <FileText className="h-4 w-4" /> Lihat Struk
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.count} onPage={(p) => setApplied((a) => ({ ...a, page: p }))} />}
      </Card>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
