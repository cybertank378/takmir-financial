"use client";

import { useRouter } from "next/navigation";
import type { RegisterTenantRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { PublicTenantIdentityDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { AuthShellCard } from "@/sections/auth/molecules/AuthShellCard";
import { RegisterTenantFormView } from "@/sections/auth/molecules/RegisterTenantFormView";
import { ROUTES } from "@/shared/constants/routes";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface RegisterViewProps {
  readonly initialTenantIdentity?: PublicTenantIdentityDTO | null;
}

export function RegisterView({ initialTenantIdentity }: RegisterViewProps) {
  const router = useRouter();
  const { register, isLoading } = useAuthApi();

  const handleRegister = async (payload: RegisterTenantRequestDTO) => {
    try {
      await register(payload);
      showSuccessToast(
        "Pendaftaran masjid berhasil. Selamat datang di TakmirAmanah!",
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
    <AuthShellCard
      activeTab="register"
      initialTenantIdentity={initialTenantIdentity}
    >
      <RegisterTenantFormView isLoading={isLoading} onSubmit={handleRegister} />
    </AuthShellCard>
  );
}
