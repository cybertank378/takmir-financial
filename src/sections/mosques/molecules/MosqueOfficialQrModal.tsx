"use client";

import {
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  IdCard,
  MapPin,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  buildTakmirDigitalPublicProfileUrl,
  type LtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import { downloadOfficialQrCardPdf } from "@/modules/mosques/presentation/utils/qrCardPdfGenerator";
import { generateStyledLtmnuQrDataUrl } from "@/modules/mosques/presentation/utils/styledQrGenerator";
import { LtmnuTierBadge } from "@/sections/mosques/atoms/LtmnuTierBadge";
import { Button } from "@/shared-ui/components/Button";
import { LtmnuLogo, NahdlatulUlamaLogo } from "@/shared-ui/components/Icons";
import { Modal } from "@/shared-ui/components/Modal";
import Skeleton from "@/shared-ui/components/Skeleton";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface MosqueOfficialQrTarget {
  readonly name: string;
  readonly mosqueType?: string | null;
  readonly ltmnuCode: string;
  readonly districtName?: string | null;
  readonly subDistrictName?: string | null;
  readonly verifiedAt?: string | null;
  readonly ltmnuTier?: LtmnuRegistrationTier;
  readonly publicProfileUrl?: string | null;
}

export interface MosqueOfficialQrModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly mosque: MosqueOfficialQrTarget | null;
}

export function MosqueOfficialQrModal({
  open,
  onClose,
  mosque,
}: MosqueOfficialQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const profileUrl = mosque
    ? buildTakmirDigitalPublicProfileUrl(
        mosque.ltmnuCode,
        mosque.publicProfileUrl,
      )
    : null;

  useEffect(() => {
    if (!open || !profileUrl) {
      setQrDataUrl(null);
      return;
    }
    let active = true;
    void generateStyledLtmnuQrDataUrl(profileUrl, 240)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [open, profileUrl]);

  if (!mosque || !profileUrl) {
    return null;
  }

  const tier: LtmnuRegistrationTier = mosque.ltmnuTier ?? "T2";
  const parsedYear = mosque.verifiedAt
    ? new Date(mosque.verifiedAt).getFullYear()
    : 2026;
  const registrationYear = Number.isFinite(parsedYear) ? parsedYear : 2026;
  const areaLabel = [
    mosque.subDistrictName || mosque.districtName,
    "Kota Tangerang",
    "Banten",
  ]
    .filter(Boolean)
    .join(", ");

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      showSuccessToast("Tautan profil resmi TakmirDigital berhasil disalin.");
    } catch {
      showErrorToast("Gagal menyalin tautan ke clipboard.");
    }
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      await downloadOfficialQrCardPdf({
        mosqueName: mosque.name,
        mosqueType: mosque.mosqueType ?? "MASJID",
        ltmnuCode: mosque.ltmnuCode,
        districtName: mosque.districtName,
        subDistrictName: mosque.subDistrictName,
        verifiedAt: mosque.verifiedAt,
        ltmnuTier: tier,
        publicProfileUrl: profileUrl,
      });
      showSuccessToast("Kartu QR Resmi LTMNU (PDF) berhasil diunduh.");
    } catch (error) {
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Gagal membuat PDF Kartu QR LTMNU.",
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kartu QR Code Registrasi Resmi LTMNU"
      subtitle="Pratinjau & unduh kartu identitas QR resmi rumah ibadah terverifikasi LTMNU Kota Tangerang."
      size="xl"
    >
      <div className="space-y-5">
        {/* Kartu Pratinjau Resmi — 1:1 Layout Standar LTMNU Kota Tangerang */}
        <div className="overflow-hidden rounded-3xl border-2 border-[#064d36] bg-white shadow-sm">
          <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
            {/* Kolom Kiri: Identitas LTMNU & Masjid */}
            <div className="space-y-4 lg:col-span-7">
              {/* Header Brand LTMNU */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <LtmnuLogo size={46} className="shrink-0" />
                  <span
                    aria-hidden="true"
                    className="h-11 w-0.5 shrink-0 bg-[#064d36]"
                  />
                  <div className="leading-tight">
                    <p className="text-xl font-extrabold tracking-tight text-[#064d36]">
                      LTM NU
                    </p>
                    <p className="text-xs font-extrabold tracking-wide text-slate-900 uppercase">
                      KOTA TANGERANG
                    </p>
                    <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                      LEMBAGA TAK&apos;MIR MASJID NAHDLATUL ULAMA
                    </p>
                  </div>
                </div>
                <LtmnuTierBadge tier={tier} />
              </div>

              {/* Nama Masjid */}
              <h3 className="text-xl font-extrabold tracking-tight text-[#064d36] uppercase sm:text-2xl">
                {mosque.name}
              </h3>

              {/* Divider dengan titik tengah */}
              <div className="relative flex items-center py-0.5">
                <div className="h-px w-full bg-emerald-800/25" />
                <span className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#064d36]" />
              </div>

              {/* Lokasi */}
              <p className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <MapPin className="h-4 w-4 shrink-0 text-[#064d36]" />
                <span>{areaLabel}</span>
              </p>

              {/* Pill Hijau TERDAFTAR & TERVERIFIKASI */}
              <div className="flex items-center gap-3.5 rounded-full bg-[#064d36] px-5 py-3 text-white shadow-xs">
                <CheckCircle2 className="h-7 w-7 shrink-0 text-white" />
                <div className="leading-tight">
                  <p className="text-sm font-extrabold tracking-wide uppercase">
                    TERDAFTAR &amp; TERVERIFIKASI
                  </p>
                  <p className="text-[11px] font-semibold tracking-wider text-emerald-100 uppercase">
                    LTM NU KOTA TANGERANG
                  </p>
                </div>
              </div>

              {/* Kotak Metadata Abu-abu */}
              <dl className="space-y-2.5 rounded-2xl bg-slate-100/90 p-4 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 font-semibold text-slate-600 uppercase">
                    <IdCard className="h-4 w-4 text-[#064d36]" />
                    <span>ID REGISTRASI</span>
                  </dt>
                  <dd className="font-mono font-bold text-slate-900">
                    {mosque.ltmnuCode}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 font-semibold text-slate-600 uppercase">
                    <Calendar className="h-4 w-4 text-[#064d36]" />
                    <span>TAHUN REGISTRASI</span>
                  </dt>
                  <dd className="font-mono font-bold text-slate-900 tabular-nums">
                    {registrationYear}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 font-semibold text-slate-600 uppercase">
                    <ShieldCheck className="h-4 w-4 text-[#064d36]" />
                    <span>STATUS</span>
                  </dt>
                  <dd className="font-extrabold tracking-wide text-[#064d36] uppercase">
                    TERVERIFIKASI
                  </dd>
                </div>
              </dl>
            </div>

            {/* Kolom Kanan: Kartu SCAN DI SINI */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border-2 border-[#064d36] bg-white">
                <div className="bg-[#064d36] px-4 py-2.5 text-center text-white">
                  <p className="text-sm font-extrabold tracking-widest uppercase">
                    SCAN DI SINI
                  </p>
                </div>

                <div className="flex flex-col items-center p-4 text-center">
                  <div className="relative flex h-44 w-44 items-center justify-center bg-white p-1">
                    {qrDataUrl ? (
                      <Image
                        src={qrDataUrl}
                        alt={`QR Registrasi LTMNU ${mosque.ltmnuCode}`}
                        width={176}
                        height={176}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-slate-400">
                        <QrCode className="h-10 w-10 text-[#064d36]" />
                        <Skeleton height={16} width={96} />
                      </div>
                    )}
                    <div className="pointer-events-none absolute flex h-9 w-9 items-center justify-center rounded-lg border-2 border-white bg-[#064d36] p-1 text-white shadow-xs">
                      <NahdlatulUlamaLogo size={24} className="text-white" />
                    </div>
                  </div>

                  <div className="mt-3 w-full rounded-full bg-[#064d36] px-4 py-2 text-center font-mono text-xs font-bold tracking-wide text-white">
                    {mosque.ltmnuCode}
                  </div>
                  <p className="mt-2.5 max-w-[200px] text-[11px] leading-snug text-slate-600">
                    Scan QR Code untuk melihat profil data masjid
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Hijau Tua */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#064d36] px-6 py-3 text-white">
            <p className="text-xs italic font-medium text-emerald-50">
              &ldquo;Bersama Takmir; Menjaga Tradisi, Menggerakkan
              Peradaban&rdquo;
            </p>
            <p className="text-xs font-bold tracking-wide">
              www.ltmnukotatangerang.com
            </p>
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <Button
            type="button"
            variant="outline"
            color="secondary"
            size="sm"
            leftIcon={<Copy className="h-3.5 w-3.5" />}
            onClick={() => void handleCopyLink()}
            className="min-h-10"
          >
            Salin Tautan Profil
          </Button>

          <a href={profileUrl} target="_blank" rel="noopener noreferrer">
            <Button
              type="button"
              variant="outline"
              color="primary"
              size="sm"
              rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              className="min-h-10 w-full sm:w-auto"
            >
              Buka Profil Publik TakmirDigital
            </Button>
          </a>

          <Button
            type="button"
            variant="filled"
            color="primary"
            size="sm"
            loading={isGeneratingPdf}
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => void handleDownloadPdf()}
            className="min-h-10"
          >
            Unduh Kartu QR (PDF)
          </Button>
        </div>
      </div>
    </Modal>
  );
}
