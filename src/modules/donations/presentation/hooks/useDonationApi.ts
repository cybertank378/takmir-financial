"use client";

import { useCallback, useState } from "react";
import type { PaginationMeta } from "@/core/types/ApiResponse";
import type {
  CreateCampaignRequestDTO,
  CreateDonationCheckoutRequestDTO,
  CreatePledgeRequestDTO,
  PaginateCampaignsQueryDTO,
  PaginateDonationsQueryDTO,
  PaginatePledgesQueryDTO,
  UpdateCampaignStatusRequestDTO,
} from "@/modules/donations/domain/dto/DonationRequestDTO";
import type {
  CampaignResponseDTO,
  DonationReceiptResponseDTO,
  DonationResponseDTO,
  PledgeResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

function buildQs(
  query: Record<string, string | number | boolean | undefined>,
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

const api = createApiExecutor();

export function useDonationApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paginateCampaigns = useCallback(
    async (
      query: Partial<PaginateCampaignsQueryDTO> = {},
    ): Promise<{
      items: CampaignResponseDTO[];
      pagination: PaginationMeta | undefined;
    }> => {
      setIsLoading(true);
      setError(null);
      try {
        const qs = buildQs(
          query as Record<string, string | number | boolean | undefined>,
        );
        const res = await api.get<CampaignResponseDTO[]>(`/api/campaigns${qs}`);
        return {
          items: res.data,
          pagination: res.meta?.pagination,
        };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar kampanye donasi";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const getCampaignById = useCallback(
    async (id: string): Promise<CampaignResponseDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.get<CampaignResponseDTO>(`/api/campaigns/${id}`);
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat detail kampanye donasi";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const createCampaign = useCallback(
    async (dto: CreateCampaignRequestDTO): Promise<CampaignResponseDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.post<CampaignResponseDTO>("/api/campaigns", dto);
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal membuat kampanye donasi";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const updateCampaignStatus = useCallback(
    async (
      id: string,
      dto: UpdateCampaignStatusRequestDTO,
    ): Promise<CampaignResponseDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.patch<CampaignResponseDTO>(
          `/api/campaigns/${id}`,
          dto,
        );
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status kampanye";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const paginateDonations = useCallback(
    async (
      query: Partial<PaginateDonationsQueryDTO> = {},
    ): Promise<{
      items: DonationResponseDTO[];
      pagination: PaginationMeta | undefined;
    }> => {
      setIsLoading(true);
      setError(null);
      try {
        const qs = buildQs(
          query as Record<string, string | number | boolean | undefined>,
        );
        const res = await api.get<DonationResponseDTO[]>(`/api/donations${qs}`);
        return {
          items: res.data,
          pagination: res.meta?.pagination,
        };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar transaksi donasi";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const createDonationCheckout = useCallback(
    async (
      dto: CreateDonationCheckoutRequestDTO,
    ): Promise<DonationResponseDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.post<DonationResponseDTO>("/api/donations", dto);
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal membuat invoice pembayaran donasi";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const getDonationStatus = useCallback(
    async (id: string): Promise<DonationResponseDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.get<DonationResponseDTO>(`/api/donations/${id}`);
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memeriksa status pembayaran donasi";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const getDonationReceipt = useCallback(
    async (id: string): Promise<DonationReceiptResponseDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.get<DonationReceiptResponseDTO>(
          `/api/donations/${id}/receipt`,
        );
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat kwitansi donasi resmi";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const paginatePledges = useCallback(
    async (
      query: Partial<PaginatePledgesQueryDTO> = {},
    ): Promise<{
      items: PledgeResponseDTO[];
      pagination: PaginationMeta | undefined;
    }> => {
      setIsLoading(true);
      setError(null);
      try {
        const qs = buildQs(
          query as Record<string, string | number | boolean | undefined>,
        );
        const res = await api.get<PledgeResponseDTO[]>(`/api/pledges${qs}`);
        return {
          items: res.data,
          pagination: res.meta?.pagination,
        };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar ikrar donatur";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const createPledge = useCallback(
    async (dto: CreatePledgeRequestDTO): Promise<PledgeResponseDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.post<PledgeResponseDTO>("/api/pledges", dto);
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal mencatat ikrar donasi rutin";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  return {
    isLoading,
    error,
    paginateCampaigns,
    getCampaignById,
    createCampaign,
    updateCampaignStatus,
    paginateDonations,
    createDonationCheckout,
    getDonationStatus,
    getDonationReceipt,
    paginatePledges,
    createPledge,
  };
}
