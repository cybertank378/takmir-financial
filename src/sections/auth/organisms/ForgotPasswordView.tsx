"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ForgotPasswordRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { ForgotPasswordFormView } from "@/sections/auth/molecules/ForgotPasswordFormView";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export function ForgotPasswordView() {
  const router = useRouter();
  const { forgotPassword, isLoading } = useAuthApi();
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (payload: ForgotPasswordRequestDTO) => {
    try {
      const res = await forgotPassword(payload);
      const msg =
        res.message || "Tautan reset kata sandi telah dikirim ke email Anda.";
      setSentMessage(msg);
      showSuccessToast(msg);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengirim permintaan reset kata sandi.";
      showErrorToast(message);
    }
  };

  if (sentMessage) {
    return (
      <Card elevated className="w-full max-w-md text-center">
        <div className="flex flex-col items-center space-y-4 py-4">
          <StatusPill label="Email Terkirim" tone="emerald" />
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
            Periksa Kotak Masuk Anda
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            {sentMessage}
          </p>
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => router.push(ROUTES.LOGIN)}
            className="w-full"
          >
            Kembali ke Halaman Masuk
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card elevated className="w-full max-w-md">
      <ForgotPasswordFormView isLoading={isLoading} onSubmit={handleSubmit} />
    </Card>
  );
}
