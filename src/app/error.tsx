"use client";

import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";

export interface GlobalAppErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function AppErrorPage({ error, reset }: GlobalAppErrorProps) {
  useEffect(() => {
    // Biarkan digest tersedia untuk diagnostik tanpa membocorkan stack ke user
    void error;
  }, [error]);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--color-bg-canvas,#F8FAFC)] px-4 py-10">
      <Card className="w-full max-w-lg space-y-5 p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
          <AlertTriangle className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <div className="flex justify-center">
            <Badge color="error" variant="soft">
              Gangguan Sementara Sistem
            </Badge>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Terjadi Kendala saat Memuat Halaman
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Layanan backend atau sesi halaman mengalami gangguan sementara. Data
            keuangan masjid tetap aman dan tidak berubah.
          </p>
          {error.digest ? (
            <p className="font-mono text-xs text-slate-400">
              Kode Referensi: {error.digest}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button
            type="button"
            variant="filled"
            color="primary"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => reset()}
            className="min-h-11"
          >
            Coba Muat Ulang
          </Button>
          <Link href={ROUTES.HOME}>
            <Button
              type="button"
              variant="outline"
              color="secondary"
              leftIcon={<Home className="h-4 w-4" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Kembali ke Beranda
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
