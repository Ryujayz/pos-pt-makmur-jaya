import { z } from "zod";

// Skema validasi dipakai bersama oleh frontend (form) dan backend (API).

const int = (label: string, min = 0) =>
  z.coerce
    .number({ error: `${label} harus berupa angka` })
    .int(`${label} harus berupa bilangan bulat`)
    .min(min, `${label} tidak boleh kurang dari ${min}`)
    .max(2_000_000_000, `${label} terlalu besar`);

const text = (label: string, min = 1, max = 100) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(min, min === 1 ? `${label} wajib diisi` : `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`);

const optionalText = (max = 200) =>
  z.string().trim().max(max, `Maksimal ${max} karakter`).default("");

export const loginSchema = z.object({
  username: text("Username", 1, 50),
  password: z.string({ error: "Password wajib diisi" }).min(1, "Password wajib diisi").max(100),
});

export const categorySchema = z.object({
  name: text("Nama kategori", 2, 50),
  description: optionalText(200),
});

export const productSchema = z
  .object({
    sku: text("SKU", 1, 40),
    name: text("Nama produk", 2, 120),
    categoryId: int("Kategori", 1),
    unit: text("Satuan", 1, 20),
    buyPrice: int("Harga beli"),
    sellPrice: int("Harga jual", 1),
    stock: int("Stok").default(0),
    minStock: int("Stok minimum").default(0),
    isActive: z.boolean().default(true),
  })
  .refine((v) => v.sellPrice >= v.buyPrice, {
    path: ["sellPrice"],
    message: "Harga jual tidak boleh lebih kecil dari harga beli",
  });

export const customerSchema = z.object({
  name: text("Nama pelanggan", 2, 80),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{0,20}$/, "No. telepon hanya boleh berisi angka, spasi, + dan -")
    .default(""),
  address: optionalText(200),
});

const username = z
  .string({ error: "Username wajib diisi" })
  .trim()
  .regex(/^[a-zA-Z0-9._]{3,30}$/, "Username 3-30 karakter (huruf, angka, titik, underscore)");

export const userCreateSchema = z.object({
  name: text("Nama lengkap", 2, 80),
  username,
  password: z.string({ error: "Password wajib diisi" }).min(6, "Password minimal 6 karakter").max(100),
  role: z.enum(["admin", "kasir"], { error: "Peran tidak valid" }),
  isActive: z.boolean().default(true),
});

export const userUpdateSchema = z.object({
  name: text("Nama lengkap", 2, 80),
  username,
  password: z
    .string()
    .max(100)
    .refine((v) => v === "" || v.length >= 6, "Password minimal 6 karakter")
    .default(""),
  role: z.enum(["admin", "kasir"], { error: "Peran tidak valid" }),
  isActive: z.boolean().default(true),
});

export const settingsSchema = z.object({
  name: text("Nama toko", 2, 80),
  address: optionalText(250),
  phone: optionalText(30),
  footerNote: optionalText(250),
});

export const stockSchema = z
  .object({
    productId: int("Produk", 1),
    type: z.enum(["masuk", "penyesuaian"], { error: "Jenis tidak valid" }),
    qty: int("Jumlah", -1_000_000).refine((v) => v !== 0, "Jumlah tidak boleh 0"),
    note: optionalText(200),
  })
  .refine((v) => v.type !== "masuk" || v.qty > 0, {
    path: ["qty"],
    message: "Jumlah stok masuk harus lebih dari 0",
  });

export const checkoutSchema = z.object({
  customerId: z.coerce.number().int().min(1).nullable().optional(),
  items: z
    .array(
      z.object({
        productId: int("Produk", 1),
        qty: int("Qty", 1),
      }),
    )
    .min(1, "Keranjang belanja masih kosong"),
  discount: int("Diskon").default(0),
  paid: int("Uang bayar"),
});

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Input tidak valid";
}

/** Validasi di frontend: kembalikan data hasil parse atau pesan error pertama. */
export function validate<S extends z.ZodType>(
  schema: S,
  data: unknown,
): { ok: true; data: z.output<S> } | { ok: false; error: string } {
  const r = schema.safeParse(data);
  return r.success ? { ok: true, data: r.data } : { ok: false, error: firstError(r.error) };
}
