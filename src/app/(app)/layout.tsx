import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { getStoreSettings } from "@/lib/services/store";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const store = await getStoreSettings();
  return (
    <AppShell user={user} storeName={store.name}>
      {children}
    </AppShell>
  );
}
