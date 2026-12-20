"use client";

import { useCallback, useState } from "react";
import type { PaginationMeta } from "@/core/types/ApiResponse";
import type {
  PaginateMosquesQueryDTO,
  ReviewSubscriptionUpgradeRequestDTO,
  SetCustomDomainRequestDTO,
  SubscriptionUpgradeRequestDTO,
  UpdateMosqueProfileRequestDTO,
  UpdateMosqueStatusRequestDTO,
  UpdateTenantSubscriptionRequestDTO,
} from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type {
  AdoptionStatsResponseDTO,
  CustomDomainSetupResponseDTO,
  MosqueResponseDTO,
  SubscriptionUpgradeItemDTO,
  SubscriptionUpgradeResponseDTO,
  SyncMosquesResponseDTO,
} from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const mosqueApi = createApiExecutor("/api/mosques");

export interface PaginatedMosquesClientResponse {
  items: MosqueResponseDTO[];
  pagination?: PaginationMeta;
}

export function useMosqueApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T>(fn: () => Promise<T>): Promise<T> => {
    setIsLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memproses data masjid";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const paginateAll = useCallback(
    (query?: Partial<PaginateMosquesQueryDTO>) =>
      run(async (): Promise<PaginatedMosquesClientResponse> => {
        const params = new URLSearchParams();
        params.set("scope", "all");
        if (query?.page) params.set("page", String(query.page));
        if (query?.limit) params.set("limit", String(query.limit));
        if (query?.search) params.set("search", query.search);
        if (query?.status && query.status !== "ALL") {
          params.set("status", query.status);
        }

        const res = await mosqueApi.get<MosqueResponseDTO[]>(
          `?${params.toString()}`,
        );
        return {
          items: Array.isArray(res.data) ? res.data : [],
          pagination: res.meta?.pagination,
        };
      }),
    [run],
  );

  const getMyProfile = useCallback(
    () =>
      run(async () => {
        const res = await mosqueApi.get<MosqueResponseDTO>("");
        return res.data;
      }),
    [run],
  );

  const refreshMaster = useCallback(
    () =>
      run(async () => {
        const res = await mosqueApi.post<MosqueResponseDTO>(
          "/refresh-master",
          {},
        );
        return res.data;
      }),
    [run],
  );

  const updateMyProfile = useCallback(
    (payload: UpdateMosqueProfileRequestDTO) =>
      run(async () => {
        const res = await mosqueApi.patch<
          MosqueResponseDTO,
          UpdateMosqueProfileRequestDTO
        >("", payload);
        return res.data;
      }),
    [run],
  );

  const getById = useCallback(
    (id: string) =>
      run(async () => {
        const res = await mosqueApi.get<MosqueResponseDTO>(`/${id}`);
        return res.data;
      }),
    [run],
  );

  const updateById = useCallback(
    (id: string, payload: UpdateMosqueProfileRequestDTO) =>
      run(async () => {
        const res = await mosqueApi.patch<
          MosqueResponseDTO,
          UpdateMosqueProfileRequestDTO
        >(`/${id}`, payload);
        return res.data;
      }),
    [run],
  );

  const updateStatus = useCallback(
    (id: string, payload: UpdateMosqueStatusRequestDTO) =>
      run(async () => {
        const res = await mosqueApi.patch<
          MosqueResponseDTO,
          UpdateMosqueStatusRequestDTO
        >(`/${id}/status`, payload);
        return res.data;
      }),
    [run],
  );

  const syncMosques = useCallback(
    () =>
      run(async () => {
        const res = await mosqueApi.post<SyncMosquesResponseDTO>("/sync", {});
        return res.data;
      }),
    [run],
  );

  const setCustomDomain = useCallback(
    (payload: SetCustomDomainRequestDTO) =>
      run(async () => {
        const res = await mosqueApi.put<
          CustomDomainSetupResponseDTO,
          SetCustomDomainRequestDTO
        >("/custom-domain", payload);
        return res.data;
      }),
    [run],
  );

  const verifyCustomDomain = useCallback(
    () =>
      run(async () => {
        const res = await mosqueApi.post<MosqueResponseDTO>(
          "/custom-domain/verify",
          {},
        );
        return res.data;
      }),
    [run],
  );

  const removeCustomDomain = useCallback(
    () =>
      run(async () => {
        const res = await mosqueApi.delete<MosqueResponseDTO>("/custom-domain");
        return res.data;
      }),
    [run],
  );

  const getAdoptionStats = useCallback(
    () =>
      run(async () => {
        const res = await mosqueApi.get<AdoptionStatsResponseDTO>("/adoption");
        return res.data;
      }),
    [run],
  );

  const requestSubscriptionUpgrade = useCallback(
    (payload: SubscriptionUpgradeRequestDTO) =>
      run(async () => {
        const res = await mosqueApi.post<
          SubscriptionUpgradeResponseDTO,
          SubscriptionUpgradeRequestDTO
        >("/subscription-upgrade", payload);
        return res.data;
      }),
    [run],
  );

  const listSubscriptionUpgrades = useCallback(
    () =>
      run(async () => {
        const res = await mosqueApi.get<readonly SubscriptionUpgradeItemDTO[]>(
          "/subscription-upgrade",
        );
        return res.data;
      }),
    [run],
  );

  const reviewSubscriptionUpgrade = useCallback(
    (requestId: string, payload: ReviewSubscriptionUpgradeRequestDTO) =>
      run(async () => {
        const res = await mosqueApi.post<
          SubscriptionUpgradeItemDTO,
          ReviewSubscriptionUpgradeRequestDTO
        >(`/subscription-upgrade/${requestId}/review`, payload);
        return res.data;
      }),
    [run],
  );

  const updateTenantSubscription = useCallback(
    (tenantId: string, payload: UpdateTenantSubscriptionRequestDTO) =>
      run(async () => {
        const res = await mosqueApi.patch<
          MosqueResponseDTO,
          UpdateTenantSubscriptionRequestDTO
        >(`/${tenantId}/subscription`, payload);
        return res.data;
      }),
    [run],
  );

  return {
    isLoading,
    error,
    paginateAll,
    getMyProfile,
    refreshMaster,
    updateMyProfile,
    getById,
    updateById,
    updateStatus,
    syncMosques,
    setCustomDomain,
    verifyCustomDomain,
    removeCustomDomain,
    getAdoptionStats,
    requestSubscriptionUpgrade,
    listSubscriptionUpgrades,
    reviewSubscriptionUpgrade,
    updateTenantSubscription,
  };
}
