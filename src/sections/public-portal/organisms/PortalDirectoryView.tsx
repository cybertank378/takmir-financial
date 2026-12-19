"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  PublicDashboardDTO,
  PublicMosqueDirectoryDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { usePublicPortalApi } from "@/modules/public-portal/presentation/hooks/usePublicPortalApi";
import { PublicDirectoryList } from "@/sections/public-portal/molecules/PublicDirectoryList";
import { PublicSummaryView } from "@/sections/public-portal/molecules/PublicSummaryView";
import { PortalShell } from "@/sections/public-portal/organisms/PortalShell";

const DIRECTORY_PAGE_SIZE = 9;

export interface PortalDirectoryViewProps {
  readonly initialSlug?: string;
}

export function PortalDirectoryView({ initialSlug }: PortalDirectoryViewProps) {
  const { getDashboard, paginateDirectory, buildPublicExportUrl } =
    usePublicPortalApi();

  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug ?? "");
  const [dashboard, setDashboard] = useState<PublicDashboardDTO | null>(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);

  const [directory, setDirectory] = useState<
    readonly PublicMosqueDirectoryDTO[]
  >([]);
  const [directoryTotal, setDirectoryTotal] = useState(0);
  const [directoryPage, setDirectoryPage] = useState(1);
  const [search, setSearch] = useState("");
  const [mosqueType, setMosqueType] = useState("");
  const [district, setDistrict] = useState("");
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(true);

  const loadDirectory = useCallback(async () => {
    setIsLoadingDirectory(true);
    try {
      const res = await paginateDirectory({
        page: directoryPage,
        limit: DIRECTORY_PAGE_SIZE,
        search: search.trim() || undefined,
        mosqueType: mosqueType || undefined,
        district: district || undefined,
      });
      setDirectory(res.items);
      setDirectoryTotal(res.pagination?.total ?? res.items.length);
    } catch {
      setDirectory([]);
    } finally {
      setIsLoadingDirectory(false);
    }
  }, [directoryPage, district, mosqueType, paginateDirectory, search]);

  const loadDashboard = useCallback(
    async (slug: string) => {
      if (!slug) {
        setDashboard(null);
        return;
      }
      setIsLoadingDashboard(true);
      try {
        setDashboard(await getDashboard(slug));
      } catch {
        setDashboard(null);
      } finally {
        setIsLoadingDashboard(false);
      }
    },
    [getDashboard],
  );

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    if (selectedSlug) {
      void loadDashboard(selectedSlug);
    }
  }, [loadDashboard, selectedSlug]);

  return (
    <PortalShell>
      <div className="space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wide text-[#065F46] uppercase">
            Direktori &amp; Transparansi Publik
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Direktori Masjid &amp; Musholla Terdaftar
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Pilih masjid atau musholla di bawah ini untuk memantau ringkasan
            saldo kas ISAK 35 dan mengunduh laporan transparansi publiknya.
          </p>
        </div>

        <PublicSummaryView
          dashboard={dashboard}
          isLoading={isLoadingDashboard}
          exportCsvUrl={buildPublicExportUrl(selectedSlug || undefined)}
        />

        <PublicDirectoryList
          items={directory}
          totalItems={directoryTotal}
          page={directoryPage}
          pageSize={DIRECTORY_PAGE_SIZE}
          search={search}
          mosqueType={mosqueType}
          district={district}
          isLoading={isLoadingDirectory}
          onSearchChange={(val) => {
            setDirectoryPage(1);
            setSearch(val);
          }}
          onMosqueTypeChange={(val) => {
            setDirectoryPage(1);
            setMosqueType(val);
          }}
          onDistrictChange={(val) => {
            setDirectoryPage(1);
            setDistrict(val);
          }}
          onPageChange={setDirectoryPage}
          onSelectSlug={setSelectedSlug}
        />
      </div>
    </PortalShell>
  );
}
