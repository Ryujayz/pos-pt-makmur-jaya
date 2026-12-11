"use client";

import { Minus, Plus, Printer, ScanBarcode, ShoppingCart, Trash2, FileText } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUser } from "@/components/app-shell";
import { ReceiptModal } from "@/components/receipt-modal";
import { Badge, Button, Card, Empty, FormError, Select, Spinner, cn, inputCls, useToast } from "@/components/ui";
import { api, digitsOnly } from "@/lib/client";
import { rupiah } from "@/lib/format";
import type { CustomerRow, ProductRow, Receipt, StoreInfo, CategoryRow } from "@/lib/types";
import { checkoutSchema, validate } from "@/lib/validators";

type CartLine = { productId: number; qty: number };

export default function PosPage() {
  const user = useUser();
  const toast = useToast();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState<string>("");
  const [discount, setDiscount] = useState("");
  const [paid, setPaid] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const loadProducts = useCallback(async () => {
    const list = await api<ProductRow[]>("/api/products");
    setProducts(list.filter((p) => p.isActive));
  }, []);

  useEffect(() => {
    Promise.all([
      loadProducts(),
      api<CategoryRow[]>("/api/categories").then(setCategories),
      api<CustomerRow[]>("/api/customers").then((c) => {
        setCustomers(c);
        setCustomerId(String(c.find((x) => x.isDefault)?.id ?? ""));
      }),
      api<StoreInfo>("/api/settings").then(setStore),
    ])
      .catch((e) => toast(e.message, "error"))
      .finally(() => setLoading(false));
  }, [loadProducts, toast]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (categoryId === null || p.categoryId === categoryId) &&
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)),
    );
  }, [products, search, categoryId]);

  const lines = cart
    .map((c) => ({ ...c, product: byId.get(c.productId) }))
    .filter((l): l is CartLine & { product: ProductRow } => !!l.product);

  const subtotal = lines.reduce((s, l) => s + l.product.sellPrice * l.qty, 0);
  const discountNum = Number(discount || 0);
  const total = Math.max(0, subtotal - discountNum);
  const paidNum = Number(paid || 0);
  const change = paidNum - total;

  function addToCart(p: ProductRow) {
    if (p.stock <= 0) return toast(`Stok "${p.name}" habis`, "error");
    setError("");
    setCart((cur) => {
      const ex = cur.find((c) => c.productId === p.id);
      if (!ex) return [...cur, { productId: p.id, qty: 1 }];
      if (ex.qty >= p.stock) {
        toast(`Qty "${p.name}" sudah mencapai stok tersedia (${p.stock})`, "error");
        return cur;
      }
      return cur.map((c) => (c.productId === p.id ? { ...c, qty: c.qty + 1 } : c));
    });
  }

  function setQty(productId: number, qty: number) {
    const p = byId.get(productId);
    if (!p) return;
    if (!Number.isFinite(qty) || qty < 1) return setCart((c) => c.filter((x) => x.productId !== productId));
    if (qty > p.stock) {
      toast(`Qty "${p.name}" tidak boleh melebihi stok (${p.stock})`, "error");
      qty = p.stock;
    }
    setCart((c) => c.map((x) => (x.productId === productId ? { ...x, qty } : x)));
  }

  function onSearchEnter() {
    const q = search.trim().toLowerCase();
    if (!q) return;
    const exact = products.find((p) => p.sku.toLowerCase() === q);
    const target = exact ?? (visible.length === 1 ? visible[0] : undefined);
    if (target) {
      addToCart(target);
      setSearch("");
    }
  }

  function reset() {
    setSearch("");
    setCategoryId(null);
    searchRef.current?.focus();
  }

  const customerName = customers.find((c) => String(c.id) === customerId)?.name ?? "Pelanggan Umum";

  function buildPreview(): Receipt | null {
    if (!store || lines.length === 0) return null;
    return {
      invoiceNo: "PRATINJAU",
      createdAt: new Date().toISOString(),
      cashier: user.name,
      customer: customerName,
      items: lines.map((l) => ({ name: l.product.name, qty: l.qty, unit: l.product.unit, price: l.product.sellPrice, subtotal: l.product.sellPrice * l.qty })),
      subtotal,
      discount: discountNum,
      total,
      paid: paidNum,
      changeAmount: Math.max(0, change),
      paymentMethod: "tunai",
      store,
    };
  }

  function validateCart(): string | null {
    if (lines.length === 0) return "Keranjang belanja masih kosong";
    for (const l of lines) {
      if (l.qty > l.product.stock) return `Qty "${l.product.name}" melebihi stok tersedia`;
    }
    if (discountNum > subtotal) return "Diskon tidak boleh melebihi subtotal";
    if (paid === "" || paidNum < total) return "Uang bayar harus lebih besar atau sama dengan total akhir";
    const v = validate(checkoutSchema, {
      customerId: customerId ? Number(customerId) : null,
      items: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
      discount: discountNum,
      paid: paidNum,
    });
    return v.ok ? null : v.error;
  }

  async function checkout() {
    const err = validateCart();
    setError(err ?? "");
    if (err) return;
    setSubmitting(true);
    try {
      const r = await api<Receipt>("/api/transactions", {
        body: {
          customerId: customerId ? Number(customerId) : null,
          items: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
          discount: discountNum,
          paid: paidNum,
        },
      });
      setReceipt(r);
      setCart([]);
      setDiscount("");
      setPaid("");
      setCustomerId(String(customers.find((c) => c.isDefault)?.id ?? ""));
      toast(`Transaksi ${r.invoiceNo} berhasil disimpan`);
      await loadProducts();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan transaksi");
      await loadProducts().catch(() => {});
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner />;

  return (
    <div className="mx-auto grid max-w-[1400px] gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* Kolom kiri: katalog produk */}
      <div className="min-w-0">
        <Card className="p-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <ScanBarcode className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600" />
              <input
                ref={searchRef}
                className={inputCls + " h-11 pl-11"}
                placeholder="Cari nama produk atau scan kode SKU / Barcode (cth: SKU-001)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onSearchEnter()}
                autoFocus
              />
            </div>
            <Button variant="outline" className="h-11" onClick={reset}>
              Reset
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip active={categoryId === null} onClick={() => setCategoryId(null)}>
              Semua
            </Chip>
            {categories.map((c) => (
              <Chip key={c.id} active={categoryId === c.id} onClick={() => setCategoryId(c.id)}>
                {c.name}
              </Chip>
            ))}
          </div>
        </Card>

        {visible.length === 0 ? (
          <Empty>Produk tidak ditemukan.</Empty>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((p) => {
              const out = p.stock <= 0;
              const low = !out && p.stock <= p.minStock;
              const inCart = cart.find((c) => c.productId === p.id)?.qty ?? 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={out}
                  onClick={() => addToCart(p)}
                  className={cn(
                    "flex flex-col rounded-xl border bg-white p-4 text-left shadow-sm transition",
                    out ? "cursor-not-allowed border-slate-200 opacity-60" : "border-slate-200 hover:border-teal-700 hover:shadow-md",
                    inCart > 0 && "border-teal-700 ring-1 ring-teal-700",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{p.sku}</span>
                    {out ? <Badge tone="red">Habis</Badge> : low ? <Badge tone="amber">Menipis: {p.stock}</Badge> : <Badge tone="green">Stok: {p.stock}</Badge>}
                  </div>
                  <p className="mt-3 font-semibold leading-snug text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500">{p.categoryName}</p>
                  <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-3">
                    <span className="mt-3 text-lg font-bold text-teal-800">{rupiah(p.sellPrice)}</span>
                    <span className="text-xs text-slate-500">/ {p.unit}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Kolom kanan: keranjang */}
      <div>
        <Card className="p-5 xl:sticky xl:top-24">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <ShoppingCart className="h-5 w-5 text-teal-700" /> Keranjang Belanja
            </h3>
            <button
              type="button"
              disabled={lines.length === 0}
              onClick={() => setReceipt(buildPreview())}
              className="flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileText className="h-4 w-4" /> Pratinjau Struk
            </button>
          </div>

          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Pilih Pelanggan</span>
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </label>

          <div className="mt-3 max-h-64 divide-y divide-slate-100 overflow-y-auto">
            {lines.length === 0 ? (
              <Empty>Keranjang kosong. Pilih produk di sebelah kiri.</Empty>
            ) : (
              lines.map((l) => (
                <div key={l.productId} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{l.product.name}</p>
                    <p className="text-xs text-slate-500">
                      {rupiah(l.product.sellPrice)} × {l.qty} = {rupiah(l.product.sellPrice * l.qty)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 hover:bg-slate-50" onClick={() => setQty(l.productId, l.qty - 1)} aria-label="Kurangi">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      className="h-7 w-11 rounded border border-slate-300 text-center text-sm"
                      inputMode="numeric"
                      value={l.qty}
                      onChange={(e) => setQty(l.productId, Number(digitsOnly(e.target.value)))}
                    />
                    <button className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 hover:bg-slate-50" onClick={() => setQty(l.productId, l.qty + 1)} aria-label="Tambah">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button className="ml-1 text-red-600 hover:text-red-700" onClick={() => setCart((c) => c.filter((x) => x.productId !== l.productId))} aria-label="Hapus item">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-semibold">{rupiah(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-600">Diskon (Rp)</span>
              <input className={inputCls + " w-36 text-right"} inputMode="numeric" placeholder="0" value={discount} onChange={(e) => setDiscount(digitsOnly(e.target.value))} />
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="font-bold text-slate-900">Total Akhir</span>
              <span className="text-3xl font-bold text-teal-800">{rupiah(total)}</span>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">Pembayaran Tunai (Rp)</span>
              <input className={inputCls + " h-11 text-right text-lg"} inputMode="numeric" placeholder="0" value={paid} onChange={(e) => setPaid(digitsOnly(e.target.value))} />
            </label>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={total === 0} onClick={() => setPaid(String(total))}>
                Uang Pas
              </Button>
              {[50000, 100000].map((n) => (
                <Button key={n} size="sm" variant="outline" disabled={total === 0} onClick={() => setPaid(String(n))}>
                  {n / 1000}rb
                </Button>
              ))}
            </div>
            <div className={cn("flex items-center justify-between rounded-lg border px-3 py-2.5", change < 0 && paid !== "" ? "border-red-200 bg-red-50 text-red-700" : "border-teal-200 bg-teal-50 text-teal-900")}>
              <span className="text-sm font-semibold">{change < 0 && paid !== "" ? "Kurang Bayar" : "Uang Kembalian"}</span>
              <span className="text-xl font-bold">{rupiah(paid === "" ? 0 : Math.abs(change))}</span>
            </div>
            <FormError message={error} />
            <Button size="lg" className="w-full" loading={submitting} disabled={lines.length === 0} onClick={checkout}>
              <Printer className="h-5 w-5" /> Selesaikan &amp; Cetak Struk
            </Button>
          </div>
        </Card>
      </div>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold transition", active ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50")}
    >
      {children}
    </button>
  );
}
