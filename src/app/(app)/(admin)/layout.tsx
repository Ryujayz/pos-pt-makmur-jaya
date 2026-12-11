import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Semua halaman di grup ini khusus Admin. Kasir dialihkan ke Dashboard.
export default async function AdminOnlyLayout({ children }: { children: ReactNode }) {
  await requireRole(["admin"]);
  return <>{children}</>;
}
