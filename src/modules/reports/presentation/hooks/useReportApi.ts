"use client";

import { useCallback, useState } from "react";
import type {
  FridayCashReportDTO,
  Isak35ActivityReportDTO,
  Isak35PositionReportDTO,
  RamadanDailyReportDTO,
  ReportExportQueryDTO,
  ReportPeriodQueryDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const api = createApiExecutor();

function buildPeriodQs(query: ReportPeriodQueryDTO): string {
  const sp = new URLSearchParams();
  sp.set("startDate", query.startDate);
  sp.set("endDate", query.endDate);
  if (query.fundId) {
    sp.set("fundId", query.fundId);
  }
  return sp.toString();
}

export function useReportApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getFridayCashReport = useCallback(
    async (query: ReportPeriodQueryDTO): Promise<FridayCashReportDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.get<FridayCashReportDTO>(
          `/api/reports/friday?${buildPeriodQs(query)}`,
        );
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memuat laporan kas Jumat";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const getIsak35PositionReport = useCallback(
    async (query: ReportPeriodQueryDTO): Promise<Isak35PositionReportDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.get<Isak35PositionReportDTO>(
          `/api/reports/isak35/position?${buildPeriodQs(query)}`,
        );
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat Laporan Posisi Keuangan ISAK 35";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const getIsak35ActivityReport = useCallback(
    async (query: ReportPeriodQueryDTO): Promise<Isak35ActivityReportDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.get<Isak35ActivityReportDTO>(
          `/api/reports/isak35/activity?${buildPeriodQs(query)}`,
        );
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat Laporan Aktivitas ISAK 35";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const getRamadanDailyReport = useCallback(
    async (date: string, hijriOffset = 0): Promise<RamadanDailyReportDTO> => {
      setIsLoading(true);
      setError(null);
      try {
        const sp = new URLSearchParams({
          date,
          hijri_offset: String(hijriOffset),
        });
        const res = await api.get<RamadanDailyReportDTO>(
          `/api/reports/ramadan-daily?${sp.toString()}`,
        );
        return res.data;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat Laporan Kas Harian Ramadan";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const buildExportUrl = useCallback((query: ReportExportQueryDTO): string => {
    const sp = new URLSearchParams();
    sp.set("startDate", query.startDate);
    sp.set("endDate", query.endDate);
    sp.set("type", query.type);
    sp.set("format", query.format);
    if (query.fundId) {
      sp.set("fundId", query.fundId);
    }
    return `/api/reports/export?${sp.toString()}`;
  }, []);

  return {
    isLoading,
    error,
    getFridayCashReport,
    getIsak35PositionReport,
    getIsak35ActivityReport,
    getRamadanDailyReport,
    buildExportUrl,
  };
}
