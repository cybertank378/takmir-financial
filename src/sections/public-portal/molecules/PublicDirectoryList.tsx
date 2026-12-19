"use client";

import { MapPin, Monitor, QrCode, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  isMosqueQrEligible,
  parseLtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import type { PublicMosqueDirectoryDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { LtmnuTierBadge } from "@/sections/mosques/atoms/LtmnuTierBadge";
import {
  MosqueOfficialQrModal,
  type MosqueOfficialQrTarget,
} from "@/sections/mosques/molecules/MosqueOfficialQrModal";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import Pagination from "@/shared-ui/components/Pagination";
import { SelectField } from "@/shared-ui/components/SelectField";
import Skeleton from "@/shared-ui/components/Skeleton";
import TextField from "@/shared-ui/components/TextField";

const KOTA_TANGERANG_DISTRICTS = [
  "Batuceper",
  "Benda",
  "Cibodas",
  "Ciledug",
  "Cipondoh",
  "Jatiuwung",
  "Karang Tengah",
  "Karawaci",
  "Larangan",
  "Neglasari",
  "Periuk",
  "Pinang",
  "Tangerang",
] as const;

export interface PublicDirectoryListProps {
  readonly items: readonly PublicMosqueDirectoryDTO[];
  readonly totalItems: number;
  readonly page: number;
  readonly pageSize: number;
  readonly search: string;
  readonly mosqueType?: string;
  readonly district?: string;
  readonly isLoading: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onMosqueTypeChange?: (value: string) => void;
  readonly onDistrictChange?: (value: string) => void;
  readonly onPageChange: (page: number) => void;
  readonly onSelectSlug: (slug: string) => void;
}

export function PublicDirectoryList({
  items,
  totalItems,
  page,
  pageSize,
  search,
  mosqueType = "",
  district = "",
  isLoading,
  onSearchChange,
  onMosqueTypeChange,
  onDistrictChange,
  onPageChange,
  onSelectSlug,
}: PublicDirectoryListProps) {
  const [qrTarget, setQrTarget] = useState<MosqueOfficialQrTarget | null>(null);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] sm:text-xl">
            Direktori Masjid Transparan
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Cari masjid atau musholla untuk melihat ringkasan kas ISAK 35 dan
            layar transparansi.
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3 lg:w-auto lg:min-w-[540px]">
          <TextField
            placeholder="Cari nama, kode LTMNU, atau alamat..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {onMosqueTypeChange ? (
            <SelectField
              aria-label="Filter jenis rumah ibadah"
              value={mosqueType}
              onChange={(event) => onMosqueTypeChange(event.target.value)}
              options={[
                { value: "", label: "Semua Jenis" },
                { value: "MASJID", label: "Masjid" },
                { value: "MUSHOLLA", label: "Musholla" },
              ]}
            />
          ) : null}
          {onDistrictChange ? (
            <SelectField
              aria-label="Filter kecamatan"
              value={district}
              onChange={(event) => onDistrictChange(event.target.value)}
              options={[
                { value: "", label: "Semua Kecamatan" },
                ...KOTA_TANGERANG_DISTRICTS.map((item) => ({
                  value: item,
                  label: item,
                })),
              ]}
            />
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton height={140} />
          <Skeleton height={140} />
          <Skeleton height={140} />
        </div>
      ) : items.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            title="Belum ada masjid ditemukan"
            description="Coba ubah kata kunci pencarian atau daftarkan masjid Anda di TakmirAmanah."
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((mosque) => {
              const typeLabel =
                mosque.mosqueType === "MUSHOLLA" ? "MUSHOLLA" : "MASJID";
              const regionText = [mosque.subDistrictName, mosque.districtName]
                .filter(Boolean)
                .join(", ");
              const ltmnuCode = mosque.ltmnuCode ?? "";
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
                <Card
                  key={mosque.slug}
                  className="flex flex-col justify-between gap-4 p-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <MasjidIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                        <div>
                          <h3 className="font-bold text-[var(--color-text-primary)]">
                            {mosque.name}
                          </h3>
                          <p className="font-mono text-xs text-emerald-700">
                            {mosque.ltmnuCode ?? mosque.slug}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="soft"
                        color={typeLabel === "MUSHOLLA" ? "warning" : "primary"}
                      >
                        {typeLabel}
                      </Badge>
                    </div>

                    {regionText ? (
                      <p className="text-xs font-medium text-slate-700">
                        {regionText}
                      </p>
                    ) : null}

                    {mosque.address ? (
                      <p className="flex items-start gap-1.5 text-xs text-[var(--color-text-secondary)]">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{mosque.address}</span>
                      </p>
                    ) : null}

                    {mosque.typology || mosque.capacity || ltmnuCode ? (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-600">
                        <LtmnuTierBadge tier={ltmnuTier} />
                        {mosque.typology ? (
                          <Badge variant="outline" color="secondary">
                            {mosque.typology}
                          </Badge>
                        ) : null}
                        {typeof mosque.capacity === "number" &&
                        mosque.capacity > 0 ? (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Users className="h-3.5 w-3.5 text-slate-400" />
                            {mosque.capacity.toLocaleString("id-ID")} jamaah
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button
                      type="button"
                      size="sm"
                      variant="filled"
                      color="primary"
                      onClick={() => onSelectSlug(mosque.slug)}
                      className="min-h-11 w-full sm:min-h-9 sm:flex-1"
                    >
                      Lihat Kas Publik
                    </Button>
                    {qrEligible ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        color="primary"
                        leftIcon={<QrCode className="h-3.5 w-3.5" />}
                        onClick={() =>
                          setQrTarget({
                            name: mosque.name,
                            mosqueType: mosque.mosqueType,
                            ltmnuCode,
                            districtName: mosque.districtName,
                            subDistrictName: mosque.subDistrictName,
                            verifiedAt: mosque.verifiedAt,
                            ltmnuTier,
                            publicProfileUrl: mosque.publicProfileUrl,
                          })
                        }
                        className="min-h-11 w-full sm:min-h-9 sm:w-auto"
                      >
                        QR Profil Resmi
                      </Button>
                    ) : null}
                    <Link
                      href={`/public/${mosque.slug}/tv`}
                      className="w-full sm:w-auto"
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        leftIcon={<Monitor className="h-3.5 w-3.5" />}
                        className="min-h-11 w-full sm:min-h-9"
                      >
                        Layar TV 16:9
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>

          {totalItems > pageSize ? (
            <Card className="px-4 py-2">
              <Pagination
                currentPage={page}
                totalItems={totalItems}
                itemsPerPage={pageSize}
                onPageChangeAction={onPageChange}
              />
            </Card>
          ) : null}
        </>
      )}

      <MosqueOfficialQrModal
        open={Boolean(qrTarget)}
        onClose={() => setQrTarget(null)}
        mosque={qrTarget}
      />
    </section>
  );
}
