"use client";

import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { CatalogTabs } from "@/components/catalog-tabs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Empty, Field, FormError, Input, Modal, PageHeader, Select, Spinner, StockBadge, Td, Th, ConfirmDialog, inputCls, useToast } from "@/components/ui";
import { api, digitsOnly } from "@/lib/client";
import { rupiah } from "@/lib/format";
import type { CategoryRow, ProductRow } from "@/lib/types";
import { productSchema, validate } from "@/lib/validators";

type Form = { sku: string; name: string; categoryId: string; unit: string; buyPrice: string; sellPrice: string; stock: string; minStock: string; isActive: boolean };
const emptyForm: Form = { sku: "", name: "", categoryId: "", unit: "pcs", buyPrice: "", sellPrice: "", stock: "0", minStock: "5", isActive: true };

export default function ProductsPage() {
  const toast = useToast();
  const [products, setProducts] = useState<ProductRow[] | null>(null);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Form>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ProductRow | null>(null);

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([api<ProductRow[]>("/api/products"), api<CategoryRow[]>("/api/categories")]);
    setProducts(p);
    setCategories(c);
  }, []);

  useEffect(() => {
    load().catch((e) => toast(e.message, "error"));
  }, [load, toast]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (products ?? []).filter((p) => (!cat || String(p.categoryId) === cat) && (!s || p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s)));
  }, [products, q, cat]);

  function openNew() {
    setEditing(null);
    setForm({ ...emptyForm, categoryId: categories[0] ? String(categories[0].id) : "" });
    setError("");
    setFormOpen(true);
  }
  function openEdit(p: ProductRow) {
    setEditing(p);
    setForm({ sku: p.sku, name: p.name, categoryId: String(p.categoryId), unit: p.unit, buyPrice: String(p.buyPrice), sellPrice: String(p.sellPrice), stock: String(p.stock), minStock: String(p.minStock), isActive: p.isActive });
    setError("");
    setFormOpen(true);
  }

  async function save() {
    const v = validate(productSchema, { ...form, categoryId: form.categoryId || 0 });
    if (!v.ok) return setError(v.error);
    setSaving(true);
    try {
      if (editing) await api(`/api/products/${editing.id}`, { method: "PUT", body: v.data });
      else await api("/api/products", { body: v.data });
      toast(editing ? "Produk berhasil diperbarui" : "Produk berhasil ditambahkan");
      setFormOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    try {
      await api(`/api/products/${deleting.id}`, { method: "DELETE" });
      toast("Produk dihapus");
      setDeleting(null);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus", "error");
      setDeleting(null);
    }
  }

  const set = (k: keyof Form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const num = (k: keyof Form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: digitsOnly(e.target.value) }));

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Manajemen Produk & Kategori" desc="Kelola katalog barang, harga beli/jual, stok, dan pengelompokan kategori toko." actions={<CatalogTabs active="produk" />} />

      <Card className="mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input className={inputCls + " pl-9"} placeholder="Cari nama produk atau kode SKU..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select className="w-52" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Tambah Produk
        </Button>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="font-bold text-slate-900">
            Katalog Produk <Badge className="ml-2">{filtered.length} Item</Badge>
          </h3>
          <span className="hidden text-xs text-slate-500 sm:block">Menampilkan harga dalam Rupiah (Rp)</span>
        </div>
        {!products ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Empty>Tidak ada produk yang cocok.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Kode SKU</Th>
                  <Th>Nama Produk</Th>
                  <Th>Kategori</Th>
                  <Th right>Harga Beli</Th>
                  <Th right>Harga Jual</Th>
                  <Th>Satuan</Th>
                  <Th>Stok</Th>
                  <Th right>Aksi</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className={p.isActive ? "" : "opacity-60"}>
                    <Td className="whitespace-nowrap font-medium">{p.sku}</Td>
                    <Td className="font-semibold text-slate-900">
                      {p.name} {!p.isActive && <Badge className="ml-1">Nonaktif</Badge>}
                    </Td>
                    <Td>{p.categoryName}</Td>
                    <Td right>{rupiah(p.buyPrice)}</Td>
                    <Td right className="font-bold text-slate-900">{rupiah(p.sellPrice)}</Td>
                    <Td className="capitalize">{p.unit}</Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{p.stock}</span>
                        <StockBadge stock={p.stock} minStock={p.minStock} />
                      </div>
                    </Td>
                    <Td right>
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(p)} aria-label="Ubah"><Pencil className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDeleting(p)} aria-label="Hapus"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={formOpen}
        title={editing ? "Ubah Produk" : "Tambah Produk"}
        onClose={() => setFormOpen(false)}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={save} loading={saving}>Simpan</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kode SKU *"><Input value={form.sku} onChange={set("sku")} placeholder="SKU-015" /></Field>
          <Field label="Nama Produk *"><Input value={form.name} onChange={set("name")} /></Field>
          <Field label="Kategori *">
            <Select value={form.categoryId} onChange={set("categoryId")}>
              <option value="">Pilih kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Satuan *"><Input value={form.unit} onChange={set("unit")} placeholder="pcs, kg, dus" /></Field>
          <Field label="Harga Beli (Rp) *"><Input inputMode="numeric" value={form.buyPrice} onChange={num("buyPrice")} /></Field>
          <Field label="Harga Jual (Rp) *"><Input inputMode="numeric" value={form.sellPrice} onChange={num("sellPrice")} /></Field>
          <Field label={editing ? "Stok Saat Ini" : "Stok Awal"} hint={editing ? "Ubah stok lewat menu Manajemen Stok agar tercatat di log." : undefined}>
            <Input inputMode="numeric" value={form.stock} onChange={num("stock")} disabled={!!editing} />
          </Field>
          <Field label="Stok Minimum"><Input inputMode="numeric" value={form.minStock} onChange={num("minStock")} /></Field>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
            <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
            Produk aktif (tampil di layar kasir)
          </label>
          <div className="sm:col-span-2"><FormError message={error} /></div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} title="Hapus Produk" message={`Hapus produk "${deleting?.name}"? Produk yang sudah pernah terjual tidak dapat dihapus (nonaktifkan saja).`} onConfirm={remove} onClose={() => setDeleting(null)} />
    </div>
  );
}
