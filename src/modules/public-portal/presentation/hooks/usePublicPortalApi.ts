"use client";

import { useCallback, useState } from "react";
import type { PaginationMeta } from "@/core/types/ApiResponse";
import type {
  PaginatePublicDirectoryQueryDTO,
  PublicDashboardDTO,
  PublicMosqueDirectoryDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const api = createApiExecutor();

export function usePublicPortalApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getDashboard = useCallback(
    async (slug?: string): Promise<PublicDashboardDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const qs = slug ? `?slug=${encodeURIComponent(slug)}` : "";
        const res = await api.get<PublicDashboardDTO>(
          `/api/public/dashboard${qs}`,
        );
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat transparansi publik masjid";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const paginateDirectory = useCallback(
    async (
      query: Partial<PaginatePublicDirectoryQueryDTO> = {},
    ): Promise<{
      items: PublicMosqueDirectoryDTO[];
      pagination: PaginationMeta | undefined;
    }> => {
      setIsLoading(true);
      setError(null);
      try {
        const sp = new URLSearchParams();
        if (query.page) sp.set("page", String(query.page));
        if (query.limit) sp.set("limit", String(query.limit));
        if (query.search) sp.set("search", query.search);
        if (query.regionCode) sp.set("regionCode", query.regionCode);
        if (query.mosqueType) sp.set("mosqueType", query.mosqueType);
        if (query.district) sp.set("district", query.district);
        const qs = sp.toString();
        const res = await api.get<PublicMosqueDirectoryDTO[]>(
          `/api/public/directory${qs ? `?${qs}` : ""}`,
        );
        return {
          items: res.data,
          pagination: res.meta?.pagination,
        };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat direktori masjid publik";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const buildPublicExportUrl = useCallback((slug?: string): string => {
    return slug
      ? `/api/public/export?slug=${encodeURIComponent(slug)}`
      : "/api/public/export";
  }, []);

  return {
    isLoading,
    error,
    getDashboard,
    paginateDirectory,
    buildPublicExportUrl,
  };
}
