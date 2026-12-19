"use client";

import { BarChart3, CalendarCheck, MoonStar, Scale } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { useFundsApi } from "@/modules/funds/presentation/hooks/useFundsApi";
import type {
  FridayCashReportDTO,
  Isak35ActivityReportDTO,
  Isak35PositionReportDTO,
  RamadanDailyReportDTO,
  ReportType,
} from "@/modules/reports/domain/dto/ReportDTO";
import { useReportApi } from "@/modules/reports/presentation/hooks/useReportApi";
import { ClosedPeriodsTableCard } from "@/sections/journals/molecules/ClosedPeriodsTableCard";
import { FridayCashReportView } from "@/sections/reports/molecules/FridayCashReportView";
import { Isak35ActivityTableView } from "@/sections/reports/molecules/Isak35ActivityTableView";
import { Isak35PositionTableView } from "@/sections/reports/molecules/Isak35PositionTableView";
import { RamadanDailyReportView } from "@/sections/reports/molecules/RamadanDailyReportView";
import { ReportFilterBar } from "@/sections/reports/molecules/ReportFilterBar";
import Tabs, { type TabItem } from "@/shared-ui/components/Tabs";
import { showErrorToast } from "@/shared-ui/components/Toast";

const REPORT_TABS: readonly TabItem<ReportType>[] = [
  {
    value: "friday",
    label: "Laporan Jumat",
    icon: <CalendarCheck className="h-4 w-4" />,
  },
  {
    value: "position",
    label: "Posisi Keuangan (ISAK 35)",
    icon: <Scale className="h-4 w-4" />,
  },
  {
    value: "activity",
    label: "Aktivitas (ISAK 35)",
    icon: <BarChart3 className="h-4 w-4" />,
  },
  {
    value: "ramadan",
    label: "Harian Ramadan",
    icon: <MoonStar className="h-4 w-4" />,
  },
];

function getInitialDateRange(): { startDate: string; endDate: string } {
  const now = new Date();
  const endDate = now.toISOString().slice(0, 10);
  const start = new Date(now);
  start.setDate(start.getDate() - 7);
  const startDate = start.toISOString().slice(0, 10);
  return { startDate, endDate };
}

export function ReportDashboardView() {
  const initialRange = getInitialDateRange();
  const { paginate: paginateFunds } = useFundsApi();
  const {
    getFridayCashReport,
    getIsak35PositionReport,
    getIsak35ActivityReport,
    getRamadanDailyReport,
    buildExportUrl,
    isLoading,
  } = useReportApi();

  const [activeTab, setActiveTab] = useState<ReportType>("friday");
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [ramadanDate, setRamadanDate] = useState(initialRange.endDate);
  const [hijriOffset, setHijriOffset] = useState(0);
  const [fundId, setFundId] = useState("");
  const [funds, setFunds] = useState<readonly FundResponseDTO[]>([]);

  const [fridayReport, setFridayReport] = useState<FridayCashReportDTO | null>(
    null,
  );
  const [positionReport, setPositionReport] =
    useState<Isak35PositionReportDTO | null>(null);
  const [activityReport, setActivityReport] =
    useState<Isak35ActivityReportDTO | null>(null);
  const [ramadanReport, setRamadanReport] =
    useState<RamadanDailyReportDTO | null>(null);

  useEffect(() => {
    let active = true;
    void paginateFunds({ page: 1, limit: 100 })
      .then((res) => {
        if (active) setFunds(res.items);
      })
      .catch(() => {
        // Non-blocking filter master data
      });
    return () => {
      active = false;
    };
  }, [paginateFunds]);

  const loadActiveReport = useCallback(async () => {
    const query = {
      startDate,
      endDate,
      fundId: fundId || undefined,
    };

    try {
      if (activeTab === "friday") {
        setFridayReport(await getFridayCashReport(query));
      } else if (activeTab === "position") {
        setPositionReport(await getIsak35PositionReport(query));
      } else if (activeTab === "activity") {
        setActivityReport(await getIsak35ActivityReport(query));
      } else {
        setRamadanReport(await getRamadanDailyReport(ramadanDate, hijriOffset));
      }
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat laporan keuangan.",
      );
    }
  }, [
    activeTab,
    endDate,
    fundId,
    getFridayCashReport,
    getIsak35ActivityReport,
    getIsak35PositionReport,
    getRamadanDailyReport,
    hijriOffset,
    ramadanDate,
    startDate,
  ]);

  useEffect(() => {
    void loadActiveReport();
  }, [loadActiveReport]);

  const csvExportUrl = buildExportUrl({
    type: activeTab,
    format: "csv",
    startDate,
    endDate,
    fundId: fundId || undefined,
  });

  const pdfExportUrl = buildExportUrl({
    type: activeTab,
    format: "pdf",
    startDate,
    endDate,
    fundId: fundId || undefined,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
          Laporan Keuangan Masjid (ISAK 35)
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Laporan kas mingguan Jumat, Laporan Posisi Keuangan (Neraca), dan
          Laporan Aktivitas berbasis standar akuntansi organisasi nirlaba.
        </p>
      </div>

      {activeTab !== "ramadan" ? (
        <ReportFilterBar
          startDate={startDate}
          endDate={endDate}
          fundId={fundId}
          funds={funds}
          isLoading={isLoading}
          csvExportUrl={csvExportUrl}
          pdfExportUrl={pdfExportUrl}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onFundIdChange={setFundId}
          onRefresh={() => void loadActiveReport()}
        />
      ) : null}

      <Tabs
        items={REPORT_TABS}
        value={activeTab}
        onChange={setActiveTab}
        variant="soft"
        ariaLabel="Pilih jenis laporan keuangan"
        responsiveOverflow={false}
      />

      {activeTab === "friday" ? (
        <FridayCashReportView report={fridayReport} isLoading={isLoading} />
      ) : activeTab === "position" ? (
        <Isak35PositionTableView
          report={positionReport}
          isLoading={isLoading}
        />
      ) : activeTab === "activity" ? (
        <Isak35ActivityTableView
          report={activityReport}
          isLoading={isLoading}
        />
      ) : (
        <RamadanDailyReportView
          report={ramadanReport}
          isLoading={isLoading}
          selectedDate={ramadanDate}
          hijriOffset={hijriOffset}
          onDateChange={setRamadanDate}
          onHijriOffsetChange={setHijriOffset}
          onRefresh={() => void loadActiveReport()}
        />
      )}

      <ClosedPeriodsTableCard />
    </div>
  );
}
