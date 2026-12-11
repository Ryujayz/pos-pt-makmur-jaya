"use client";

import {
  BarChart3,
  CalendarDays,
  Calculator,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Settings,
  Store,
  Tags,
  UserCog,
  Users,
  Warehouse,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Badge, Button, ToastProvider, cn } from "@/components/ui";
import { api } from "@/lib/client";
import { longDate } from "@/lib/format";
import type { Role, SessionUser } from "@/lib/types";

const UserContext = createContext<SessionUser | null>(null);
export function useUser(): SessionUser {
  const u = useContext(UserContext);
  if (!u) throw new Error("useUser harus dipakai di dalam AppShell");
  return u;
}

type NavItem = { href: string; label: string; icon: LucideIcon; roles: Role[]; title: string };

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "kasir"], title: "Dashboard" },
  { href: "/kasir", label: "Kasir / POS", icon: Calculator, roles: ["admin", "kasir"], title: "PT. MAKMUR JAYA POS" },
  { href: "/produk", label: "Produk", icon: Package, roles: ["admin"], title: "Manajemen Produk" },
  { href: "/kategori", label: "Kategori", icon: Tags, roles: ["admin"], title: "Manajemen Kategori" },
  { href: "/stok", label: "Manajemen Stok", icon: Warehouse, roles: ["admin"], title: "Manajemen Stok" },
  { href: "/riwayat", label: "Riwayat Transaksi", icon: ReceiptText, roles: ["admin", "kasir"], title: "Riwayat Transaksi" },
  { href: "/pelanggan", label: "Pelanggan", icon: Users, roles: ["admin", "kasir"], title: "Manajemen Pelanggan" },
  { href: "/laporan", label: "Laporan Penjualan", icon: BarChart3, roles: ["admin"], title: "Laporan Penjualan" },
  { href: "/pengguna", label: "Pengguna", icon: UserCog, roles: ["admin"], title: "Manajemen Pengguna" },
  { href: "/pengaturan", label: "Pengaturan Toko", icon: Settings, roles: ["admin"], title: "Pengaturan Toko" },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

export function AppShell({ user, storeName, children }: { user: SessionUser; storeName: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const items = NAV.filter((n) => n.roles.includes(user.role));
  const current = NAV.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"));

  async function logout() {
    setLeaving(true);
    try {
      await api("/api/auth/logout", { method: "POST", body: {} });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-slate-800 text-slate-300">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
          <Store className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">{storeName}</p>
          <p className="truncate text-xs text-slate-400">Sistem Operasional &amp; Kasir</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map((n) => {
          const active = n === current;
          return (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-slate-700/60 text-teal-300" : "hover:bg-slate-700/40 hover:text-white",
              )}
            >
              <n.icon className="h-5 w-5" />
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-slate-700 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-400">{user.role === "admin" ? "Admin" : "Kasir"} • @{user.username}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <UserContext.Provider value={user}>
      <ToastProvider>
        <div className="flex min-h-screen bg-slate-50">
          <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block print:hidden">{sidebar}</aside>
          {open && (
            <div className="fixed inset-0 z-40 lg:hidden print:hidden">
              <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
              <div className="relative h-full w-64">
                {sidebar}
                <button onClick={() => setOpen(false)} className="absolute right-[-44px] top-3 rounded-lg bg-white p-2" aria-label="Tutup menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-8 print:hidden">
              <div className="flex items-center gap-3">
                <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" aria-label="Buka menu">
                  <Menu className="h-5 w-5" />
                </button>
                <h1 className="text-xl font-bold text-slate-900">{current?.title ?? "PT. MAKMUR JAYA POS"}</h1>
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700 md:inline-flex" suppressHydrationWarning>
                  <CalendarDays className="h-4 w-4" /> {longDate()}
                </span>
                <Badge tone={user.role === "admin" ? "green" : "blue"}>{user.role === "admin" ? "Admin" : "Kasir"}</Badge>
                <Button variant="outline" size="sm" onClick={logout} loading={leaving}>
                  <LogOut className="h-4 w-4" /> Keluar
                </Button>
              </div>
            </header>
            <main className="flex-1 px-4 py-6 sm:px-8">{children}</main>
          </div>
        </div>
      </ToastProvider>
    </UserContext.Provider>
  );
}
