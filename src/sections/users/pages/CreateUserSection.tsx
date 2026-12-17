"use client";

import { useRouter } from "next/navigation";
import type { InviteUserRequestDTO } from "@/modules/users/domain/dto/UserRequestDTO";
import { useUserApi } from "@/modules/users/presentation/hooks/useUserApi";
import { InviteUserFormView } from "@/sections/users/molecules/InviteUserFormView";
import { ROUTES } from "@/shared/constants/routes";
import { Card } from "@/shared-ui/components/Card";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export function CreateUserSection() {
  const router = useRouter();
  const { invite, isLoading } = useUserApi();

  const handleInvite = async (payload: InviteUserRequestDTO) => {
    try {
      await invite(payload);
      showSuccessToast("Undangan pengurus DKM berhasil dikirim.");
      router.push(ROUTES.USERS);
    } catch (error) {
      showErrorToast(
        error instanceof Error ? error.message : "Gagal mengundang pengurus.",
      );
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Card
        title="Undang Pengurus DKM Baru"
        subtitle="Tambahkan pengurus baru dan tentukan perannya di masjid."
      >
        <InviteUserFormView
          isLoading={isLoading}
          onSubmit={handleInvite}
          onCancel={() => router.push(ROUTES.USERS)}
        />
      </Card>
    </div>
  );
}
