"use client";

import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatJakartaDateTime } from "@/libs/DateUtils";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import {
  isMosqueQrEligible,
  parseLtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { LtmnuTierBadge } from "@/sections/mosques/atoms/LtmnuTierBadge";
import { CustomDomainCard } from "@/sections/mosques/molecules/CustomDomainCard";
import { MosqueOfficialQrModal } from "@/sections/mosques/molecules/MosqueOfficialQrModal";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { Modal } from "@/shared-ui/components/Modal";
import Skeleton from "@/shared-ui/components/Skeleton";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface MosqueDetailViewProps {
  readonly mosqueId: string;
}

function getStatusPillProps(status: string): {
  label: string;
  tone: "emerald" | "amber" | "red" | "slate";
} {
  switch (status.toUpperCase()) {
    case "ACTIVE":
      return { label: "Aktif", tone: "emerald" };
    case "PENDING":
      return { label: "Menunggu Verifikasi", tone: "amber" };
    case "SUSPENDED":
      return { label: "Ditangguhkan", tone: "red" };
    default:
      return { label: status, tone: "slate" };
  }
}

function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.trunc(amount))}`;
}

export function MosqueDetailView({ mosqueId }: MosqueDetailViewProps) {
  const router = useRouter();
  const {
    getById,
    updateStatus,
    setCustomDomain,
    verifyCustomDomain,
    removeCustomDomain,
    isLoading,
  } = useMosqueApi();

  const [mosque, setMosque] = useState<MosqueResponseDTO | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    setIsInitializing(true);
    try {
      const data = await getById(mosqueId);
      setMosque(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal memuat detail masjid.";
      showErrorToast(message);
    } finally {
      setIsInitializing(false);
    }
  }, [getById, mosqueId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleActivate = async () => {
    if (!mosque) return;
    try {
      const updated = await updateStatus(mosque.id, { status: "ACTIVE" });
      setMosque(updated);
      showSuccessToast(`${mosque.name} berhasil diaktifkan.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal mengaktifkan masjid.";
      showErrorToast(message);
    }
  };

  const handleConfirmSuspend = async () => {
    if (!mosque) return;
    try {
      const updated = await updateStatus(mosque.id, { status: "SUSPENDED" });
      setMosque(updated);
      showSuccessToast(`${mosque.name} berhasil ditangguhkan.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal menangguhkan masjid.";
      showErrorToast(message);
    } finally {
      setSuspendModalOpen(false);
    }
  };

  const handleSaveCustomDomain = async (domain: string) => {
    try {
      const setup = await setCustomDomain({ customDomain: domain });
      setMosque((prev) =>
        prev
          ? {
              ...prev,
              customDomain: setup.customDomain,
              customDomainStatus: setup.customDomainStatus,
              customDomainVerifyToken: setup.customDomainVerifyToken,
              customDomainVerifiedAt: setup.customDomainVerifiedAt,
            }
          : prev,
      );
      showSuccessToast(
        "Custom domain tersimpan. Silakan tambahkan record CNAME & TXT pada DNS.",
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menyimpan custom domain.";
      showErrorToast(message);
    }
  };

  const handleVerifyCustomDomain = async () => {
    try {
      const verified = await verifyCustomDomain();
      setMosque(verified);
      showSuccessToast("Verifikasi DNS custom domain berhasil.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Verifikasi DNS belum berhasil.";
      showErrorToast(message);
    }
  };

  const handleRemoveCustomDomain = async () => {
    try {
      const removed = await removeCustomDomain();
      setMosque(removed);
      showSuccessToast("Custom domain berhasil dihapus.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menghapus custom domain.";
      showErrorToast(message);
    }
  };

  if (isInitializing) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton height={44} width={180} />
        <Skeleton height={220} />
        <Skeleton height={240} />
      </div>
    );
  }

  if (!mosque) {
    return (
      <EmptyState
        title="Data Masjid Tidak Ditemukan"
        description="Tenant masjid yang Anda cari tidak tersedia atau telah dihapus."
        action={
          <Button
            type="button"
            variant="primary"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => router.push(ROUTES.MOSQUES)}
            className="min-h-11"
          >
            Kembali ke Daftar Masjid
          </Button>
        }
      />
    );
  }

  const pill = getStatusPillProps(mosque.status);
  const isActive = mosque.status.toUpperCase() === "ACTIVE";
  const ltmnuCode = mosque.ltmnuCode ?? mosque.mosqueCode ?? "";
  const qrEligible =
    mosque.qrEligible ??
    isMosqueQrEligible(mosque.verificationStatus, ltmnuCode);
  const ltmnuTier =
    mosque.ltmnuTier ??
    parseLtmnuRegistrationTier(
      ltmnuCode,
      mosque.verificationStatus,
      mosque.publicationStatus,
    );

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => router.push(ROUTES.MOSQUES)}
          className="min-h-11"
        >
          Kembali ke Daftar Masjid
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {qrEligible ? (
            <Button
              type="button"
              variant="outline"
              color="primary"
              size="sm"
              leftIcon={<QrCode className="h-4 w-4" />}
              onClick={() => setQrModalOpen(true)}
              className="min-h-11"
            >
              Kartu QR LTMNU
            </Button>
          ) : null}
          {isActive ? (
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={isLoading}
              onClick={() => setSuspendModalOpen(true)}
              className="min-h-11"
            >
              Suspend Tenant
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={isLoading}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
              onClick={() => void handleActivate()}
              className="min-h-11"
            >
              Aktifkan Tenant
            </Button>
          )}
        </div>
      </div>

      {/* Main Identity & Config Card */}
      <Card
        title={mosque.name}
        subtitle={[ltmnuCode || mosque.mosqueCode, mosque.region]
          .filter(Boolean)
          .join(" · ")}
        headerAction={
          <div className="flex flex-wrap items-center gap-2">
            <LtmnuTierBadge tier={ltmnuTier} />
            <Badge
              color={mosque.mosqueType === "MUSHOLLA" ? "info" : "primary"}
              variant="soft"
            >
              {mosque.mosqueType}
            </Badge>
            <StatusPill label={pill.label} tone={pill.tone} />
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              Alamat &amp; Wilayah
            </p>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {mosque.address || "-"}
            </p>
            {mosque.region && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {mosque.region}
              </p>
            )}
            {mosque.latitude !== null && mosque.longitude !== null && (
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                {mosque.latitude}, {mosque.longitude}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              Tata Kelola Keuangan
            </p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#065F46]">
              {formatRupiah(mosque.approvalThreshold)}
            </p>
            <p className="text-xs text-slate-500">
              Batas Approval Ketua DKM · {mosque.timezone}
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
              Transparansi Publik:{" "}
              <strong>
                {mosque.publicTransparencyEnabled ? "Aktif" : "Nonaktif"}
              </strong>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              Paket &amp; Sinkronisasi
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge color="secondary" variant="soft">
                {mosque.planCode}
              </Badge>
              <Badge
                color={
                  mosque.subscriptionStatus === "ACTIVE"
                    ? "success"
                    : "secondary"
                }
                variant="soft"
              >
                {mosque.subscriptionStatus === "ACTIVE"
                  ? "Langganan Aktif"
                  : "Nonaktif"}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Sinkronisasi terakhir:{" "}
              <span className="font-medium text-slate-700">
                {mosque.syncedAt
                  ? formatJakartaDateTime(mosque.syncedAt)
                  : "Belum pernah"}
              </span>
            </p>
          </div>
        </div>
      </Card>

      {/* Subdomain & Custom Domain Management */}
      <CustomDomainCard
        mosque={mosque}
        isLoading={isLoading}
        canManage
        onSaveDomain={handleSaveCustomDomain}
        onVerifyDomain={handleVerifyCustomDomain}
        onRemoveDomain={handleRemoveCustomDomain}
      />

      {/* Suspend Confirmation Modal */}
      <Modal
        open={suspendModalOpen}
        onClose={() => setSuspendModalOpen(false)}
        onSubmit={() => void handleConfirmSuspend()}
        title="Konfirmasi Penangguhan Tenant"
        subtitle="Akses operasional tenant akan dihentikan sementara."
        submitText="Ya, Tangguhkan Tenant"
        cancelText="Batal"
        submitColor="error"
        submitLoading={isLoading}
        size="sm"
      >
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-sm text-rose-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <p>
            Apakah Anda yakin ingin menangguhkan <strong>{mosque.name}</strong>?
          </p>
        </div>
      </Modal>

      <MosqueOfficialQrModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        mosque={
          qrEligible
            ? {
                name: mosque.mosqueName || mosque.name,
                mosqueType: mosque.mosqueType,
                ltmnuCode,
                districtName: mosque.districtName,
                subDistrictName: mosque.subDistrictName,
                verifiedAt: mosque.verifiedAt,
                ltmnuTier,
                publicProfileUrl: mosque.publicProfileUrl,
              }
            : null
        }
      />
    </div>
  );
}
