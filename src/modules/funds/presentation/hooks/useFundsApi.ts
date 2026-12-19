"use client";

import { useCallback, useState } from "react";
import type { PaginationMeta } from "@/core/types/ApiResponse";
import type {
  CreateFundRequestDTO,
  UpdateFundRequestDTO,
} from "@/modules/funds/domain/dto/FundRequestDTO";
import type {
  FundResponseDTO,
  FundSummaryDTO,
} from "@/modules/funds/domain/dto/FundResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const fundsApi = createApiExecutor("/api/funds");

export function useFundsApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T>(fn: () => Promise<T>): Promise<T> => {
    setIsLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memproses data dana";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const paginate = useCallback(
    (params?: { page?: number; limit?: number; search?: string }) =>
      run(async () => {
        const res = await fundsApi.get<FundResponseDTO[]>("", { params });
        return {
          items: res.data,
          pagination: res.meta?.pagination as PaginationMeta | undefined,
        };
      }),
    [run],
  );

  const getSummary = useCallback(
    () =>
      run(async () => {
        const res = await fundsApi.get<FundSummaryDTO>("/summary");
        return res.data;
      }),
    [run],
  );

  const getById = useCallback(
    (id: string) =>
      run(async () => {
        const res = await fundsApi.get<FundResponseDTO>(`/${id}`);
        return res.data;
      }),
    [run],
  );

  const create = useCallback(
    (payload: CreateFundRequestDTO) =>
      run(async () => {
        const res = await fundsApi.post<FundResponseDTO, CreateFundRequestDTO>(
          "",
          payload,
        );
        return res.data;
      }),
    [run],
  );

  const update = useCallback(
    (id: string, payload: UpdateFundRequestDTO) =>
      run(async () => {
        const res = await fundsApi.patch<FundResponseDTO, UpdateFundRequestDTO>(
          `/${id}`,
          payload,
        );
        return res.data;
      }),
    [run],
  );

  return {
    isLoading,
    error,
    paginate,
    getSummary,
    getById,
    create,
    update,
  };
}
