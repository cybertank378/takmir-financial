"use client";

import { CheckCircle2, MailCheck, XCircle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

function VerifyEmailViewInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { verifyEmail, isLoading } = useAuthApi();
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState(
    "Memverifikasi tautan email pengurus Anda...",
  );

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Token verifikasi tidak ditemukan pada tautan.");
      return;
    }

    let cancelled = false;
    verifyEmail({ token })
      .then((res) => {
        if (cancelled) return;
        setStatus("success");
        setMessage(res.message || "Email Anda berhasil diverifikasi.");
        showSuccessToast("Email berhasil diverifikasi.");
      })
      .catch((err) => {
        if (cancelled) return;
        const errMsg =
          err instanceof Error ? err.message : "Token verifikasi tidak valid.";
        setStatus("error");
        setMessage(errMsg);
        showErrorToast(errMsg);
      });

    return () => {
      cancelled = true;
    };
  }, [token, verifyEmail]);

  return (
    <Card elevated className="w-full max-w-md text-center">
      <div className="flex flex-col items-center space-y-4 py-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-[var(--color-primary-600)]">
          {status === "success" ? (
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          ) : status === "error" ? (
            <XCircle className="h-8 w-8 text-red-600" />
          ) : (
            <MailCheck className="h-8 w-8" />
          )}
        </div>

        <StatusPill
          label={
            status === "success"
              ? "Terverifikasi"
              : status === "error"
                ? "Verifikasi Gagal"
                : "Memproses"
          }
          tone={
            status === "success"
              ? "emerald"
              : status === "error"
                ? "red"
                : "amber"
          }
        />

        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Verifikasi Email Pengurus
        </h1>
        <p className="text-sm text-[var(--color-text-muted)]">{message}</p>

        <Button
          type="button"
          variant="primary"
          size="lg"
          loading={isLoading}
          onClick={() => router.push(ROUTES.LOGIN)}
          className="w-full"
        >
          Lanjut ke Halaman Masuk
        </Button>
      </div>
    </Card>
  );
}

export function VerifyEmailView() {
  return (
    <Suspense
      fallback={
        <Card elevated className="w-full max-w-md">
          <div className="h-48 animate-pulse rounded-lg bg-slate-100" />
        </Card>
      }
    >
      <VerifyEmailViewInner />
    </Suspense>
  );
}
