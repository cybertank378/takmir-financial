"use client";

import { Download, Share, X } from "lucide-react";
import { usePwaInstall } from "@/shared/lib/pwa/usePwaInstall";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";

export function PwaInstallBanner() {
  const {
    canPromptInstall,
    isIosSafari,
    shouldShowBanner,
    promptInstall,
    dismissBanner,
  } = usePwaInstall();

  if (!shouldShowBanner) {
    return null;
  }

  return (
    <div className="px-3 pt-3 sm:px-4 lg:hidden">
      <Card className="flex flex-col gap-3 border-emerald-200 bg-emerald-50/90 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm font-bold text-emerald-950">
            Pasang TakmirAmanah di Layar Utama
          </p>
          {isIosSafari && !canPromptInstall ? (
            <p className="flex items-center gap-1 text-xs text-emerald-800">
              <Share className="h-3.5 w-3.5 shrink-0" />
              <span>
                Ketuk tombol <strong>Bagikan (Share)</strong> lalu pilih{" "}
                <strong>Tambah ke Layar Utama</strong>.
              </span>
            </p>
          ) : (
            <p className="text-xs text-emerald-800">
              Akses cepat pembukuan kas masjid &amp; unggah kwitansi langsung
              dari HP/Tablet.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canPromptInstall ? (
            <Button
              type="button"
              size="sm"
              variant="filled"
              color="primary"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => void promptInstall()}
              className="min-h-11 flex-1 sm:flex-none"
            >
              Pasang Aplikasi
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={dismissBanner}
            aria-label="Tutup banner pemasangan"
            className="min-h-11 min-w-11"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
}
