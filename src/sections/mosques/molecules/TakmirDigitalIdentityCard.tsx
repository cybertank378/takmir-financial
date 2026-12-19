"use client";

import {
  ExternalLink,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import { ProgressBar } from "@/shared-ui/components/ProgressBar";
import { StatusPill } from "@/shared-ui/components/StatusPill";

export interface TakmirDigitalIdentityCardProps {
  readonly mosque: MosqueResponseDTO;
  readonly isSyncing?: boolean;
  readonly canSync?: boolean;
  readonly onRefreshMaster?: () => Promise<void> | void;
}

const TAKMIR_DIGITAL_PROFILE_URL = `${(
  process.env.NEXT_PUBLIC_TAKMIR_DIGITAL_URL ||
    "https://takmirdigital.ltmnukotatangerang.com"
).replace(/\/$/, "")}/dashboard/profile`;

function getVerificationTone(
  status?: string | null,
): "emerald" | "amber" | "red" | "slate" {
  const upper = status?.trim().toUpperCase();
  if (upper === "TERVERIFIKASI" || upper === "VERIFIED" || upper === "ACTIVE") {
    return "emerald";
  }
  if (upper === "MENUNGGU" || upper === "PENDING") {
    return "amber";
  }
  if (upper === "DITOLAK" || upper === "REJECTED") {
    return "red";
  }
  return "slate";
}

function getPublicationTone(
  status?: string | null,
): "emerald" | "amber" | "slate" {
  const upper = status?.trim().toUpperCase();
  if (upper === "DISETUJUI" || upper === "APPROVED" || upper === "PUBLISHED") {
    return "emerald";
  }
  if (upper === "MENUNGGU" || upper === "PENDING") {
    return "amber";
  }
  return "slate";
}

export function TakmirDigitalIdentityCard({
  mosque,
  isSyncing = false,
  canSync = true,
  onRefreshMaster,
}: TakmirDigitalIdentityCardProps) {
  const { isOnline } = useNetworkStatus();
  const ltmnuCode = mosque.ltmnuCode ?? mosque.mosqueCode ?? "-";
  const simasText =
    mosque.simasRegistered && mosque.simasNumber
      ? mosque.simasNumber
      : mosque.simasNumber || "Belum Terdaftar";
  const areaText =
    [mosque.subDistrictName, mosque.districtName].filter(Boolean).join(", ") ||
    mosque.region ||
    "-";
  const fullAddressText = mosque.fullAddress ?? mosque.address ?? "-";
  const verificationLabel = mosque.verificationStatus || "TERVERIFIKASI";
  const publicationLabel = mosque.publicationStatus || "DISETUJUI";
  const completionPercent = mosque.completionPercentage ?? 0;

  return (
    <Card
      title="Data Induk Resmi TakmirDigital (Read-Only)"
      subtitle="Identitas utama rumah ibadah bersumber langsung dari portal induk TakmirDigital · LTMNU Kota Tangerang."
      headerAction={
        <div className="flex flex-wrap items-center gap-2">
          {canSync && onRefreshMaster ? (
            <Button
              type="button"
              variant="outline"
              color="primary"
              size="sm"
              loading={isSyncing}
              disabled={!isOnline || isSyncing}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void onRefreshMaster()}
              className="min-h-10"
            >
              Sinkronkan dari TakmirDigital
            </Button>
          ) : null}
          <a
            href={TAKMIR_DIGITAL_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              type="button"
              variant="outline"
              color="secondary"
              size="sm"
              rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              className="min-h-10"
            >
              Ubah Profil Induk di TakmirDigital
            </Button>
          </a>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Header Identitas */}
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white">
              <MasjidIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                  {mosque.mosqueName || mosque.name}
                </h2>
                <Badge
                  color={mosque.mosqueType === "MUSHOLLA" ? "info" : "success"}
                  variant="soft"
                >
                  {mosque.mosqueType}
                </Badge>
              </div>
              {mosque.popularName ? (
                <p className="text-xs font-medium text-slate-600">
                  Nama Populer: {mosque.popularName}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusPill
              label={verificationLabel}
              tone={getVerificationTone(verificationLabel)}
            />
            <StatusPill
              label={publicationLabel}
              tone={getPublicationTone(publicationLabel)}
            />
          </div>
        </div>

        {/* Kelengkapan Data */}
        {completionPercent > 0 ? (
          <ProgressBar
            value={completionPercent}
            label="Kelengkapan Data Induk TakmirDigital"
          />
        ) : null}

        {/* Grid Informasi Resmi */}
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
            <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Kode Registrasi LTMNU
            </dt>
            <dd className="mt-1 font-mono text-sm font-bold text-[#065F46]">
              {ltmnuCode}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
            <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              No. ID SIMAS Kemenag
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-slate-900">
              {simasText}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
            <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Kecamatan &amp; Kelurahan
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {areaText}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:col-span-2 lg:col-span-2">
            <dt className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              <MapPin className="h-3 w-3 text-[#059669]" />
              Alamat Lengkap
            </dt>
            <dd className="mt-1 text-sm text-slate-800">
              {fullAddressText}
              {mosque.postalCode ? ` (${mosque.postalCode})` : ""}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
            <dt className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              <Users className="h-3 w-3 text-[#059669]" />
              Tipologi &amp; Kapasitas
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {mosque.typology || "-"}{" "}
              {mosque.capacity ? (
                <span className="font-mono text-xs font-normal text-slate-600 tabular-nums">
                  ({mosque.capacity.toLocaleString("id-ID")} jamaah)
                </span>
              ) : null}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
            <dt className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              <ShieldCheck className="h-3 w-3 text-[#059669]" />
              Identitas Ke-NU-an
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {mosque.keNuanIdentity || "-"}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
            <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Koordinat GPS Sholat Kemenag
            </dt>
            <dd className="mt-1 font-mono text-xs font-semibold text-slate-800 tabular-nums">
              {mosque.latitude !== null && mosque.longitude !== null
                ? `${mosque.latitude}, ${mosque.longitude}`
                : "Belum disetel"}
            </dd>
          </div>

          {(mosque.phone || mosque.email) && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
              <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Kontak Resmi Takmir
              </dt>
              <dd className="mt-1 text-xs text-slate-800">
                {[mosque.phone, mosque.email].filter(Boolean).join(" · ")}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </Card>
  );
}
