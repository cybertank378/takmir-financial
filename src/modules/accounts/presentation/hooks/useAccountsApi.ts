"use client";

import { useCallback, useState } from "react";
import type { PaginationMeta } from "@/core/types/ApiResponse";
import type { CreateAccountRequestDTO } from "@/modules/accounts/domain/dto/AccountRequestDTO";
import type { AccountResponseDTO } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const accountsApi = createApiExecutor("/api/accounts");

export function useAccountsApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T>(fn: () => Promise<T>): Promise<T> => {
    setIsLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memproses data akun";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const paginate = useCallback(
    (params?: {
      page?: number;
      limit?: number;
      fundId?: string;
      accountType?: string;
      search?: string;
    }) =>
      run(async () => {
        const res = await accountsApi.get<AccountResponseDTO[]>("", { params });
        return {
          items: res.data,
          pagination: res.meta?.pagination as PaginationMeta | undefined,
        };
      }),
    [run],
  );

  const create = useCallback(
    (payload: CreateAccountRequestDTO) =>
      run(async () => {
        const res = await accountsApi.post<
          AccountResponseDTO,
          CreateAccountRequestDTO
        >("", payload);
        return res.data;
      }),
    [run],
  );

  const deactivate = useCallback(
    (id: string) =>
      run(async () => {
        const res = await accountsApi.delete<{ deactivated: boolean }>(
          `/${id}`,
        );
        return res.data;
      }),
    [run],
  );

  return {
    isLoading,
    error,
    paginate,
    create,
    deactivate,
  };
}
