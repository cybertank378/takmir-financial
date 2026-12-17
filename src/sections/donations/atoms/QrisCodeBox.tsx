"use client";

import { Check, Copy, Download, ExternalLink, QrCode } from "lucide-react";
import { useState } from "react";
import type { DonationStatus } from "@/modules/donations/domain/entities/DonationEntity";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import {
  StatusPill,
  type StatusPillTone,
} from "@/shared-ui/components/StatusPill";
import { showSuccessToast } from "@/shared-ui/components/Toast";

export interface QrisCodeBoxProps {
  readonly qrString?: string | null;
  readonly paymentUrl?: string | null;
  readonly formattedAmount: string;
  readonly status: DonationStatus;
  readonly expiresAt?: string | null;
  readonly campaignTitle: string;
}

const STATUS_META: Record<
  DonationStatus,
  { readonly label: string; readonly tone: StatusPillTone }
> = {
  PENDING: { label: "Menunggu Pembayaran", tone: "amber" },
  PAID: { label: "Lunas / Diterima", tone: "emerald" },
  EXPIRED: { label: "Kedaluwarsa", tone: "slate" },
  FAILED: { label: "Gagal", tone: "red" },
};

export function QrisCodeBox({
  qrString,
  paymentUrl,
  formattedAmount,
  status,
  expiresAt,
  campaignTitle,
}: QrisCodeBoxProps) {
  const [copied, setCopied] = useState(false);
  const statusMeta = STATUS_META[status];
  const codeToCopy = qrString || paymentUrl || "";

  const handleCopy = async () => {
    if (!codeToCopy) return;
    await navigator.clipboard.writeText(codeToCopy);
    setCopied(true);
    showSuccessToast("Kode pembayaran berhasil disalin.");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPayload = () => {
    if (!codeToCopy) return;
    const blob = new Blob([codeToCopy], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `qris-${campaignTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-4">
        <div className="flex items-center gap-2">
          <QrCode className="h-5 w-5 text-emerald-700" />
          <h3 className="text-base font-bold text-[var(--color-text-primary)]">
            Pembayaran QRIS Masjid
          </h3>
        </div>
        <StatusPill tone={statusMeta.tone} label={statusMeta.label} />
      </div>

      <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 p-5 text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
          Total Donasi
        </p>
        <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-800">
          {formattedAmount}
        </p>
        <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
          {campaignTitle}
        </p>

        {qrString ? (
          <div className="mx-auto mt-4 max-w-xs rounded-lg border border-[var(--color-border)] bg-white p-4 shadow-sm">
            <QrCode className="mx-auto h-32 w-32 text-[var(--color-text-primary)]" />
            <p className="mt-3 break-all font-mono text-[10px] leading-relaxed text-[var(--color-text-muted)]">
              {qrString.slice(0, 96)}
              {qrString.length > 96 ? "..." : ""}
            </p>
          </div>
        ) : null}

        {expiresAt && status === "PENDING" ? (
          <p className="mt-3 font-mono text-xs tabular-nums text-amber-700">
            Berlaku hingga: {new Date(expiresAt).toLocaleString("id-ID")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        {codeToCopy ? (
          <Button
            type="button"
            variant="filled"
            color="primary"
            onClick={() => void handleCopy()}
            leftIcon={
              copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )
            }
            className="min-h-11 w-full flex-1"
          >
            {copied ? "Tersalin" : "Salin Kode Bayar"}
          </Button>
        ) : null}

        {codeToCopy ? (
          <Button
            type="button"
            variant="outline"
            onClick={handleDownloadPayload}
            leftIcon={<Download className="h-4 w-4" />}
            className="min-h-11 w-full sm:w-auto"
          >
            Unduh QRIS
          </Button>
        ) : null}

        {paymentUrl ? (
          <a
            href={paymentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto"
          >
            <Button
              type="button"
              variant="outline"
              rightIcon={<ExternalLink className="h-4 w-4" />}
              className="min-h-11 w-full"
            >
              Buka Halaman Bayar
            </Button>
          </a>
        ) : null}
      </div>
    </Card>
  );
}
