"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { ResetPasswordRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { AuthShellCard } from "@/sections/auth/molecules/AuthShellCard";
import { ResetPasswordFormView } from "@/sections/auth/molecules/ResetPasswordFormView";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

function ResetPasswordViewInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const initialOtp = searchParams.get("otp") ?? searchParams.get("token") ?? "";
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

  return (
    <AuthShellCard activeTab="none">
      <ResetPasswordFormView
        initialEmail={initialEmail}
        initialOtp={initialOtp}
        isLoading={isLoading}
        onSubmit={handleSubmit}
      />
    </AuthShellCard>
  );
}

export function ResetPasswordView() {
  return (
    <Suspense
      fallback={
        <AuthShellCard activeTab="none" showTenantBadge={false}>
          <Skeleton height={240} />
        </AuthShellCard>
      }
    >
      <ResetPasswordViewInner />
    </Suspense>
  );
}
