"use client";

import { Building2, MapPin, Monitor } from "lucide-react";
import Link from "next/link";
import type { PublicMosqueDirectoryDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Pagination from "@/shared-ui/components/Pagination";
import Skeleton from "@/shared-ui/components/Skeleton";
import TextField from "@/shared-ui/components/TextField";

export interface PublicDirectoryListProps {
  readonly items: readonly PublicMosqueDirectoryDTO[];
  readonly totalItems: number;
  readonly page: number;
  readonly pageSize: number;
  readonly search: string;
  readonly isLoading: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onPageChange: (page: number) => void;
  readonly onSelectSlug: (slug: string) => void;
}

export function PublicDirectoryList({
  items,
  totalItems,
  page,
  pageSize,
  search,
  isLoading,
  onSearchChange,
  onPageChange,
  onSelectSlug,
}: PublicDirectoryListProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] sm:text-xl">
            Direktori Masjid Transparan
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Cari masjid atau musholla untuk melihat ringkasan kas ISAK 35 dan
            layar transparansi.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <TextField
            placeholder="Cari nama masjid atau alamat..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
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
            description="Coba ubah kata kunci pencarian atau daftarkan masjid Anda di MasjidFin."
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((mosque) => (
              <Card
                key={mosque.slug}
                className="flex flex-col justify-between gap-4 p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                    <div>
                      <h3 className="font-bold text-[var(--color-text-primary)]">
                        {mosque.name}
                      </h3>
                      <p className="font-mono text-xs text-emerald-700">
                        {mosque.slug}
                      </p>
                    </div>
                  </div>
                  {mosque.address ? (
                    <p className="flex items-start gap-1.5 text-xs text-[var(--color-text-secondary)]">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{mosque.address}</span>
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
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
                      Mode TV
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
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
    </section>
  );
}
