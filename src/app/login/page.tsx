"use client";

import { Eye, EyeOff, Lock, LogIn, Store, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, FormError, inputCls } from "@/components/ui";
import { api } from "@/lib/client";
import { loginSchema, validate } from "@/lib/validators";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const v = validate(loginSchema, { username, password });
    if (!v.ok) return setError(v.error);
    setLoading(true);
    try {
      await api("/api/auth/login", { body: v.data });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm" noValidate>
        <div className="flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-700 text-white">
            <Store className="h-8 w-8" />
          </span>
          <h1 className="mt-5 text-2xl font-bold text-slate-900">PT. MAKMUR JAYA — Sistem Point of Sales</h1>
          <p className="mt-2 text-sm text-slate-600">Silakan masuk untuk memulai sesi kasir atau pengelolaan toko</p>
        </div>

        <div className="mt-7 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-slate-800">Username</span>
            <span className="relative block">
              <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
              <input className={inputCls + " h-12 pl-11"} placeholder="Masukkan username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus />
            </span>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-slate-800">Password</span>
            <span className="relative block">
              <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
              <input className={inputCls + " h-12 pl-11 pr-11"} type={show ? "text" : "password"} placeholder="Masukkan password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600" aria-label={show ? "Sembunyikan password" : "Tampilkan password"}>
                {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </span>
          </label>
          <FormError message={error} />
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Masuk <LogIn className="h-5 w-5" />
          </Button>
        </div>

        <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <p className="mb-1 font-semibold text-slate-700">Akun demo:</p>
          <p>
            Admin: <code className="font-semibold">admin</code> / <code className="font-semibold">admin123</code>
          </p>
          <p>
            Kasir: <code className="font-semibold">kasir</code> / <code className="font-semibold">kasir123</code>
          </p>
        </div>
      </form>
      <p className="mt-6 text-xs text-slate-600">Sistem Operasional Toko Kelontong • v2.0</p>
    </div>
  );
}
