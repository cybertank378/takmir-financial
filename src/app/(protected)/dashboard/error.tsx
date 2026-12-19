"use client";

import { AlertTriangle, LayoutDashboard, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";

export interface DashboardErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function DashboardErrorPage({
  error,
  reset,
}: DashboardErrorProps) {
  useEffect(() => {
    void error;
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center py-8">
      <Card className="w-full max-w-lg space-y-5 p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <div className="flex justify-center">
            <Badge color="warning" variant="soft">
              Layanan Sedang Tidak Merespons
            </Badge>
          </div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
            Gagal Memuat Modul Dashboard
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            {error.message ||
              "Terjadi gangguan koneksi ke layanan microservice backend. Silakan coba muat ulang beberapa saat lagi."}
          </p>
          {error.digest ? (
            <p className="font-mono text-xs text-slate-400">
              Digest: {error.digest}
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
            Coba Lagi
          </Button>
          <Link href={ROUTES.DASHBOARD}>
            <Button
              type="button"
              variant="outline"
              color="secondary"
              leftIcon={<LayoutDashboard className="h-4 w-4" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Ringkasan Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
