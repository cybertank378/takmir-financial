"use client";

import { UserPlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { InviteUserRequestDTO } from "@/modules/users/domain/dto/UserRequestDTO";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import type { TenantMemberRole } from "@/modules/users/domain/types/UserTypes";
import { useUserApi } from "@/modules/users/presentation/hooks/useUserApi";
import { InviteUserFormView } from "@/sections/users/molecules/InviteUserFormView";
import { UserTableView } from "@/sections/users/molecules/UserTableView";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import {
  normalizePlanCode,
  SAAS_MEMBER_QUOTA,
  UpgradePromptCard,
} from "@/shared-ui/components/FeatureGate";
import { Modal } from "@/shared-ui/components/Modal";
import Skeleton from "@/shared-ui/components/Skeleton";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface UserViewProps {
  readonly canManage?: boolean;
  readonly planCode?: string | null;
  readonly subscriptionStatus?: string | null;
}

export function UserView({
  canManage = false,
  planCode,
  subscriptionStatus,
}: UserViewProps) {
  const { isOnline } = useNetworkStatus();
  const { paginate, invite, updateRole, deactivate, isLoading } = useUserApi();
  const [members, setMembers] = useState<UserMemberResponseDTO[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [memberToDeactivate, setMemberToDeactivate] =
    useState<UserMemberResponseDTO | null>(null);

  const loadMembers = useCallback(async () => {
    setIsInitializing(true);
    try {
      const res = await paginate({ page: 1, limit: 50 });
      setMembers(res.items);
    } catch (error) {
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Gagal memuat daftar pengurus DKM.",
      );
    } finally {
      setIsInitializing(false);
    }
  }, [paginate]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const handleInvite = async (payload: InviteUserRequestDTO) => {
    try {
      await invite(payload);
      showSuccessToast("Undangan pengurus DKM berhasil dikirim.");
      setIsInviteOpen(false);
      await loadMembers();
    } catch (error) {
      showErrorToast(
        error instanceof Error ? error.message : "Gagal mengundang pengurus.",
      );
    }
  };

  const handleChangeRole = async (id: string, role: TenantMemberRole) => {
    try {
      const updated = await updateRole(id, { role });
      setMembers((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );
      showSuccessToast("Peran pengurus DKM berhasil diperbarui.");
    } catch (error) {
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Gagal mengubah peran pengurus.",
      );
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!memberToDeactivate) return;
    try {
      await deactivate(memberToDeactivate.id);
      showSuccessToast(`${memberToDeactivate.fullName} telah dinonaktifkan.`);
      setMemberToDeactivate(null);
      await loadMembers();
    } catch (error) {
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Gagal menonaktifkan pengurus.",
      );
    }
  };

  const normalizedPlan = normalizePlanCode(planCode);
  const memberQuota = SAAS_MEMBER_QUOTA[normalizedPlan];
  const activeMembersCount = members.filter((m) => m.isActive).length;
  const isQuotaReached =
    memberQuota !== null && activeMembersCount >= memberQuota;
  const quotaBadgeLabel =
    memberQuota === null
      ? `Kuota Pengurus: ${activeMembersCount} Aktif · Tanpa Batas (ENTERPRISE)`
      : `Kuota Pengurus: ${activeMembersCount} / ${memberQuota} Aktif (Paket ${normalizedPlan})`;

  return (
    <div className="space-y-4">
      <Card
        title="Pengurus DKM"
        subtitle="Kelola hak akses Ketua DKM, Bendahara, Pengawas, dan Pengurus Masjid."
        headerAction={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="soft"
              color={isQuotaReached ? "warning" : "primary"}
            >
              {quotaBadgeLabel}
            </Badge>
            {canManage ? (
              <Button
                type="button"
                variant="primary"
                disabled={!isOnline || isQuotaReached}
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={() => setIsInviteOpen(true)}
              >
                Undang Pengurus
              </Button>
            ) : null}
          </div>
        }
      >
        {isInitializing ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <UserTableView
            items={members}
            isLoading={isLoading}
            canManage={canManage}
            onChangeRole={handleChangeRole}
            onRequestDeactivate={setMemberToDeactivate}
          />
        )}
      </Card>

      {!isInitializing && isQuotaReached ? (
        <UpgradePromptCard
          feature={
            normalizedPlan === "PRO" ? "unlimited_users" : "custom_domain"
          }
          currentPlan={normalizedPlan}
          subscriptionStatus={subscriptionStatus}
        />
      ) : null}

      {canManage ? (
        <>
          <Modal
            open={isInviteOpen}
            onClose={() => setIsInviteOpen(false)}
            title="Undang Pengurus DKM Baru"
            subtitle="Hanya Ketua DKM (OWNER) yang dapat menambahkan pengurus baru."
            size="md"
          >
            <InviteUserFormView
              isLoading={isLoading}
              onSubmit={handleInvite}
              onCancel={() => setIsInviteOpen(false)}
            />
          </Modal>

          <Modal
            open={Boolean(memberToDeactivate)}
            onClose={() => setMemberToDeactivate(null)}
            title="Nonaktifkan Pengurus DKM"
            subtitle="Pengurus yang dinonaktifkan tidak dapat mengakses dashboard masjid lagi."
            size="sm"
            submitText="Nonaktifkan"
            cancelText="Batal"
            submitColor="error"
            submitLoading={isLoading}
            onSubmit={handleConfirmDeactivate}
          >
            <p className="text-sm text-[var(--color-text-primary)]">
              Apakah Anda yakin ingin menonaktifkan{" "}
              <span className="font-semibold">
                {memberToDeactivate?.fullName}
              </span>
              ?
            </p>
          </Modal>
        </>
      ) : null}
    </div>
  );
}
