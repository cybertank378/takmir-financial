"use client";

import { useCallback, useState } from "react";
import type { PaginationMeta } from "@/core/types/ApiResponse";
import type {
  CloseFiscalPeriodRequestDTO,
  CreateJournalRequestDTO,
  RejectJournalRequestDTO,
  ReverseJournalRequestDTO,
} from "@/modules/journals/domain/dto/JournalRequestDTO";
import type {
  CloseFiscalPeriodResponseDTO,
  FiscalPeriodDTO,
  JournalEntryResponseDTO,
} from "@/modules/journals/domain/dto/JournalResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const journalApi = createApiExecutor("/api/journals");
const periodApi = createApiExecutor("/api/periods");

export function useJournalApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async <T>(fn: () => Promise<T>): Promise<T> => {
    setIsLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memproses data jurnal";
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
      status?: string;
      fundId?: string;
      search?: string;
      startDate?: string;
      endDate?: string;
    }) =>
      run(async () => {
        const res = await journalApi.get<JournalEntryResponseDTO[]>("", {
          params,
        });
        return {
          items: res.data,
          pagination: res.meta?.pagination as PaginationMeta | undefined,
        };
      }),
    [run],
  );

  const getById = useCallback(
    (id: string) =>
      run(async () => {
        const res = await journalApi.get<JournalEntryResponseDTO>(`/${id}`);
        return res.data;
      }),
    [run],
  );

  const create = useCallback(
    (payload: CreateJournalRequestDTO, idempotencyKey?: string) =>
      run(async () => {
        const res = await journalApi.post<
          JournalEntryResponseDTO,
          CreateJournalRequestDTO
        >("", payload, { idempotencyKey });
        return res.data;
      }),
    [run],
  );

  const approve = useCallback(
    (id: string) =>
      run(async () => {
        const res = await journalApi.post<JournalEntryResponseDTO>(
          `/${id}/approve`,
          {},
        );
        return res.data;
      }),
    [run],
  );

  const reverse = useCallback(
    (id: string, payload: ReverseJournalRequestDTO, idempotencyKey?: string) =>
      run(async () => {
        const res = await journalApi.post<
          JournalEntryResponseDTO,
          ReverseJournalRequestDTO
        >(`/${id}/reverse`, payload, { idempotencyKey });
        return res.data;
      }),
    [run],
  );

  const closeFiscalPeriod = useCallback(
    (payload: CloseFiscalPeriodRequestDTO) =>
      run(async () => {
        const res = await periodApi.post<
          CloseFiscalPeriodResponseDTO,
          CloseFiscalPeriodRequestDTO
        >("/close", payload);
        return res.data;
      }),
    [run],
  );

  const submitDraft = useCallback(
    (id: string, idempotencyKey?: string) =>
      run(async () => {
        const res = await journalApi.post<JournalEntryResponseDTO>(
          `/${id}/submit`,
          {},
          { idempotencyKey },
        );
        return res.data;
      }),
    [run],
  );

  const rejectJournal = useCallback(
    (id: string, reason: string) =>
      run(async () => {
        const res = await journalApi.post<
          JournalEntryResponseDTO,
          RejectJournalRequestDTO
        >(`/${id}/reject`, { reason });
        return res.data;
      }),
    [run],
  );

  const listFiscalPeriods = useCallback(
    () =>
      run(async () => {
        const res = await periodApi.get<FiscalPeriodDTO[]>("");
        return Array.isArray(res.data) ? res.data : [];
      }),
    [run],
  );

  return {
    isLoading,
    error,
    paginate,
    getById,
    create,
    approve,
    submitDraft,
    rejectJournal,
    reverse,
    closeFiscalPeriod,
    listFiscalPeriods,
  };
}
