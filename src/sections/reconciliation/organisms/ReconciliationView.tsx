"use client";

import { useCallback, useEffect, useState } from "react";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
import type { BankTransactionResponseDTO } from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import { useReconciliationApi } from "@/modules/reconciliation/presentation/hooks/useReconciliationApi";
import {
  BankTransactionTableView,
  type ReconciliationStatusFilter,
} from "@/sections/reconciliation/molecules/BankTransactionTableView";
import { MatchingModal } from "@/sections/reconciliation/molecules/MatchingModal";
import { StatementUploaderCard } from "@/sections/reconciliation/molecules/StatementUploaderCard";
import { FeatureGate } from "@/shared-ui/components/FeatureGate";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface ReconciliationViewProps {
  readonly initialTransactions?: readonly BankTransactionResponseDTO[];
  readonly initialPostedJournals?: readonly JournalEntryResponseDTO[];
  readonly planCode?: string | null;
  readonly subscriptionStatus?: string | null;
}

export function ReconciliationView({
  initialTransactions,
  initialPostedJournals,
  planCode = "PRO",
  subscriptionStatus = "ACTIVE",
}: ReconciliationViewProps) {
  const { listTransactions, uploadStatement, matchTransaction, autoMatch } =
    useReconciliationApi();
  const { paginate } = useJournalApi();

  const [transactions, setTransactions] = useState<
    readonly BankTransactionResponseDTO[]
  >(initialTransactions ?? []);
  const [postedJournals, setPostedJournals] = useState<
    readonly JournalEntryResponseDTO[]
  >(initialPostedJournals ?? []);
  const [isLoadingList, setIsLoadingList] = useState(!initialTransactions);
  const [isUploading, setIsUploading] = useState(false);
  const [isAutoMatching, setIsAutoMatching] = useState(false);
  const [isMatching, setIsMatching] = useState(false);

  const [statusFilter, setStatusFilter] =
    useState<ReconciliationStatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTransaction, setActiveTransaction] =
    useState<BankTransactionResponseDTO | null>(null);

  const loadData = useCallback(async () => {
    setIsLoadingList(true);
    try {
      const [txRes, journalRes] = await Promise.all([
        listTransactions({
          page: 1,
          limit: 50,
          status: statusFilter === "ALL" ? undefined : statusFilter,
          search: searchQuery.trim() || undefined,
        }),
        paginate({ page: 1, limit: 50, status: "POSTED" }),
      ]);
      setTransactions(txRes.items);
      setPostedJournals(journalRes.items);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memuat data rekonsiliasi bank.";
      showErrorToast(message);
    } finally {
      setIsLoadingList(false);
    }
  }, [listTransactions, paginate, searchQuery, statusFilter]);

  useEffect(() => {
    if (initialTransactions) return;
    void loadData();
  }, [initialTransactions, loadData]);

  const handleUploadCsv = async (fileName: string, csvContent: string) => {
    setIsUploading(true);
    try {
      const res = await uploadStatement({ fileName, csvContent });
      showSuccessToast(
        `${res.importedCount} baris mutasi bank berhasil diimpor.`,
      );
      await loadData();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengunggah mutasi bank.";
      showErrorToast(message);
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  const handleAutoMatch = async () => {
    setIsAutoMatching(true);
    try {
      const res = await autoMatch();
      showSuccessToast(
        `Pencocokan otomatis selesai: ${res.matchedCount} cocok, ${res.reconciledCount} terekonsiliasi.`,
      );
      await loadData();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menjalankan pencocokan otomatis.";
      showErrorToast(message);
    } finally {
      setIsAutoMatching(false);
    }
  };

  const handleConfirmMatch = async (
    transactionId: string,
    journalId: string,
  ) => {
    setIsMatching(true);
    try {
      await matchTransaction(transactionId, {
        journalId,
        markAsReconciled: true,
      });
      showSuccessToast("Transaksi mutasi bank berhasil direkonsiliasi.");
      setActiveTransaction(null);
      await loadData();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mencocokkan transaksi mutasi bank.";
      showErrorToast(message);
    } finally {
      setIsMatching(false);
    }
  };

  return (
    <div className="space-y-6">
      <FeatureGate
        feature="bank_reconciliation"
        planCode={planCode}
        subscriptionStatus={subscriptionStatus}
      >
        <StatementUploaderCard
          isSubmitting={isUploading}
          isAutoMatching={isAutoMatching}
          onUploadCsv={handleUploadCsv}
          onAutoMatch={handleAutoMatch}
        />
      </FeatureGate>

      <BankTransactionTableView
        items={transactions}
        isLoading={isLoadingList}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenMatchModal={setActiveTransaction}
      />

      <MatchingModal
        open={Boolean(activeTransaction)}
        transaction={activeTransaction}
        postedJournals={postedJournals}
        isSubmitting={isMatching}
        onClose={() => setActiveTransaction(null)}
        onConfirmMatch={handleConfirmMatch}
      />
    </div>
  );
}
