"use client";

import { Pencil, Plus, Trash2, UserCog } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/app-shell";
import { Badge, Button, Card, ConfirmDialog, Empty, Field, FormError, Input, Modal, PageHeader, Select, Spinner, Td, Th, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import type { Role, UserRow } from "@/lib/types";
import { userCreateSchema, userUpdateSchema, validate } from "@/lib/validators";

type Form = { name: string; username: string; password: string; role: Role; isActive: boolean };
const empty: Form = { name: "", username: "", password: "", role: "kasir", isActive: true };

export default function UsersPage() {
  const me = useUser();
  const toast = useToast();
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<UserRow | null>(null);

  const load = useCallback(async () => setRows(await api<UserRow[]>("/api/users")), []);
  useEffect(() => {
    load().catch((e) => toast(e.message, "error"));
  }, [load, toast]);

  function openForm(u: UserRow | null) {
    setEditing(u);
    setForm(u ? { name: u.name, username: u.username, password: "", role: u.role, isActive: u.isActive } : empty);
    setError("");
    setOpen(true);
  }

  async function save() {
    const v = validate(editing ? userUpdateSchema : userCreateSchema, form);
    if (!v.ok) return setError(v.error);
    setSaving(true);
    try {
      if (editing) await api(`/api/users/${editing.id}`, { method: "PUT", body: v.data });
      else await api("/api/users", { body: v.data });
      toast(editing ? "Pengguna diperbarui" : "Pengguna ditambahkan");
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
      await api(`/api/users/${deleting.id}`, { method: "DELETE" });
      toast("Pengguna dihapus");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus", "error");
    }
    setDeleting(null);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Manajemen Pengguna (Admin & Kasir)"
        desc="Kelola hak akses staf operasional toko."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus className="h-4 w-4" /> Tambah Pengguna
          </Button>
        }
      />
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 font-bold text-slate-900">
          <UserCog className="h-5 w-5 text-indigo-600" /> Daftar Pengguna
        </div>
        {!rows ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <Empty>Belum ada pengguna.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Nama Lengkap</Th>
                  <Th>Username</Th>
                  <Th>Peran</Th>
                  <Th>Status</Th>
                  <Th right>Aksi</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((u) => (
                  <tr key={u.id}>
                    <Td className="font-semibold text-slate-900">
                      {u.name} {u.id === me.id && <Badge className="ml-1">Anda</Badge>}
                    </Td>
                    <Td>@{u.username}</Td>
                    <Td><Badge tone={u.role === "admin" ? "amber" : "blue"}>{u.role === "admin" ? "Admin" : "Kasir"}</Badge></Td>
                    <Td><Badge tone={u.isActive ? "green" : "red"}>● {u.isActive ? "Aktif" : "Nonaktif"}</Badge></Td>
                    <Td right>
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openForm(u)} aria-label="Ubah"><Pencil className="h-4 w-4" /></Button>
                        {u.id !== me.id && (
                          <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDeleting(u)} aria-label="Hapus"><Trash2 className="h-4 w-4" /></Button>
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
        title={editing ? "Ubah Pengguna" : "Tambah Pengguna"}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button onClick={save} loading={saving}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Nama Lengkap *"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></Field>
          <Field label="Username *"><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoComplete="off" /></Field>
          <Field label={editing ? "Password Baru" : "Password *"} hint={editing ? "Kosongkan jika tidak ingin mengubah password." : "Minimal 6 karakter."}>
            <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
          </Field>
          <Field label="Peran *">
            <Select value={form.role} disabled={editing?.id === me.id} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              <option value="kasir">Kasir</option>
              <option value="admin">Admin</option>
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={form.isActive} disabled={editing?.id === me.id} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Akun aktif
          </label>
          <FormError message={error} />
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} title="Hapus Pengguna" message={`Hapus pengguna "${deleting?.name}"? Pengguna yang sudah memiliki transaksi tidak dapat dihapus (nonaktifkan saja).`} onConfirm={remove} onClose={() => setDeleting(null)} />
    </div>
  );
}
