"use client";

import { useCallback, useEffect, useState } from "react";
import type { UpdateMosqueProfileRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { MosqueFormView } from "@/sections/mosques/molecules/MosqueFormView";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Skeleton from "@/shared-ui/components/Skeleton";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface EditMosqueViewProps {
  readonly canEditGovernance?: boolean;
}

export function EditMosqueView({
  canEditGovernance = true,
}: EditMosqueViewProps) {
  const { getMyProfile, updateMyProfile, isLoading } = useMosqueApi();
  const [profile, setProfile] = useState<MosqueResponseDTO | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const loadProfile = useCallback(async () => {
    setIsInitializing(true);
    try {
      const data = await getMyProfile();
      setProfile(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal memuat profil masjid.";
      showErrorToast(message);
    } finally {
      setIsInitializing(false);
    }
  }, [getMyProfile]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSubmit = async (payload: UpdateMosqueProfileRequestDTO) => {
    try {
      const updated = await updateMyProfile(payload);
      setProfile(updated);
      showSuccessToast("Profil masjid berhasil diperbarui.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memperbarui profil masjid.";
      showErrorToast(message);
    }
  };

  if (isInitializing) {
    return (
      <Card>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </Card>
    );
  }

  if (!profile) {
    return (
      <EmptyState
        title="Profil Masjid Belum Tersedia"
        description="Tidak dapat memuat data profil masjid saat ini. Silakan muat ulang."
        action={
          <Button type="button" variant="primary" onClick={loadProfile}>
            Muat Ulang
          </Button>
        }
      />
    );
  }

  return (
    <Card>
      <MosqueFormView
        initialData={profile}
        isLoading={isLoading}
        canEditGovernance={canEditGovernance}
        onSubmit={handleSubmit}
      />
    </Card>
  );
}
