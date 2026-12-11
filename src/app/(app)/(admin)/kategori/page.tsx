"use client";

import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CatalogTabs } from "@/components/catalog-tabs";
import { Badge, Button, Card, ConfirmDialog, Empty, Field, FormError, Input, Modal, PageHeader, Spinner, Td, Textarea, Th, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import type { CategoryRow } from "@/lib/types";
import { categorySchema, validate } from "@/lib/validators";

export default function CategoriesPage() {
  const toast = useToast();
  const [rows, setRows] = useState<CategoryRow[] | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<CategoryRow | null>(null);

  const load = useCallback(async () => setRows(await api<CategoryRow[]>("/api/categories")), []);
  useEffect(() => {
    load().catch((e) => toast(e.message, "error"));
  }, [load, toast]);

  function openForm(c: CategoryRow | null) {
    setEditing(c);
    setName(c?.name ?? "");
    setDescription(c?.description ?? "");
    setError("");
    setOpen(true);
  }

  async function save() {
    const v = validate(categorySchema, { name, description });
    if (!v.ok) return setError(v.error);
    setSaving(true);
    try {
      if (editing) await api(`/api/categories/${editing.id}`, { method: "PUT", body: v.data });
      else await api("/api/categories", { body: v.data });
      toast(editing ? "Kategori diperbarui" : "Kategori ditambahkan");
      setOpen(false);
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
      await api(`/api/categories/${deleting.id}`, { method: "DELETE" });
      toast("Kategori dihapus");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus", "error");
    }
    setDeleting(null);
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Manajemen Produk & Kategori"
        desc="Kelola pengelompokan kategori produk toko."
        actions={
          <>
            <CatalogTabs active="kategori" />
            <Button onClick={() => openForm(null)}>
              <Plus className="h-4 w-4" /> Tambah Kategori
            </Button>
          </>
        }
      />
      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-bold text-slate-900">Daftar Kategori Produk</h3>
          <p className="text-xs text-slate-500">{rows?.length ?? 0} kategori aktif di toko</p>
        </div>
        {!rows ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <Empty>Belum ada kategori.</Empty>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <Th>Kategori</Th>
                <Th>Deskripsi</Th>
                <Th right>Jumlah Produk</Th>
                <Th right>Aksi</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((c) => (
                <tr key={c.id}>
                  <Td className="font-semibold text-slate-900">
                    <span className="mr-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 align-middle text-teal-700">
                      <Tags className="h-4 w-4" />
                    </span>
                    {c.name}
                  </Td>
                  <Td>{c.description || "-"}</Td>
                  <Td right><Badge>{c.productCount} Produk</Badge></Td>
                  <Td right>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openForm(c)} aria-label="Ubah"><Pencil className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDeleting(c)} aria-label="Hapus"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal
        open={open}
        title={editing ? "Ubah Kategori" : "Tambah Kategori"}
        onClose={() => setOpen(false)}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button onClick={save} loading={saving}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Nama Kategori *"><Input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
          <Field label="Deskripsi"><Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
          <FormError message={error} />
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} title="Hapus Kategori" message={`Hapus kategori "${deleting?.name}"? Kategori yang masih memiliki produk tidak dapat dihapus.`} onConfirm={remove} onClose={() => setDeleting(null)} />
    </div>
  );
}
