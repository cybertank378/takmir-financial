"use client";

import { Download, Printer, Receipt } from "lucide-react";
import type { DonationReceiptResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Modal } from "@/shared-ui/components/Modal";
import Skeleton from "@/shared-ui/components/Skeleton";

export interface DonationReceiptModalProps {
  readonly open: boolean;
  readonly receipt: DonationReceiptResponseDTO | null;
  readonly isLoading?: boolean;
  readonly onClose: () => void;
}

export function DonationReceiptModal({
  open,
  receipt,
  isLoading = false,
  onClose,
}: DonationReceiptModalProps) {
  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (!receipt) return;
    const lines = [
      "=== KWITANSI DONASI RESMI MASJID (TakmirAmanah) ===",
      `Nomor Kwitansi : ${receipt.receiptNumber}`,
      `Masjid         : ${receipt.mosqueName}`,
      ...(receipt.mosqueAddress
        ? [`Alamat         : ${receipt.mosqueAddress}`]
        : []),
      `Donatur        : ${receipt.donorName}`,
      `Kampanye       : ${receipt.campaignTitle}`,
      `Pos Dana ISAK35: ${receipt.fundName} (${
        receipt.fundRestrictionType === "RESTRICTED"
          ? "Dana Terikat"
          : "Dana Tidak Terikat"
      })`,
      `Nominal        : ${receipt.formattedAmount}`,
      `Metode Bayar   : ${receipt.paymentMethod === "QRIS" ? "QRIS" : "Virtual Account"}`,
      `Tanggal Bayar  : ${new Date(receipt.paidAt).toLocaleString("id-ID")}`,
      "Diterbitkan melalui TakmirAmanah • Ekosistem TakmirDigital · LTMNU Kota Tangerang",
      "===================================================",
    ].join("\n");

    const blob = new Blob([`\uFEFF${lines}`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kwitansi-${receipt.receiptNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal open={open} onClose={onClose} title="Kwitansi Digital Donatur">
      {isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton height={56} />
          <Skeleton height={140} />
          <Skeleton height={44} />
        </div>
      ) : receipt ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-[#059669]" />
                <div>
                  <p className="text-sm font-bold text-[#065F46]">
                    {receipt.mosqueName}
                  </p>
                  {receipt.mosqueAddress && (
                    <p className="text-xs text-slate-600">
                      {receipt.mosqueAddress}
                    </p>
                  )}
                </div>
              </div>
              <Badge color="success" variant="soft">
                LUNAS
              </Badge>
            </div>

            <div className="mt-4 border-t border-emerald-200/80 pt-3">
              <p className="text-xs font-medium text-slate-500">
                Nomor Kwitansi Resmi
              </p>
              <p className="font-mono text-sm font-semibold text-slate-900">
                {receipt.receiptNumber}
              </p>
              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                Diterbitkan resmi melalui TakmirAmanah (ISAK 35)
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-slate-500">Donatur</span>
              <span className="text-right font-semibold text-slate-900">
                {receipt.donorName}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-slate-500">Kampanye</span>
              <span className="text-right font-medium text-slate-800">
                {receipt.campaignTitle}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-slate-500">Dana Tujuan ISAK 35</span>
              <div className="flex items-center gap-1.5">
                <span className="font-medium text-slate-800">
                  {receipt.fundName}
                </span>
                <Badge
                  color={
                    receipt.fundRestrictionType === "RESTRICTED"
                      ? "warning"
                      : "success"
                  }
                  variant="soft"
                >
                  {receipt.fundRestrictionType === "RESTRICTED"
                    ? "Dana Terikat"
                    : "Dana Tidak Terikat"}
                </Badge>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="font-medium text-slate-600">Nominal Donasi</span>
              <span className="font-mono text-lg font-bold text-[#065F46] tabular-nums">
                {receipt.formattedAmount}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-slate-500">Metode &amp; Waktu</span>
              <span className="text-right font-mono text-xs text-slate-600 tabular-nums">
                {receipt.paymentMethod === "QRIS" ? "QRIS" : "VA"} ·{" "}
                {new Date(receipt.paidAt).toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end print:hidden">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="min-h-11 w-full sm:w-auto"
            >
              Tutup
            </Button>
            <Button
              type="button"
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleDownload}
              className="min-h-11 w-full sm:w-auto"
            >
              Unduh
            </Button>
            <Button
              type="button"
              variant="primary"
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={handlePrint}
              className="min-h-11 w-full sm:w-auto"
            >
              Cetak Kwitansi
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
