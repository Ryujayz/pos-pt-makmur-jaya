import { count } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  customers,
  products,
  stockLogs,
  storeSettings,
  users,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";

let seeding: Promise<void> | null = null;

/** Seed data awal (idempotent): akun Admin & Kasir, profil toko, kategori, produk, pelanggan. */
export function ensureSeed(): Promise<void> {
  if (!seeding) {
    seeding = run().catch((e) => {
      seeding = null;
      throw e;
    });
  }
  return seeding;
}

async function run() {
  const [{ value: userCount }] = await db.select({ value: count() }).from(users);
  if (userCount === 0) {
    await db
      .insert(users)
      .values([
        {
          name: "Administrator",
          username: "admin",
          passwordHash: hashPassword("admin123"),
          role: "admin",
        },
        {
          name: "Kasir Utama",
          username: "kasir",
          passwordHash: hashPassword("kasir123"),
          role: "kasir",
        },
      ])
      .onConflictDoNothing();
  }

  const [{ value: settingCount }] = await db.select({ value: count() }).from(storeSettings);
  if (settingCount === 0) {
    await db.insert(storeSettings).values({
      name: "PT. MAKMUR JAYA",
      address: "Jl. Raya Pasar Minggu No. 45, Pasar Minggu, Jakarta Selatan 12520",
      phone: "(021) 7890-1234",
      footerNote: "Terima kasih telah berbelanja di PT. MAKMUR JAYA. Barang yang sudah dibeli tidak dapat ditukar.",
    });
  }

  const [{ value: customerCount }] = await db.select({ value: count() }).from(customers);
  if (customerCount === 0) {
    await db.insert(customers).values([
      { name: "Pelanggan Umum", isDefault: true },
      { name: "Budi Santoso", phone: "0812-3456-7890", address: "Jakarta Selatan" },
      { name: "Siti Aminah", phone: "0857-9012-3456", address: "Warung Bu Siti" },
    ]);
  }

  const [{ value: categoryCount }] = await db.select({ value: count() }).from(categories);
  if (categoryCount === 0) {
    const cats = await db
      .insert(categories)
      .values([
        { name: "Sembako", description: "Kebutuhan pokok sehari-hari" },
        { name: "Minuman", description: "Minuman kemasan dan seduh" },
        { name: "Makanan Ringan", description: "Snack dan mi instan" },
        { name: "Perlengkapan Mandi", description: "Sabun, sampo, pasta gigi" },
        { name: "Bumbu Dapur", description: "Bumbu dan penyedap masakan" },
      ])
      .returning();
    const cid = (n: string) => cats.find((c) => c.name === n)!.id;

    // [sku, nama, kategori, satuan, beli, jual, stok, min]
    const rows: [string, string, string, string, number, number, number, number][] = [
      ["SKU-001", "Beras Pandan Wangi 5kg", "Sembako", "karung", 64000, 72500, 24, 5],
      ["SKU-002", "Minyak Goreng Bimoli 2L", "Sembako", "pouch", 33500, 36000, 18, 6],
      ["SKU-003", "Gula Pasir Gulaku 1kg", "Sembako", "kg", 15500, 17500, 6, 8],
      ["SKU-004", "Teh Botol Sosro 450ml", "Minuman", "pcs", 4800, 6000, 45, 12],
      ["SKU-005", "Indomie Goreng", "Makanan Ringan", "pcs", 2900, 3500, 120, 30],
      ["SKU-006", "Sabun Lifebuoy Total 10", "Perlengkapan Mandi", "pcs", 4300, 5500, 5, 10],
      ["SKU-007", "Aqua Galon 19L (Isi)", "Minuman", "galon", 18000, 21000, 14, 4],
      ["SKU-008", "Chitato Sapi Panggang 68g", "Makanan Ringan", "pcs", 9500, 11500, 8, 10],
      ["SKU-009", "Pepsodent White 190g", "Perlengkapan Mandi", "pcs", 12000, 14500, 22, 6],
      ["SKU-010", "Kecap Manis Bango 520ml", "Bumbu Dapur", "pcs", 21000, 24500, 10, 5],
      ["SKU-011", "Kopi Kapal Api Special 165g", "Minuman", "bungkus", 13500, 16000, 28, 8],
      ["SKU-012", "Telur Ayam Negeri", "Sembako", "kg", 26000, 29000, 0, 5],
      ["SKU-013", "Royco Ayam 9g", "Bumbu Dapur", "pcs", 600, 1000, 150, 40],
      ["SKU-014", "Susu UHT Ultra Milk 1L", "Minuman", "kotak", 16500, 19000, 28, 10],
    ];
    const inserted = await db
      .insert(products)
      .values(
        rows.map(([sku, name, cat, unit, buyPrice, sellPrice, stock, minStock]) => ({
          sku,
          name,
          categoryId: cid(cat),
          unit,
          buyPrice,
          sellPrice,
          stock,
          minStock,
        })),
      )
      .returning();
    await db.insert(stockLogs).values(
      inserted
        .filter((p) => p.stock > 0)
        .map((p) => ({
          productId: p.id,
          type: "masuk" as const,
          qty: p.stock,
          stockBefore: 0,
          stockAfter: p.stock,
          note: "Stok awal",
        })),
    );
  }
}
