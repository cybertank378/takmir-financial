"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { LoginRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { LoginFormView } from "@/sections/auth/molecules/LoginFormView";
import { ROUTES } from "@/shared/constants/routes";
import { Card } from "@/shared-ui/components/Card";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

function LoginViewInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading } = useAuthApi();

  const handleLogin = async (payload: LoginRequestDTO) => {
    try {
      await login(payload);
      showSuccessToast("Login berhasil. Mengalihkan ke dashboard...");
      const redirectTo = searchParams.get("redirect");
      const safeTarget = redirectTo?.startsWith("/dashboard")
        ? redirectTo
        : ROUTES.DASHBOARD;
      router.push(safeTarget);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Login gagal. Periksa kembali email dan kata sandi Anda.";
      showErrorToast(message);
    }
  };

  return (
    <Card elevated className="w-full max-w-md">
      <LoginFormView isLoading={isLoading} onSubmit={handleLogin} />
    </Card>
  );
}

export function LoginView() {
  return (
    <Suspense
      fallback={
        <Card elevated className="w-full max-w-md">
          <div className="h-64 animate-pulse rounded-lg bg-slate-100" />
        </Card>
      }
    >
      <LoginViewInner />
    </Suspense>
  );
}
