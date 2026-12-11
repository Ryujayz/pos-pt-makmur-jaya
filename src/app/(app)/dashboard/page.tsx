"use client";

import { AlertTriangle, Banknote, Box, ClipboardList, Calculator, ReceiptText, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useUser } from "@/components/app-shell";
import { Badge, Card, Empty, Spinner, StatCard, Td, Th, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import { formatTime, rupiah } from "@/lib/format";

type Dashboard = {
  todaySales: number;
  todayCount: number;
  average: number;
  growth: number | null;
  productCount: number;
  categoryCount: number;
  lowCount: number;
  lowStock: { id: number; sku: string; name: string; stock: number; unit: string }[];
  recent: { id: number; invoiceNo: string; createdAt: string; cashier: string; customer: string | null; total: number }[];
};

export default function DashboardPage() {
  const user = useUser();
  const toast = useToast();
  const [data, setData] = useState<Dashboard | null>(null);
  const isAdmin = user.role === "admin";

  useEffect(() => {
    api<Dashboard>("/api/dashboard")
      .then(setData)
      .catch((e) => toast(e.message, "error"));
  }, [toast]);

  if (!data) return <Spinner />;

  const g = data.growth;
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {isAdmin ? "Ringkasan operasional harian, performa penjualan, dan status persediaan toko." : `Halo, ${user.name}. Berikut ringkasan penjualan Anda hari ini.`}
        </p>
        <Link href="/kasir" className="inline-flex h-11 items-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800">
          <Calculator className="h-5 w-5" /> Buka Layar Kasir
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={isAdmin ? "Penjualan Hari Ini" : "Penjualan Saya Hari Ini"}
          value={rupiah(data.todaySales)}
          icon={<Banknote className="h-5 w-5" />}
          sub={
            g === null ? (
              "Belum ada data kemarin"
            ) : (
              <span className={"inline-flex items-center gap-1 font-medium " + (g >= 0 ? "text-teal-700" : "text-red-600")}>
                {g >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                {g >= 0 ? "+" : ""}
                {g.toFixed(1)}% vs kemarin
              </span>
            )
          }
        />
        <StatCard label="Jumlah Transaksi" value={`${data.todayCount} Transaksi`} icon={<ReceiptText className="h-5 w-5" />} tone="blue" sub={`Rata-rata ${rupiah(data.average)} / struk`} />
        <StatCard label="Total Produk" value={`${data.productCount} SKU Aktif`} icon={<Box className="h-5 w-5" />} tone="slate" sub={`Tersebar di ${data.categoryCount} kategori`} />
        <StatCard label="Stok Menipis" value={`${data.lowCount} Produk`} icon={<AlertTriangle className="h-5 w-5" />} tone="amber" valueClass="text-orange-800" sub={<span className="text-orange-800">Perlu segera dilakukan restok</span>} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h3 className="flex items-center gap-2 font-bold text-slate-900">
              <ClipboardList className="h-5 w-5 text-red-600" /> Daftar Produk Stok Menipis
            </h3>
            {isAdmin && (
              <Link href="/stok" className="text-sm font-semibold text-teal-800 hover:underline">
                Lihat Semua
              </Link>
            )}
          </div>
          {data.lowStock.length === 0 ? (
            <Empty>Semua stok produk dalam kondisi aman.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Kode SKU</Th>
                    <Th>Nama Produk</Th>
                    <Th>Sisa Stok</Th>
                    <Th>Satuan</Th>
                    {isAdmin && <Th right>Aksi</Th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.lowStock.map((p) => (
                    <tr key={p.id}>
                      <Td>{p.sku}</Td>
                      <Td className="font-medium text-slate-900">{p.name}</Td>
                      <Td>
                        <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock}</Badge>
                      </Td>
                      <Td className="capitalize">{p.unit}</Td>
                      {isAdmin && (
                        <Td right>
                          <Link href={`/stok?restok=${p.id}`} className="inline-flex h-8 items-center rounded-lg border border-teal-700 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-50">
                            Restok
                          </Link>
                        </Td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h3 className="flex items-center gap-2 font-bold text-slate-900">
              <ReceiptText className="h-5 w-5 text-teal-700" /> 5 Transaksi Terakhir
            </h3>
            <Link href="/riwayat" className="text-sm font-semibold text-teal-800 hover:underline">
              Riwayat Lengkap
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <Empty>Belum ada transaksi.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>No. Invoice</Th>
                    <Th>Waktu</Th>
                    <Th>Kasir</Th>
                    <Th right>Total Rupiah</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recent.map((t) => (
                    <tr key={t.id}>
                      <Td className="font-medium text-slate-900">{t.invoiceNo}</Td>
                      <Td>{formatTime(t.createdAt)}</Td>
                      <Td>{t.cashier}</Td>
                      <Td right className="font-bold text-slate-900">
                        {rupiah(t.total)}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
