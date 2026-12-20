"use client";

import {
  Copy,
  Download,
  ExternalLink,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import {
  buildTakmirDigitalPublicProfileUrl,
  isMosqueQrEligible,
  parseLtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import { downloadOfficialQrCardPdf } from "@/modules/mosques/presentation/utils/qrCardPdfGenerator";
import { generateStyledLtmnuQrDataUrl } from "@/modules/mosques/presentation/utils/styledQrGenerator";
import { LtmnuTierBadge } from "@/sections/mosques/atoms/LtmnuTierBadge";
import { MosqueOfficialQrModal } from "@/sections/mosques/molecules/MosqueOfficialQrModal";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { normalizePlanCode } from "@/shared-ui/components/FeatureGate";
import { MasjidIcon, NahdlatulUlamaLogo } from "@/shared-ui/components/Icons";
import { ProgressBar } from "@/shared-ui/components/ProgressBar";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface TakmirDigitalIdentityCardProps {
  readonly mosque: MosqueResponseDTO;
  readonly mode?: "header" | "details" | "full";
  readonly baseDomain?: string;
  readonly isSyncing?: boolean;
  readonly canSync?: boolean;
  readonly onRefreshMaster?: () => Promise<void> | void;
}

const DEFAULT_BASE_DOMAIN =
  process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com";

const TAKMIR_DIGITAL_PROFILE_URL = `${(
  process.env.NEXT_PUBLIC_TAKMIR_DIGITAL_URL ||
    "https://takmirdigital.ltmnukotatangerang.com"
).replace(/\/$/, "")}/dashboard/profile`;

function getVerificationTone(
  status?: string | null,
): "emerald" | "amber" | "red" | "slate" {
  switch (status?.toUpperCase()) {
    case "TERVERIFIKASI":
    case "VERIFIED":
    case "ACTIVE":
      return "emerald";
    case "DIAJUKAN":
    case "PENDING":
      return "amber";
    case "DITOLAK":
    case "PERLU_REVISI":
    case "REJECTED":
      return "red";
    default:
      return "slate";
  }
}

function getPublicationTone(
  status?: string | null,
): "emerald" | "amber" | "slate" {
  switch (status?.toUpperCase()) {
    case "DISETUJUI":
    case "PUBLISHED":
      return "emerald";
    case "MENUNGGU":
    case "PENDING":
      return "amber";
    default:
      return "slate";
  }
}

export function TakmirDigitalIdentityCard({
  mosque,
  mode = "full",
  baseDomain = DEFAULT_BASE_DOMAIN,
  isSyncing = false,
  canSync = true,
  onRefreshMaster,
}: TakmirDigitalIdentityCardProps) {
  const { isOnline } = useNetworkStatus();
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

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
  const shouldAppendPostal =
    Boolean(mosque.postalCode) &&
    !fullAddressText.includes(mosque.postalCode as string);
  const verificationLabel = mosque.verificationStatus || "TERVERIFIKASI";
  const publicationLabel = mosque.publicationStatus || "DISETUJUI";
  const completionPercent = mosque.completionPercentage ?? 0;
  const planLabel = normalizePlanCode(mosque.planCode);
  const subdomainHost = `${mosque.slug}.${baseDomain}`;
  const ltmnuTier =
    mosque.ltmnuTier ??
    parseLtmnuRegistrationTier(
      ltmnuCode,
      mosque.verificationStatus,
      mosque.publicationStatus,
    );
  const qrEligible =
    mosque.qrEligible ??
    isMosqueQrEligible(mosque.verificationStatus, ltmnuCode);
  const publicProfileUrl = buildTakmirDigitalPublicProfileUrl(
    ltmnuCode,
    mosque.publicProfileUrl,
  );

  useEffect(() => {
    if (!qrEligible || !publicProfileUrl) {
      setQrPreviewUrl(null);
      return;
    }
    let active = true;
    void generateStyledLtmnuQrDataUrl(publicProfileUrl, 136)
      .then((url) => {
        if (active) setQrPreviewUrl(url);
      })
      .catch(() => {
        if (active) setQrPreviewUrl(null);
      });
    return () => {
      active = false;
    };
  }, [qrEligible, publicProfileUrl]);

  const handleCopySubdomain = async () => {
    const fullUrl = `https://${subdomainHost}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      showSuccessToast("Subdomain portal berhasil disalin.");
    } catch {
      showSuccessToast(`Subdomain: ${fullUrl}`);
    }
  };

  const handleDownloadPdf = async () => {
    if (!publicProfileUrl || !qrEligible) return;
    setIsDownloadingPdf(true);
    try {
      await downloadOfficialQrCardPdf({
        mosqueName: mosque.mosqueName || mosque.name,
        mosqueType: mosque.mosqueType,
        ltmnuCode,
        districtName: mosque.districtName,
        subDistrictName: mosque.subDistrictName,
        verifiedAt: mosque.verifiedAt,
        ltmnuTier,
        publicProfileUrl,
      });
      showSuccessToast("Kartu QR Resmi LTMNU (PDF) berhasil diunduh.");
    } catch (error) {
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Gagal membuat PDF Kartu QR LTMNU.",
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const qrModal = (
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
              publicProfileUrl,
            }
          : null
      }
    />
  );

  if (mode === "header") {
    return (
      <>
        <Card className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Sisi Kiri */}
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white">
                <MasjidIcon className="h-5 w-5" aria-hidden="true" />
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="truncate text-base font-extrabold text-slate-900 sm:text-lg">
                    {mosque.mosqueName || mosque.name}
                  </h2>
                  <Badge
                    color={
                      mosque.mosqueType === "MUSHOLLA" ? "info" : "success"
                    }
                    variant="soft"
                  >
                    {mosque.mosqueType}
                  </Badge>
                  <LtmnuTierBadge tier={ltmnuTier} />
                  <StatusPill
                    label={verificationLabel}
                    tone={getVerificationTone(verificationLabel)}
                  />
                  <StatusPill
                    label={publicationLabel}
                    tone={getPublicationTone(publicationLabel)}
                  />
                  <Badge variant="outline" color="secondary">
                    Paket {planLabel}
                  </Badge>
                </div>

                {/* Baris info cepat inline */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className="font-mono font-semibold text-[#065F46]">
                    {ltmnuCode}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    •
                  </span>
                  <span>{areaText}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    •
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="font-mono font-medium text-slate-800">
                      {subdomainHost}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      color="secondary"
                      size="sm"
                      iconOnly
                      aria-label="Salin subdomain"
                      onClick={() => void handleCopySubdomain()}
                      className="h-7 w-7 p-0"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </span>
                </div>
              </div>
            </div>

            {/* Sisi Kanan */}
            <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
              {qrEligible && publicProfileUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  color="secondary"
                  size="sm"
                  aria-label="Buka pratinjau QR Resmi LTMNU"
                  onClick={() => setQrModalOpen(true)}
                  className="relative h-[72px] w-[72px] shrink-0 rounded-xl border border-emerald-200 bg-white p-1.5 shadow-2xs hover:bg-emerald-50/40"
                >
                  {qrPreviewUrl ? (
                    <Image
                      src={qrPreviewUrl}
                      alt={`QR Registrasi LTMNU ${ltmnuCode}`}
                      width={60}
                      height={60}
                      unoptimized
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <QrCode className="h-9 w-9 text-[#064d36]" />
                  )}
                  <span className="pointer-events-none absolute flex h-5 w-5 items-center justify-center rounded-md border border-white bg-[#064d36] p-0.5 text-white">
                    <NahdlatulUlamaLogo size={13} className="text-white" />
                  </span>
                </Button>
              ) : null}

              {qrEligible && publicProfileUrl ? (
                <Button
                  type="button"
                  variant="outline"
                  color="primary"
                  size="sm"
                  leftIcon={<QrCode className="h-3.5 w-3.5" />}
                  onClick={() => setQrModalOpen(true)}
                  className="min-h-11 sm:min-h-9"
                >
                  Kartu QR
                </Button>
              ) : null}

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
                  className="min-h-11 sm:min-h-9"
                >
                  Sinkronkan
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
                  className="min-h-11 sm:min-h-9"
                >
                  TakmirDigital
                </Button>
              </a>
            </div>
          </div>
        </Card>
        {qrModal}
      </>
    );
  }

  const keyValueGrid = (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          Kode Registrasi LTMNU
        </dt>
        <dd className="mt-0.5 font-mono text-sm font-bold text-[#065F46]">
          {ltmnuCode}
        </dd>
      </div>

      <div>
        <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          No. ID SIMAS Kemenag
        </dt>
        <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
          {simasText}
        </dd>
      </div>

      <div>
        <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          Kecamatan &amp; Kelurahan
        </dt>
        <dd className="mt-0.5 text-sm font-semibold text-slate-900">
          {areaText}
        </dd>
      </div>

      <div>
        <dt className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <Users className="h-3 w-3 text-[#059669]" />
          Tipologi &amp; Kapasitas
        </dt>
        <dd className="mt-0.5 text-sm font-semibold text-slate-900">
          {mosque.typology || "-"}{" "}
          {mosque.capacity ? (
            <span className="font-mono text-xs font-normal text-slate-600 tabular-nums">
              ({mosque.capacity.toLocaleString("id-ID")} jamaah)
            </span>
          ) : null}
        </dd>
      </div>

      <div>
        <dt className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <ShieldCheck className="h-3 w-3 text-[#059669]" />
          Identitas Ke-NU-an
        </dt>
        <dd className="mt-0.5 text-sm font-semibold text-slate-900">
          {mosque.keNuanIdentity || "-"}
        </dd>
      </div>

      <div>
        <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          Koordinat GPS Sholat Kemenag
        </dt>
        <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
          {mosque.latitude !== null && mosque.longitude !== null
            ? `${mosque.latitude}, ${mosque.longitude}`
            : "Belum disetel"}
        </dd>
      </div>

      <div>
        <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          Kontak Resmi Takmir
        </dt>
        <dd className="mt-0.5 text-xs text-slate-800">
          {[mosque.phone, mosque.email].filter(Boolean).join(" · ") || "-"}
        </dd>
      </div>

      <div>
        <dt className="flex items-center justify-between text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <span>Kelengkapan Data</span>
          <span className="font-mono text-[#065F46] tabular-nums">
            {completionPercent}%
          </span>
        </dt>
        <dd className="mt-1.5">
          <ProgressBar value={completionPercent} />
        </dd>
      </div>

      <div className="sm:col-span-2 lg:col-span-4">
        <dt className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <MapPin className="h-3 w-3 text-[#059669]" />
          Alamat Lengkap
        </dt>
        <dd className="mt-0.5 text-sm text-slate-800">
          {fullAddressText}
          {shouldAppendPostal ? ` (${mosque.postalCode})` : ""}
        </dd>
      </div>
    </dl>
  );

  const qrActionStrip =
    qrEligible && publicProfileUrl ? (
      <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white p-1.5 shadow-2xs">
            {qrPreviewUrl ? (
              <Image
                src={qrPreviewUrl}
                alt={`QR Registrasi LTMNU ${ltmnuCode}`}
                width={72}
                height={72}
                unoptimized
                className="h-full w-full object-contain"
              />
            ) : (
              <QrCode className="h-10 w-10 text-[#064d36]" />
            )}
            <div className="pointer-events-none absolute flex h-6 w-6 items-center justify-center rounded-md border border-white bg-[#064d36] p-0.5 text-white shadow-xs">
              <NahdlatulUlamaLogo size={15} className="text-white" />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold tracking-wide text-[#064d36] uppercase">
                QR Registrasi Resmi LTMNU
              </p>
              <Badge variant="soft" color="success">
                {ltmnuCode}
              </Badge>
            </div>
            <p className="text-xs text-slate-600">
              Pindai kode QR untuk verifikasi keanggotaan resmi LTMNU Kota
              Tangerang &amp; profil publik TakmirDigital.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            color="primary"
            size="sm"
            leftIcon={<QrCode className="h-3.5 w-3.5" />}
            onClick={() => setQrModalOpen(true)}
            className="min-h-11 sm:min-h-9"
          >
            Lihat Kartu QR
          </Button>
          <Button
            type="button"
            variant="filled"
            color="primary"
            size="sm"
            loading={isDownloadingPdf}
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => void handleDownloadPdf()}
            className="min-h-11 sm:min-h-9"
          >
            Unduh PDF
          </Button>
        </div>
      </div>
    ) : (
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
        <p className="font-semibold">
          QR Code &amp; Sticker Registrasi LTMNU belum diterbitkan
        </p>
        <p className="mt-0.5 text-amber-800">
          QR Code &amp; Sticker Registrasi LTMNU otomatis diterbitkan setelah
          data masjid/musholla berstatus TERVERIFIKASI di TakmirDigital.
        </p>
      </div>
    );

  if (mode === "details") {
    return (
      <Card
        title="Data Induk & QR Registrasi LTMNU (Read-Only)"
        subtitle="Informasi induk bersumber dari TakmirDigital · LTMNU Kota Tangerang."
      >
        <div className="space-y-4">
          {keyValueGrid}
          {qrActionStrip}
        </div>
        {qrModal}
      </Card>
    );
  }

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
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#059669] text-white">
              <MasjidIcon className="h-5 w-5" aria-hidden="true" />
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
            <LtmnuTierBadge tier={ltmnuTier} />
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

        {keyValueGrid}
        {qrActionStrip}
      </div>

      {qrModal}
    </Card>
  );
}
