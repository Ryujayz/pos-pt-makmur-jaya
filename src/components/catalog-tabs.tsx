import Link from "next/link";

export function CatalogTabs({ active }: { active: "produk" | "kategori" }) {
  const cls = (a: boolean) =>
    "rounded-md px-4 py-1.5 text-sm font-semibold " +
    (a ? "bg-white text-teal-800 shadow-sm" : "text-slate-600 hover:text-slate-900");
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
      <Link href="/produk" className={cls(active === "produk")}>
        Daftar Produk
      </Link>
      <Link href="/kategori" className={cls(active === "kategori")}>
        Daftar Kategori
      </Link>
    </div>
  );
}
