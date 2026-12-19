"use client";

import { useCallback, useState } from "react";
import type { PaginationMeta } from "@/core/types/ApiResponse";
import type {
  InviteUserRequestDTO,
  UpdateUserRoleRequestDTO,
} from "@/modules/users/domain/dto/UserRequestDTO";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const userApi = createApiExecutor("/api/users");

export function useUserApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T>(fn: () => Promise<T>): Promise<T> => {
    setIsLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memproses data pengurus";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const paginate = useCallback(
    (params?: { page?: number; limit?: number; search?: string }) =>
      run(async () => {
        const res = await userApi.get<UserMemberResponseDTO[]>("", { params });
        return {
          items: res.data,
          pagination: res.meta?.pagination as PaginationMeta | undefined,
        };
      }),
    [run],
  );

  const invite = useCallback(
    (payload: InviteUserRequestDTO) =>
      run(async () => {
        const res = await userApi.post<
          UserMemberResponseDTO,
          InviteUserRequestDTO
        >("", payload);
        return res.data;
      }),
    [run],
  );

  const updateRole = useCallback(
    (id: string, payload: UpdateUserRoleRequestDTO) =>
      run(async () => {
        const res = await userApi.patch<
          UserMemberResponseDTO,
          UpdateUserRoleRequestDTO
        >(`/${id}`, payload);
        return res.data;
      }),
    [run],
  );

  const deactivate = useCallback(
    (id: string) =>
      run(async () => {
        const res = await userApi.delete<{ deactivated: boolean }>(`/${id}`);
        return res.data;
      }),
    [run],
  );

  return {
    isLoading,
    error,
    paginate,
    invite,
    updateRole,
    deactivate,
  };
}
