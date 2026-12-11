"use client";

import { Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useUser } from "@/components/app-shell";
import { Badge, Button, Card, ConfirmDialog, Empty, Field, FormError, Input, Modal, PageHeader, Spinner, Td, Textarea, Th, inputCls, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import { rupiah } from "@/lib/format";
import type { CustomerRow } from "@/lib/types";
import { customerSchema, validate } from "@/lib/validators";

export default function CustomersPage() {
  const user = useUser();
  const toast = useToast();
  const [rows, setRows] = useState<CustomerRow[] | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<CustomerRow | null>(null);

  const load = useCallback(async () => setRows(await api<CustomerRow[]>("/api/customers")), []);
  useEffect(() => {
    load().catch((e) => toast(e.message, "error"));
  }, [load, toast]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rows ?? []).filter((c) => !s || c.name.toLowerCase().includes(s) || c.phone.toLowerCase().includes(s));
  }, [rows, q]);

  function openForm(c: CustomerRow | null) {
    setEditing(c);
    setForm({ name: c?.name ?? "", phone: c?.phone ?? "", address: c?.address ?? "" });
    setError("");
    setOpen(true);
  }

  async function save() {
    const v = validate(customerSchema, form);
    if (!v.ok) return setError(v.error);
    setSaving(true);
    try {
      if (editing) await api(`/api/customers/${editing.id}`, { method: "PUT", body: v.data });
      else await api("/api/customers", { body: v.data });
      toast(editing ? "Pelanggan diperbarui" : "Pelanggan ditambahkan");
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
      await api(`/api/customers/${deleting.id}`, { method: "DELETE" });
      toast("Pelanggan dihapus");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus", "error");
    }
    setDeleting(null);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Manajemen Pelanggan"
        desc="Daftar pelanggan tetap dan akumulasi total belanja."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus className="h-4 w-4" /> Tambah Pelanggan
          </Button>
        }
      />
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input className={inputCls + " pl-9"} placeholder="Cari nama atau no. telepon..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <span className="flex items-center gap-2 text-sm text-slate-600">
            <Users className="h-4 w-4" /> Total: <b>{rows?.length ?? 0} Pelanggan</b>
          </span>
        </div>
        {!rows ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Empty>Pelanggan tidak ditemukan.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Nama Pelanggan</Th>
                  <Th>No. Telepon</Th>
                  <Th>Alamat / Catatan</Th>
                  <Th right>Transaksi</Th>
                  <Th right>Total Belanja</Th>
                  <Th right>Aksi</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <Td className="font-semibold text-slate-900">
                      {c.name} {c.isDefault && <Badge tone="green" className="ml-1">Default</Badge>}
                    </Td>
                    <Td className="whitespace-nowrap">{c.phone || "-"}</Td>
                    <Td>{c.address || "-"}</Td>
                    <Td right>{c.txCount}</Td>
                    <Td right className="font-semibold">{rupiah(c.totalSpent)}</Td>
                    <Td right>
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openForm(c)} aria-label="Ubah"><Pencil className="h-4 w-4" /></Button>
                        {user.role === "admin" && !c.isDefault && (
                          <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDeleting(c)} aria-label="Hapus"><Trash2 className="h-4 w-4" /></Button>
                        )}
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
        open={open}
        title={editing ? "Ubah Pelanggan" : "Tambah Pelanggan"}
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
          <Field label="Nama Pelanggan *"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></Field>
          <Field label="No. Telepon"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0812-3456-7890" /></Field>
          <Field label="Alamat / Catatan"><Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <FormError message={error} />
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} title="Hapus Pelanggan" message={`Hapus pelanggan "${deleting?.name}"? Riwayat transaksinya akan tercatat sebagai Pelanggan Umum.`} onConfirm={remove} onClose={() => setDeleting(null)} />
    </div>
  );
}
