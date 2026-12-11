"use client";

import { Plus, Search, History, Package } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Empty, Field, FormError, Input, Modal, PageHeader, Select, Spinner, StockBadge, Td, Textarea, Th, cn, inputCls, useToast } from "@/components/ui";
import { api, qs } from "@/lib/client";
import { formatDateTime } from "@/lib/format";
import { stockStatus, type ProductRow } from "@/lib/types";
import { stockSchema, validate } from "@/lib/validators";

type Log = {
  id: number;
  createdAt: string;
  productName: string;
  sku: string;
  unit: string;
  type: "masuk" | "keluar" | "penyesuaian";
  qty: number;
  stockBefore: number;
  stockAfter: number;
  note: string;
  userName: string | null;
};

const FILTERS = [
  { key: "semua", label: "Semua" },
  { key: "aman", label: "Stok Aman" },
  { key: "menipis", label: "Stok Menipis" },
  { key: "habis", label: "Stok Habis" },
] as const;

function StockView() {
  const toast = useToast();
  const params = useSearchParams();
  const [products, setProducts] = useState<ProductRow[] | null>(null);
  const [logs, setLogs] = useState<Log[] | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("semua");
  const [q, setQ] = useState("");
  const [logType, setLogType] = useState("");

  const [open, setOpen] = useState(false);
  const [productId, setProductId] = useState("");
  const [type, setType] = useState<"masuk" | "penyesuaian">("masuk");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => setProducts((await api<ProductRow[]>("/api/products")).filter((p) => p.isActive)), []);
  const loadLogs = useCallback(async () => setLogs(await api<Log[]>("/api/stock" + qs({ type: logType }))), [logType]);

  useEffect(() => {
    loadProducts().catch((e) => toast(e.message, "error"));
  }, [loadProducts, toast]);
  useEffect(() => {
    loadLogs().catch((e) => toast(e.message, "error"));
  }, [loadLogs, toast]);

  const openForm = useCallback((id?: number) => {
    setProductId(id ? String(id) : "");
    setType("masuk");
    setQty("");
    setNote("");
    setError("");
    setOpen(true);
  }, []);

  // Tombol "Restok" dari dashboard: /stok?restok=ID
  const restokId = params.get("restok");
  useEffect(() => {
    if (restokId && products) openForm(Number(restokId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restokId, products !== null]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (products ?? []).filter(
      (p) => (filter === "semua" || stockStatus(p.stock, p.minStock) === filter) && (!s || p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s)),
    );
  }, [products, filter, q]);

  const selected = products?.find((p) => String(p.id) === productId);

  async function save() {
    const v = validate(stockSchema, { productId: productId || 0, type, qty, note });
    if (!v.ok) return setError(v.error);
    setSaving(true);
    try {
      const r = await api<{ stockBefore: number; stockAfter: number }>("/api/stock", { body: v.data });
      toast(`Stok diperbarui: ${r.stockBefore} → ${r.stockAfter}`);
      setOpen(false);
      await Promise.all([loadProducts(), loadLogs()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  const typeTone = { masuk: "green", keluar: "blue", penyesuaian: "amber" } as const;
  const typeLabel = { masuk: "Masuk", keluar: "Keluar", penyesuaian: "Penyesuaian" };

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Manajemen Stok"
        desc="Pantau ketersediaan barang, batas minimum stok, dan riwayat pergerakan inventaris."
        actions={
          <Button onClick={() => openForm()}>
            <Plus className="h-4 w-4" /> Tambah Stok Masuk / Penyesuaian
          </Button>
        }
      />

      <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => setFilter(f.key)} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", filter === f.key ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200")}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input className={inputCls + " pl-9"} placeholder="Cari SKU atau nama produk..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </Card>

      <Card className="mb-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="flex items-center gap-2 font-bold text-slate-900"><Package className="h-5 w-5 text-teal-700" /> Stok Produk Terkini</h3>
          <span className="text-xs text-slate-500">Menampilkan {filtered.length} produk</span>
        </div>
        {!products ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Empty>Tidak ada produk yang cocok.</Empty>
        ) : (
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  <Th>Kode SKU</Th>
                  <Th>Nama Produk</Th>
                  <Th>Kategori</Th>
                  <Th>Satuan</Th>
                  <Th right>Stok Saat Ini</Th>
                  <Th right>Batas Minimum</Th>
                  <Th>Status</Th>
                  <Th right>Aksi</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <Td className="font-medium">{p.sku}</Td>
                    <Td className="font-semibold text-slate-900">{p.name}</Td>
                    <Td>{p.categoryName}</Td>
                    <Td className="capitalize">{p.unit}</Td>
                    <Td right className="font-bold text-slate-900">{p.stock}</Td>
                    <Td right>{p.minStock}</Td>
                    <Td><StockBadge stock={p.stock} minStock={p.minStock} /></Td>
                    <Td right>
                      <Button size="sm" variant="soft" onClick={() => openForm(p.id)}>Restok</Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h3 className="flex items-center gap-2 font-bold text-slate-900"><History className="h-5 w-5 text-teal-700" /> Riwayat Pergerakan Stok</h3>
          <Select className="w-44" value={logType} onChange={(e) => setLogType(e.target.value)}>
            <option value="">Semua jenis</option>
            <option value="masuk">Masuk</option>
            <option value="keluar">Keluar</option>
            <option value="penyesuaian">Penyesuaian</option>
          </Select>
        </div>
        {!logs ? (
          <Spinner />
        ) : logs.length === 0 ? (
          <Empty>Belum ada riwayat pergerakan stok.</Empty>
        ) : (
          <div className="max-h-[480px] overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  <Th>Tanggal &amp; Waktu</Th>
                  <Th>Nama Produk</Th>
                  <Th>Jenis</Th>
                  <Th right>Jumlah</Th>
                  <Th right>Stok Akhir</Th>
                  <Th>Keterangan</Th>
                  <Th>Petugas</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <Td className="whitespace-nowrap">{formatDateTime(l.createdAt)}</Td>
                    <Td className="font-semibold text-slate-900">{l.productName}</Td>
                    <Td><Badge tone={typeTone[l.type]}>{typeLabel[l.type]}</Badge></Td>
                    <Td right className={cn("whitespace-nowrap font-bold", l.qty > 0 ? "text-teal-700" : "text-red-600")}>
                      {l.qty > 0 ? "+" : ""}{l.qty} {l.unit}
                    </Td>
                    <Td right>{l.stockAfter}</Td>
                    <Td>{l.note}</Td>
                    <Td>{l.userName ?? "-"}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        title="Stok Masuk / Penyesuaian"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button onClick={save} loading={saving}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Produk *">
            <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Pilih produk</option>
              {(products ?? []).map((p) => (
                <option key={p.id} value={p.id}>{p.sku} — {p.name} (stok {p.stock})</option>
              ))}
            </Select>
          </Field>
          <Field label="Jenis *">
            <Select value={type} onChange={(e) => setType(e.target.value as "masuk" | "penyesuaian")}>
              <option value="masuk">Stok Masuk (Restock)</option>
              <option value="penyesuaian">Penyesuaian Stok (+/−)</option>
            </Select>
          </Field>
          <Field
            label={type === "masuk" ? `Jumlah masuk${selected ? ` (${selected.unit})` : ""} *` : `Selisih stok${selected ? ` (${selected.unit})` : ""} *`}
            hint={type === "penyesuaian" ? "Gunakan angka negatif untuk mengurangi, mis. -2 (barang rusak/hilang)." : selected ? `Stok setelah restock: ${selected.stock + (Number(qty) || 0)}` : undefined}
          >
            <Input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(type === "masuk" ? /\D/g : /[^\d-]/g, ""))} placeholder={type === "masuk" ? "20" : "-2 atau 5"} />
          </Field>
          <Field label="Keterangan / Catatan"><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="mis. Pengiriman rutin supplier" /></Field>
          <FormError message={error} />
        </div>
      </Modal>
    </div>
  );
}

export default function StockPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <StockView />
    </Suspense>
  );
}
