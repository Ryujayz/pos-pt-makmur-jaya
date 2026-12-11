"use client";

import { Download, Printer } from "lucide-react";
import { Button, Modal } from "@/components/ui";
import { downloadFile } from "@/lib/client";
import { formatDateTime, rupiah } from "@/lib/format";
import type { Receipt } from "@/lib/types";

const W = 32;
const line = (l: string, r: string) => l + " ".repeat(Math.max(1, W - l.length - r.length)) + r;
const center = (s: string) => " ".repeat(Math.max(0, Math.floor((W - s.length) / 2))) + s;

function wrap(s: string, width = W): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of s.split(/\s+/)) {
    if ((cur + " " + w).trim().length > width) {
      out.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out;
}

export function receiptToText(r: Receipt): string {
  const hr = "-".repeat(W);
  const out: string[] = [
    center(r.store.name),
    ...wrap(r.store.address).map(center),
    ...(r.store.phone ? [center("Telp. " + r.store.phone)] : []),
    hr,
    line("No", r.invoiceNo),
    line("Waktu", formatDateTime(r.createdAt)),
    line("Kasir", r.cashier),
    line("Pelanggan", r.customer),
    hr,
  ];
  for (const it of r.items) {
    out.push(it.name);
    out.push(line(`  ${it.qty} x ${rupiah(it.price)}`, rupiah(it.subtotal)));
  }
  out.push(hr, line("Subtotal", rupiah(r.subtotal)));
  if (r.discount > 0) out.push(line("Diskon", "-" + rupiah(r.discount)));
  out.push(line("TOTAL", rupiah(r.total)), line("Tunai", rupiah(r.paid)), line("Kembalian", rupiah(r.changeAmount)), hr);
  out.push(...wrap(r.store.footerNote).map(center));
  return out.join("\n");
}

export function ReceiptModal({ receipt, onClose }: { receipt: Receipt | null; onClose: () => void }) {
  if (!receipt) return null;
  const draft = receipt.invoiceNo === "PRATINJAU";
  return (
    <Modal
      open
      title={draft ? "Pratinjau Struk" : "Struk Transaksi"}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={() => downloadFile(`struk-${receipt.invoiceNo}.txt`, receiptToText(receipt))}>
            <Download className="h-4 w-4" /> Unduh
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Cetak
          </Button>
        </>
      }
    >
      <div id="receipt-print" className="mx-auto w-full max-w-[300px] bg-white font-mono text-[12px] leading-5 text-black">
        <div className="text-center">
          <p className="text-sm font-bold">{receipt.store.name}</p>
          {receipt.store.address && <p>{receipt.store.address}</p>}
          {receipt.store.phone && <p>Telp. {receipt.store.phone}</p>}
        </div>
        <hr className="my-2 border-dashed border-black" />
        <Row l="No" r={receipt.invoiceNo} />
        <Row l="Waktu" r={formatDateTime(receipt.createdAt)} />
        <Row l="Kasir" r={receipt.cashier} />
        <Row l="Pelanggan" r={receipt.customer} />
        <hr className="my-2 border-dashed border-black" />
        {receipt.items.map((it, i) => (
          <div key={i} className="mb-1">
            <p>{it.name}</p>
            <Row l={`  ${it.qty} ${it.unit} x ${rupiah(it.price)}`} r={rupiah(it.subtotal)} />
          </div>
        ))}
        <hr className="my-2 border-dashed border-black" />
        <Row l="Subtotal" r={rupiah(receipt.subtotal)} />
        {receipt.discount > 0 && <Row l="Diskon" r={"-" + rupiah(receipt.discount)} />}
        <Row l="TOTAL" r={rupiah(receipt.total)} bold />
        <Row l="Tunai" r={rupiah(receipt.paid)} />
        <Row l="Kembalian" r={rupiah(receipt.changeAmount)} />
        <hr className="my-2 border-dashed border-black" />
        <p className="text-center">{receipt.store.footerNote}</p>
      </div>
    </Modal>
  );
}

function Row({ l, r, bold }: { l: string; r: string; bold?: boolean }) {
  return (
    <div className={"flex justify-between gap-2 " + (bold ? "font-bold" : "")}>
      <span className="whitespace-pre-wrap">{l}</span>
      <span className="text-right">{r}</span>
    </div>
  );
}
