"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";

export default function OfflinePage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--color-bg-canvas)] px-4 py-8">
      <Card className="w-full max-w-md space-y-5 p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <WifiOff className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
            Koneksi Internet Terputus
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Demi keamanan data keuangan masjid, transaksi dan laporan hanya
            dapat diakses saat perangkat terhubung ke internet.
          </p>
        </div>

        <Button
          type="button"
          variant="filled"
          color="primary"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => window.location.reload()}
          className="min-h-11 w-full"
        >
          Coba Muat Ulang
        </Button>
      </Card>
    </div>
  );
}
