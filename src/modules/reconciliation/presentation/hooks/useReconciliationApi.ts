"use client";

import { useCallback, useState } from "react";
import {
  createPaginationMeta,
  type PaginatedResultDTO,
} from "@/core/base/PaginationDTO";
import type {
  ListBankTransactionsQueryDTO,
  MatchBankTransactionRequestDTO,
  UploadBankStatementRequestDTO,
} from "@/modules/reconciliation/domain/dto/ReconciliationRequestDTO";
import type {
  AutoMatchResultDTO,
  BankTransactionResponseDTO,
  UploadBankStatementResultDTO,
} from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const reconciliationApi = createApiExecutor("/api/reconciliation");

export function useReconciliationApi() {
  const [isLoading, setIsLoading] = useState(false);

  const listTransactions = useCallback(
    async (
      query: ListBankTransactionsQueryDTO = {},
    ): Promise<PaginatedResultDTO<BankTransactionResponseDTO>> => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.page) params.set("page", String(query.page));
        if (query.limit) params.set("limit", String(query.limit));
        if (query.status) params.set("status", query.status);
        if (query.search) params.set("search", query.search);
        const qs = params.toString() ? `?${params.toString()}` : "";

        const res =
          await reconciliationApi.get<readonly BankTransactionResponseDTO[]>(
            qs,
          );
        const items = Array.isArray(res.data) ? res.data : [];
        return {
          items,
          pagination:
            res.meta?.pagination ??
            createPaginationMeta(
              query.page ?? 1,
              query.limit ?? 20,
              items.length,
            ),
        };
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const uploadStatement = useCallback(
    async (
      payload: UploadBankStatementRequestDTO,
    ): Promise<UploadBankStatementResultDTO> => {
      setIsLoading(true);
      try {
        const res = await reconciliationApi.post<
          UploadBankStatementResultDTO,
          UploadBankStatementRequestDTO
        >("", payload);
        return res.data;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const matchTransaction = useCallback(
    async (
      transactionId: string,
      payload: MatchBankTransactionRequestDTO,
    ): Promise<BankTransactionResponseDTO> => {
      setIsLoading(true);
      try {
        const res = await reconciliationApi.post<
          BankTransactionResponseDTO,
          MatchBankTransactionRequestDTO
        >(`/${transactionId}/match`, payload);
        return res.data;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const autoMatch = useCallback(async (): Promise<AutoMatchResultDTO> => {
    setIsLoading(true);
    try {
      const res = await reconciliationApi.post<
        AutoMatchResultDTO,
        Record<string, never>
      >("/auto-match", {});
      return res.data;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    listTransactions,
    uploadStatement,
    matchTransaction,
    autoMatch,
  };
}
