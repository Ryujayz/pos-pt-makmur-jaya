"use client";

import { Banknote, BarChart3, Download, Filter, Package, ReceiptText, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, Empty, Field, Input, PageHeader, Select, Spinner, StatCard, Td, Th, useToast } from "@/components/ui";
import { api, downloadFile, qs } from "@/lib/client";
import { formatDateShort, rupiah, todayWIB } from "@/lib/format";
import type { UserRow } from "@/lib/types";

type Report = {
  summary: { count: number; revenue: number; discount: number; itemsSold: number; profit: number; average: number };
  daily: { date: string; count: number; revenue: number }[];
  topProducts: { name: string; unit: string; qty: number; revenue: number }[];
  byCashier: { name: string; count: number; revenue: number }[];
};

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export default function ReportPage() {
  const toast = useToast();
  const today = todayWIB();
  const [from, setFrom] = useState(today.slice(0, 8) + "01");
  const [to, setTo] = useState(today);
  const [userId, setUserId] = useState("");
  const [applied, setApplied] = useState({ from: today.slice(0, 8) + "01", to: today, userId: "" });
  const [cashiers, setCashiers] = useState<UserRow[]>([]);
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api<UserRow[]>("/api/users").then(setCashiers).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api<Report>("/api/reports" + qs(applied)));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat laporan", "error");
    } finally {
      setLoading(false);
    }
  }, [applied, toast]);

  useEffect(() => {
    load();
  }, [load]);

  function apply() {
    if (!from || !to) return toast("Tanggal awal dan akhir wajib diisi", "error");
    if (from > to) return toast("Tanggal awal tidak boleh setelah tanggal akhir", "error");
    setApplied({ from, to, userId });
  }

  function exportCsv() {
    if (!data) return;
    const s = data.summary;
    const rows: (string | number)[][] = [
      ["LAPORAN PENJUALAN PT. MAKMUR JAYA"],
      ["Periode", `${applied.from} s/d ${applied.to}`],
      [],
      ["Total Omzet", s.revenue],
      ["Jumlah Transaksi", s.count],
      ["Rata-rata Transaksi", s.average],
      ["Total Diskon", s.discount],
      ["Item Terjual", s.itemsSold],
      ["Estimasi Laba Kotor", s.profit],
      [],
      ["PENJUALAN HARIAN"],
      ["Tanggal", "Jumlah Transaksi", "Omzet"],
      ...data.daily.map((d) => [d.date, d.count, d.revenue]),
      [],
      ["PRODUK TERLARIS"],
      ["Produk", "Qty Terjual", "Omzet"],
      ...data.topProducts.map((p) => [p.name, p.qty, p.revenue]),
      [],
      ["PER KASIR"],
      ["Kasir", "Jumlah Transaksi", "Omzet"],
      ...data.byCashier.map((c) => [c.name, c.count, c.revenue]),
    ];
    downloadFile(`laporan-penjualan-${applied.from}_${applied.to}.csv`, "\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
  }

  const s = data?.summary;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Laporan Penjualan" desc="Ringkasan omzet, laba kotor, produk terlaris, dan performa kasir berdasarkan rentang tanggal." />

      <Card className="mb-5 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Dari Tanggal" className="w-44"><Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="Sampai Tanggal" className="w-44"><Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></Field>
          <Field label="Filter Kasir" className="w-52">
            <Select value={userId} onChange={(e) => setUserId(e.target.value)}>
              <option value="">Semua Kasir</option>
              {cashiers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Button variant="outline" onClick={apply} loading={loading}><Filter className="h-4 w-4" /> Terapkan</Button>
          <Button onClick={exportCsv} disabled={!data} className="sm:ml-auto"><Download className="h-4 w-4" /> Ekspor Laporan</Button>
        </div>
      </Card>

      {!data || !s ? (
        <Spinner />
      ) : (
        <div className={loading ? "opacity-60" : ""}>
          <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Omzet" value={rupiah(s.revenue)} icon={<Banknote className="h-5 w-5" />} sub={`Diskon diberikan ${rupiah(s.discount)}`} />
            <StatCard label="Estimasi Laba Kotor" value={rupiah(s.profit)} icon={<TrendingUp className="h-5 w-5" />} tone="blue" sub="Harga jual − harga beli − diskon" />
            <StatCard label="Jumlah Transaksi" value={`${s.count} Transaksi`} icon={<ReceiptText className="h-5 w-5" />} tone="slate" sub={`Rata-rata ${rupiah(s.average)} / transaksi`} />
            <StatCard label="Item Terjual" value={`${s.itemsSold} Item`} icon={<Package className="h-5 w-5" />} tone="amber" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4"><h3 className="flex items-center gap-2 font-bold"><BarChart3 className="h-5 w-5 text-teal-700" /> Penjualan Harian</h3></div>
              {data.daily.length === 0 ? <Empty>Tidak ada data pada periode ini.</Empty> : (
                <div className="max-h-96 overflow-auto">
                  <table className="w-full">
                    <thead className="sticky top-0 bg-slate-50"><tr><Th>Tanggal</Th><Th right>Transaksi</Th><Th right>Omzet</Th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.daily.map((d) => (
                        <tr key={d.date}><Td>{formatDateShort(d.date + "T12:00:00+07:00")}</Td><Td right>{d.count}</Td><Td right className="font-semibold text-slate-900">{rupiah(d.revenue)}</Td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4"><h3 className="font-bold">Produk Terlaris (Top 10)</h3></div>
              {data.topProducts.length === 0 ? <Empty>Tidak ada data pada periode ini.</Empty> : (
                <div className="max-h-96 overflow-auto">
                  <table className="w-full">
                    <thead className="sticky top-0 bg-slate-50"><tr><Th>Produk</Th><Th right>Qty</Th><Th right>Omzet</Th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.topProducts.map((p) => (
                        <tr key={p.name}><Td className="font-medium text-slate-900">{p.name}</Td><Td right>{p.qty} {p.unit}</Td><Td right className="font-semibold">{rupiah(p.revenue)}</Td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card className="overflow-hidden lg:col-span-2">
              <div className="border-b border-slate-200 px-5 py-4"><h3 className="font-bold">Performa Kasir</h3></div>
              {data.byCashier.length === 0 ? <Empty>Tidak ada data pada periode ini.</Empty> : (
                <table className="w-full">
                  <thead className="bg-slate-50"><tr><Th>Kasir</Th><Th right>Transaksi</Th><Th right>Omzet</Th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.byCashier.map((c) => (
                      <tr key={c.name}><Td className="font-medium text-slate-900">{c.name}</Td><Td right>{c.count}</Td><Td right className="font-semibold">{rupiah(c.revenue)}</Td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
