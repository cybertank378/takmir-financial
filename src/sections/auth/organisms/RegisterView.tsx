"use client";

import { useRouter } from "next/navigation";
import type { RegisterTenantRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { RegisterTenantFormView } from "@/sections/auth/molecules/RegisterTenantFormView";
import { ROUTES } from "@/shared/constants/routes";
import { Card } from "@/shared-ui/components/Card";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export function RegisterView() {
  const router = useRouter();
  const { register, isLoading } = useAuthApi();

  const handleRegister = async (payload: RegisterTenantRequestDTO) => {
    try {
      await register(payload);
      showSuccessToast(
        "Pendaftaran masjid berhasil. Selamat datang di MasjidFin!",
      );
      router.push(ROUTES.DASHBOARD);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Pendaftaran gagal. Silakan periksa data Anda.";
      showErrorToast(message);
    }
  };

  return (
    <Card elevated className="w-full max-w-lg">
      <RegisterTenantFormView isLoading={isLoading} onSubmit={handleRegister} />
    </Card>
  );
}
