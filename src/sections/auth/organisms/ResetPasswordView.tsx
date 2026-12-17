"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { ResetPasswordRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { ResetPasswordFormView } from "@/sections/auth/molecules/ResetPasswordFormView";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

function ResetPasswordViewInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { resetPassword, isLoading } = useAuthApi();

  const handleSubmit = async (payload: ResetPasswordRequestDTO) => {
    try {
      await resetPassword(payload);
      showSuccessToast(
        "Kata sandi berhasil diperbarui. Silakan masuk kembali.",
      );
      router.push(ROUTES.LOGIN);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengatur ulang kata sandi.";
      showErrorToast(message);
    }
  };

  if (!token) {
    return (
      <Card elevated className="w-full max-w-md text-center">
        <div className="space-y-4 py-4">
          <h1 className="text-lg font-bold text-[var(--color-text-primary)]">
            Tautan Reset Tidak Valid
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Token reset kata sandi tidak ditemukan atau sudah kedaluwarsa.
          </p>
          <Button
            type="button"
            variant="primary"
            onClick={() => router.push(ROUTES.FORGOT_PASSWORD)}
            className="w-full"
          >
            Minta Tautan Baru
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card elevated className="w-full max-w-md">
      <ResetPasswordFormView
        token={token}
        isLoading={isLoading}
        onSubmit={handleSubmit}
      />
    </Card>
  );
}

export function ResetPasswordView() {
  return (
    <Suspense
      fallback={
        <Card elevated className="w-full max-w-md">
          <div className="h-56 animate-pulse rounded-lg bg-slate-100" />
        </Card>
      }
    >
      <ResetPasswordViewInner />
    </Suspense>
  );
}
