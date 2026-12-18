"use client";

import { WifiOff } from "lucide-react";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";

export function OfflineIndicator() {
  const { isOnline } = useNetworkStatus();

  if (isOnline) {
    return null;
  }

  return (
    <output
      aria-live="polite"
      className="flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
      <span>
        Anda sedang offline — aksi simpan &amp; transaksi keuangan dinonaktifkan
        sementara hingga koneksi kembali.
      </span>
    </output>
  );
}
