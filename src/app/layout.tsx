import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "PT. MAKMUR JAYA — Sistem Point of Sales",
  description: "Sistem POS dan manajemen operasional toko kelontong PT. Makmur Jaya.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}
