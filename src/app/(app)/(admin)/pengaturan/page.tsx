"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Users,
  UserPlus,
  UserCog,
  Store,
  Search,
  Pencil,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface CustomerItem {
  id: number;
  name: string;
  phone: string;
  totalTransactions: number;
  notes: string;
}

interface UserItem {
  id: number;
  name: string;
  username: string;
  role: "admin" | "kasir";
  isActive: boolean;
}

interface StoreSettingsForm {
  storeName: string;
  address: string;
  phone: string;
  receiptFooter: string;
}

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function normalizeCustomers(raw: unknown): CustomerItem[] {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(obj.customers)
    ? obj.customers
    : Array.isArray(obj.data)
    ? obj.data
    : [];

  return list.map((item: unknown) => {
    const c = (item ?? {}) as Record<string, unknown>;
    return {
      id: Number(c.id ?? 0),
      name: String(c.name ?? c.nama_pelanggan ?? c.namaPelanggan ?? ""),
      phone: String(c.phone ?? c.no_telepon ?? c.noTelepon ?? "-"),
      totalTransactions: Number(
        c.totalTransactions ??
          c.totalSpent ??
          c.total_transaksi ??
          c.totalBelanja ??
          0
      ),
      notes: String(c.notes ?? c.catatan ?? c.address ?? "Pelanggan Tetap"),
    };
  });
}

function normalizeUsers(raw: unknown): UserItem[] {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(obj.users)
    ? obj.users
    : Array.isArray(obj.data)
    ? obj.data
    : [];

  return list.map((item: unknown) => {
    const u = (item ?? {}) as Record<string, unknown>;
    return {
      id: Number(u.id ?? 0),
      name: String(u.name ?? u.nama_lengkap ?? u.namaLengkap ?? ""),
      username: String(u.username ?? ""),
      role: (u.role === "admin" ? "admin" : "kasir") as "admin" | "kasir",
      isActive: Boolean(
        u.isActive ?? u.active ?? u.status_aktif ?? u.statusAktif ?? true
      ),
    };
  });
}

function normalizeSettings(raw: unknown): StoreSettingsForm {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const s = (obj.settings ?? obj.data ?? obj) as Record<string, unknown>;

  return {
    storeName: String(
      s.storeName ?? s.nama_toko ?? s.namaToko ?? "PT. MAKMUR JAYA"
    ),
    address: String(
      s.address ??
        s.alamat_toko ??
        s.alamatToko ??
        "Jl. Raya Pasar Minggu No. 45, Pasar Minggu, Jakarta Selatan 12520"
    ),
    phone: String(s.phone ?? s.no_telepon ?? s.noTelepon ?? "(021) 7890-1234"),
    receiptFooter: String(
      s.receiptFooter ??
        s.footer_struk ??
        s.footerStruk ??
        "Terima kasih telah berbelanja di PT. MAKMUR JAYA. Barang yang sudah dibeli tidak dapat ditukar."
    ),
  };
}

export default function ManajemenPengaturanTokoPage() {
  const [activeTab, setActiveTab] = useState<"pelanggan" | "pengguna" | "toko">(
    "pelanggan"
  );

  const pelangganRef = useRef<HTMLDivElement>(null);
  const penggunaRef = useRef<HTMLDivElement>(null);
  const tokoRef = useRef<HTMLDivElement>(null);

  // State Pelanggan
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [searchCustomer, setSearchCustomer] = useState("");
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(
    null
  );
  const [customerForm, setCustomerForm] = useState({
    name: "",
    phone: "",
    notes: "",
  });

  // State Pengguna
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [userForm, setUserForm] = useState({
    name: "",
    username: "",
    password: "",
    role: "kasir" as "admin" | "kasir",
    isActive: true,
  });

  // State Pengaturan Toko
  const [settingsForm, setSettingsForm] = useState<StoreSettingsForm>({
    storeName: "PT. MAKMUR JAYA",
    address: "Jl. Raya Pasar Minggu No. 45, Pasar Minggu, Jakarta Selatan 12520",
    phone: "(021) 7890-1234",
    receiptFooter:
      "Terima kasih telah berbelanja di PT. MAKMUR JAYA. Barang yang sudah dibeli tidak dapat ditukar.",
  });
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Notifikasi Toast
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  // Muat ulang data setelah aksi Simpan/Edit
  const refreshCustomers = async () => {
    try {
      const res = await fetch("/api/customers", { cache: "no-store" });
      if (res.ok) {
        setCustomers(normalizeCustomers(await res.json()));
      }
    } catch {
      // Abaikan jika gagal memuat sementara
    }
  };

  const refreshUsers = async () => {
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (res.ok) {
        setUsers(normalizeUsers(await res.json()));
      }
    } catch {
      // Abaikan jika gagal memuat sementara
    }
  };

  const refreshSettings = async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) {
        setSettingsForm(normalizeSettings(await res.json()));
      }
    } catch {
      // Abaikan jika gagal memuat sementara
    }
  };

  // Inisialisasi data awal (bebas error eslint react-hooks/set-state-in-effect)
  useEffect(() => {
    let isMounted = true;

    const initData = async () => {
      try {
        const [custRes, userRes, setRes] = await Promise.all([
          fetch("/api/customers", { cache: "no-store" }),
          fetch("/api/users", { cache: "no-store" }),
          fetch("/api/settings", { cache: "no-store" }),
        ]);

        if (!isMounted) return;

        if (custRes.ok) {
          setCustomers(normalizeCustomers(await custRes.json()));
        }
        if (userRes.ok) {
          setUsers(normalizeUsers(await userRes.json()));
        }
        if (setRes.ok) {
          setSettingsForm(normalizeSettings(await setRes.json()));
        }
      } catch {
        // Gunakan default jika gagal memuat awal
      } finally {
        if (isMounted) {
          setLoadingCustomers(false);
          setLoadingUsers(false);
          setLoadingSettings(false);
        }
      }
    };

    void initData();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = searchCustomer.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [customers, searchCustomer]);

  const handleTabClick = (tab: "pelanggan" | "pengguna" | "toko") => {
    setActiveTab(tab);
    const target =
      tab === "pelanggan"
        ? pelangganRef.current
        : tab === "pengguna"
        ? penggunaRef.current
        : tokoRef.current;
    target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  // Simpan Pelanggan (Tambah / Edit)
  const openAddCustomer = () => {
    setEditingCustomer(null);
    setCustomerForm({ name: "", phone: "", notes: "" });
    setCustomerModalOpen(true);
  };

  const openEditCustomer = (c: CustomerItem) => {
    setEditingCustomer(c);
    setCustomerForm({
      name: c.name,
      phone: c.phone === "-" ? "" : c.phone,
      notes: c.notes,
    });
    setCustomerModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerForm.name.trim()) return;

    const payload = {
      name: customerForm.name.trim(),
      nama_pelanggan: customerForm.name.trim(),
      phone: customerForm.phone.trim(),
      no_telepon: customerForm.phone.trim(),
      notes: customerForm.notes.trim(),
      alamat: customerForm.notes.trim(),
    };

    try {
      const url = editingCustomer
        ? `/api/customers/${editingCustomer.id}`
        : "/api/customers";
      let res = await fetch(url, {
        method: editingCustomer ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (editingCustomer && res.status === 405) {
        res = await fetch(url, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal menyimpan data pelanggan.");
      }

      setCustomerModalOpen(false);
      await refreshCustomers();
      showToast(
        "success",
        editingCustomer
          ? "Data pelanggan berhasil diperbarui."
          : "Pelanggan baru berhasil ditambahkan."
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
      );
    }
  };

  // Simpan Pengguna (Tambah / Edit)
  const openAddUser = () => {
    setEditingUser(null);
    setUserForm({
      name: "",
      username: "",
      password: "",
      role: "kasir",
      isActive: true,
    });
    setUserModalOpen(true);
  };

  const openEditUser = (u: UserItem) => {
    setEditingUser(u);
    setUserForm({
      name: u.name,
      username: u.username,
      password: "",
      role: u.role,
      isActive: u.isActive,
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name.trim() || !userForm.username.trim()) return;
    if (!editingUser && !userForm.password.trim()) {
      showToast("error", "Password wajib diisi untuk akun pengguna baru.");
      return;
    }

    const payload: Record<string, unknown> = {
      name: userForm.name.trim(),
      nama_lengkap: userForm.name.trim(),
      username: userForm.username.trim(),
      role: userForm.role,
      isActive: userForm.isActive,
      status_aktif: userForm.isActive,
    };
    if (userForm.password.trim()) {
      payload.password = userForm.password.trim();
    }

    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : "/api/users";
      let res = await fetch(url, {
        method: editingUser ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (editingUser && res.status === 405) {
        res = await fetch(url, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal menyimpan data pengguna.");
      }

      setUserModalOpen(false);
      await refreshUsers();
      showToast(
        "success",
        editingUser
          ? "Akun pengguna berhasil diperbarui."
          : "Pengguna baru berhasil ditambahkan."
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
      );
    }
  };

  // Simpan Pengaturan Informasi Toko
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm.storeName.trim()) {
      showToast("error", "Nama toko tidak boleh kosong.");
      return;
    }

    setSavingSettings(true);
    const payload = {
      storeName: settingsForm.storeName.trim(),
      nama_toko: settingsForm.storeName.trim(),
      address: settingsForm.address.trim(),
      alamat_toko: settingsForm.address.trim(),
      phone: settingsForm.phone.trim(),
      no_telepon: settingsForm.phone.trim(),
      receiptFooter: settingsForm.receiptFooter.trim(),
      footer_struk: settingsForm.receiptFooter.trim(),
    };

    try {
      let res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 405) {
        res = await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal menyimpan pengaturan toko.");
      }

      await refreshSettings();
      showToast("success", "Pengaturan informasi toko berhasil disimpan.");
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Notifikasi Toast */}
      {toast && (
        <div
          className={`fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Halaman & Tab Navigasi Cepat */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Manajemen &amp; Pengaturan Toko
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola data pelanggan, akun pengguna kasir/admin, dan informasi
            identitas toko untuk struk.
          </p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => handleTabClick("pelanggan")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "pelanggan"
                ? "bg-teal-50 text-[#0F766E]"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Pelanggan
          </button>
          <button
            type="button"
            onClick={() => handleTabClick("pengguna")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "pengguna"
                ? "bg-teal-50 text-[#0F766E]"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Pengguna
          </button>
          <button
            type="button"
            onClick={() => handleTabClick("toko")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "toko"
                ? "bg-teal-50 text-[#0F766E]"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Informasi Toko
          </button>
        </div>
      </div>

      {/* Layout Grid 2 Kolom Sesuai Desain UI/UX */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* KOLOM KIRI (8 dari 12 kolom): Manajemen Pelanggan & Manajemen Pengguna */}
        <div className="space-y-6 xl:col-span-8">
          {/* KARTU 1: MANAJEMEN PELANGGAN */}
          <div
            ref={pelangganRef}
            className={`rounded-xl border bg-white p-6 shadow-xs transition ${
              activeTab === "pelanggan"
                ? "border-teal-600/30 ring-1 ring-teal-600/10"
                : "border-slate-200"
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Manajemen Pelanggan
                  </h2>
                  <p className="text-xs text-slate-500">
                    Daftar pelanggan tetap &amp; akumulasi poin belanja
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openAddCustomer}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#115E59]"
              >
                <UserPlus className="h-4 w-4" />
                <span>+ Tambah Pelanggan</span>
              </button>
            </div>

            {/* Pencarian & Total Pelanggan */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchCustomer}
                  onChange={(e) => setSearchCustomer(e.target.value)}
                  placeholder="Cari nama atau no. telepon..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>

              <span className="text-xs font-medium text-slate-500">
                Total:{" "}
                <strong className="font-semibold text-slate-800">
                  {filteredCustomers.length} Pelanggan
                </strong>
              </span>
            </div>

            {/* Tabel Pelanggan */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    <th className="px-3.5 py-3">Nama Pelanggan</th>
                    <th className="px-3.5 py-3">No. Telepon</th>
                    <th className="px-3.5 py-3 text-right">Total Transaksi</th>
                    <th className="px-3.5 py-3">Poin / Catatan</th>
                    <th className="px-3.5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loadingCustomers ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3.5 py-6 text-center text-slate-400"
                      >
                        Memuat data pelanggan...
                      </td>
                    </tr>
                  ) : filteredCustomers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3.5 py-6 text-center text-slate-400"
                      >
                        Belum ada data pelanggan terdaftar. Klik &ldquo;+ Tambah
                        Pelanggan&rdquo; untuk menambahkan.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => (
                      <tr
                        key={c.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-3.5 py-3.5 font-semibold text-slate-800">
                          {c.name}
                        </td>
                        <td className="px-3.5 py-3.5 text-slate-600">
                          {c.phone || "-"}
                        </td>
                        <td className="px-3.5 py-3.5 text-right font-semibold tabular-nums text-slate-800">
                          {formatRupiah(c.totalTransactions)}
                        </td>
                        <td className="px-3.5 py-3.5">
                          <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-[#0F766E]">
                            {c.notes || "Pelanggan Tetap"}
                          </span>
                        </td>
                        <td className="px-3.5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditCustomer(c)}
                            title="Edit Pelanggan"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* KARTU 2: MANAJEMEN PENGGUNA (ADMIN & KASIR) */}
          <div
            ref={penggunaRef}
            className={`rounded-xl border bg-white p-6 shadow-xs transition ${
              activeTab === "pengguna"
                ? "border-teal-600/30 ring-1 ring-teal-600/10"
                : "border-slate-200"
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <UserCog className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Manajemen Pengguna (Admin &amp; Kasir)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Kelola hak akses staf operasional toko
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openAddUser}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#115E59]"
              >
                <UserPlus className="h-4 w-4" />
                <span>+ Tambah Pengguna</span>
              </button>
            </div>

            {/* Tabel Pengguna */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    <th className="px-3.5 py-3">Nama Lengkap</th>
                    <th className="px-3.5 py-3">Username</th>
                    <th className="px-3.5 py-3">Peran</th>
                    <th className="px-3.5 py-3">Status Aktif</th>
                    <th className="px-3.5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loadingUsers ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3.5 py-6 text-center text-slate-400"
                      >
                        Memuat data pengguna...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3.5 py-6 text-center text-slate-400"
                      >
                        Belum ada akun pengguna terdaftar.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr
                        key={u.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-3.5 py-3.5 font-semibold text-slate-800">
                          {u.name}
                        </td>
                        <td className="px-3.5 py-3.5 text-slate-600">
                          @{u.username}
                        </td>
                        <td className="px-3.5 py-3.5">
                          <span
                            className={`inline-flex rounded-md px-2.5 py-0.5 text-[11px] font-semibold ${
                              u.role === "admin"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {u.role === "admin" ? "Admin" : "Kasir"}
                          </span>
                        </td>
                        <td className="px-3.5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              u.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                u.isActive ? "bg-emerald-600" : "bg-rose-600"
                              }`}
                            />
                            {u.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td className="px-3.5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditUser(u)}
                            title="Edit Pengguna"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* KOLOM KANAN (4 dari 12 kolom): Pengaturan Informasi Toko */}
        <div
          ref={tokoRef}
          className={`rounded-xl border bg-white p-6 shadow-xs transition xl:col-span-4 ${
            activeTab === "toko"
              ? "border-teal-600/30 ring-1 ring-teal-600/10"
              : "border-slate-200"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pengaturan Informasi Toko
              </h2>
              <p className="text-xs text-slate-500">
                Identitas toko yang tampil pada struk
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Toko
              </label>
              <input
                type="text"
                disabled={loadingSettings}
                value={settingsForm.storeName}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    storeName: e.target.value,
                  })
                }
                placeholder="PT. MAKMUR JAYA"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#0F766E] focus:outline-none disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Alamat Lengkap
              </label>
              <textarea
                rows={3}
                disabled={loadingSettings}
                value={settingsForm.address}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, address: e.target.value })
                }
                placeholder="Masukkan alamat lengkap toko..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#0F766E] focus:outline-none disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nomor Telepon
              </label>
              <input
                type="text"
                disabled={loadingSettings}
                value={settingsForm.phone}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, phone: e.target.value })
                }
                placeholder="(021) 7890-1234"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#0F766E] focus:outline-none disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Catatan Footer Struk
              </label>
              <textarea
                rows={3}
                disabled={loadingSettings}
                value={settingsForm.receiptFooter}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    receiptFooter: e.target.value,
                  })
                }
                placeholder="Pesan terima kasih di bagian bawah struk..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#0F766E] focus:outline-none disabled:bg-slate-50"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings || loadingSettings}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#115E59] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>
                {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
              </span>
            </button>
          </form>
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT PELANGGAN */}
      {customerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingCustomer
                  ? "Edit Data Pelanggan"
                  : "Tambah Pelanggan Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setCustomerModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Pelanggan *
                </label>
                <input
                  type="text"
                  required
                  value={customerForm.name}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, name: e.target.value })
                  }
                  placeholder="Contoh: Budi Santoso"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nomor Telepon
                </label>
                <input
                  type="text"
                  value={customerForm.phone}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, phone: e.target.value })
                  }
                  placeholder="Contoh: 0812-3456-7890"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Catatan / Keterangan Pelanggan
                </label>
                <input
                  type="text"
                  value={customerForm.notes}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, notes: e.target.value })
                  }
                  placeholder="Contoh: Pelanggan Tetap / Warung Bu Siti"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCustomerModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
                >
                  Simpan Pelanggan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT PENGGUNA */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingUser ? "Edit Akun Pengguna" : "Tambah Pengguna Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={userForm.name}
                  onChange={(e) =>
                    setUserForm({ ...userForm, name: e.target.value })
                  }
                  placeholder="Contoh: Rina Kusuma"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  value={userForm.username}
                  onChange={(e) =>
                    setUserForm({ ...userForm, username: e.target.value })
                  }
                  placeholder="Contoh: kasir2"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Password{" "}
                  {editingUser ? "(Kosongkan jika tidak diubah)" : "*"}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={userForm.password}
                  onChange={(e) =>
                    setUserForm({ ...userForm, password: e.target.value })
                  }
                  placeholder="Masukkan password..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Peran (Role)
                  </label>
                  <select
                    value={userForm.role}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        role: e.target.value as "admin" | "kasir",
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="kasir">Kasir</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Status Akun
                  </label>
                  <select
                    value={userForm.isActive ? "aktif" : "nonaktif"}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        isActive: e.target.value === "aktif",
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
                >
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}