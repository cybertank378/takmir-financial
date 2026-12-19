"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ChangePasswordFormView,
  type ChangePasswordPayload,
} from "@/sections/auth/molecules/ChangePasswordFormView";
import { ROUTES } from "@/shared/constants/routes";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";
import { Card } from "@/shared-ui/components/Card";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

const accountApi = createApiExecutor("/api/auth");

export function ChangePasswordSection() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (payload: ChangePasswordPayload) => {
    setIsLoading(true);
    try {
      await accountApi.post("/change-password", payload);
      showSuccessToast("Kata sandi berhasil diperbarui.");
      router.push(ROUTES.DASHBOARD);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memperbarui kata sandi.";
      showErrorToast(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card elevated className="w-full max-w-md">
      <ChangePasswordFormView isLoading={isLoading} onSubmit={handleSubmit} />
    </Card>
  );
}
