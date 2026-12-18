"use client";

import { LogIn, ShieldCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type {
  PublicDashboardDTO,
  PublicMosqueDirectoryDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { usePublicPortalApi } from "@/modules/public-portal/presentation/hooks/usePublicPortalApi";
import { PublicDirectoryList } from "@/sections/public-portal/molecules/PublicDirectoryList";
import { PublicSummaryView } from "@/sections/public-portal/molecules/PublicSummaryView";
import { PUBLIC_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";

export interface PublicPortalViewProps {
  readonly initialSlug?: string;
}

const DIRECTORY_PAGE_SIZE = 9;

export function PublicPortalView({ initialSlug }: PublicPortalViewProps) {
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
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(true);

  const loadDirectory = useCallback(async () => {
    setIsLoadingDirectory(true);
    try {
      const res = await paginateDirectory({
        page: directoryPage,
        limit: DIRECTORY_PAGE_SIZE,
        search: search.trim() || undefined,
      });
      setDirectory(res.items);
      setDirectoryTotal(res.pagination?.total ?? res.items.length);
    } catch {
      setDirectory([]);
    } finally {
      setIsLoadingDirectory(false);
    }
  }, [directoryPage, paginateDirectory, search]);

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
    <div className="min-h-[100dvh] bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)]">
      <header className="border-b border-[var(--color-border)] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-emerald-900">
                MasjidFin
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                Transparansi Keuangan Masjid ISAK 35
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href={PUBLIC_ROUTES.LOGIN}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<LogIn className="h-4 w-4" />}
                className="min-h-11 sm:min-h-9"
              >
                Masuk Pengurus
              </Button>
            </Link>
            <Link href={PUBLIC_ROUTES.REGISTER}>
              <Button
                type="button"
                variant="filled"
                color="primary"
                size="sm"
                leftIcon={<UserPlus className="h-4 w-4" />}
                className="min-h-11 sm:min-h-9"
              >
                Daftarkan Masjid
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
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
          isLoading={isLoadingDirectory}
          onSearchChange={(val) => {
            setDirectoryPage(1);
            setSearch(val);
          }}
          onPageChange={setDirectoryPage}
          onSelectSlug={setSelectedSlug}
        />
      </main>
    </div>
  );
}
