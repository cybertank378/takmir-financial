"use client";

import { useCallback, useState } from "react";
import type { UpdateMosqueProfileRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const mosqueApi = createApiExecutor("/api/mosques");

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

  const getMyProfile = useCallback(
    () =>
      run(async () => {
        const res = await mosqueApi.get<MosqueResponseDTO>("");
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

  return {
    isLoading,
    error,
    getMyProfile,
    updateMyProfile,
    getById,
    updateById,
  };
}
