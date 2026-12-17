"use client";

import { Download, FileSpreadsheet, FileText, RefreshCw } from "lucide-react";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import DateField from "@/shared-ui/components/DateField";
import FormGrid from "@/shared-ui/components/Form/FormGrid";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";

export interface ReportFilterBarProps {
  readonly startDate: string;
  readonly endDate: string;
  readonly fundId: string;
  readonly funds: readonly FundResponseDTO[];
  readonly isLoading: boolean;
  readonly csvExportUrl: string;
  readonly pdfExportUrl: string;
  readonly onStartDateChange: (value: string) => void;
  readonly onEndDateChange: (value: string) => void;
  readonly onFundIdChange: (value: string) => void;
  readonly onRefresh: () => void;
}

export function ReportFilterBar({
  startDate,
  endDate,
  fundId,
  funds,
  isLoading,
  csvExportUrl,
  pdfExportUrl,
  onStartDateChange,
  onEndDateChange,
  onFundIdChange,
  onRefresh,
}: ReportFilterBarProps) {
  const fundOptions: SelectOption[] = [
    { value: "", label: "Semua Pos Dana" },
    ...funds.map((fund) => ({
      value: fund.id,
      label: `${fund.code} — ${fund.name}`,
    })),
  ];

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <FormGrid cols={2} className="grid-cols-1 md:grid-cols-3">
        <DateField
          label="Tanggal Mulai"
          value={startDate}
          onChange={(event) => onStartDateChange(event.target.value)}
          disabled={isLoading}
        />
        <DateField
          label="Tanggal Akhir"
          value={endDate}
          onChange={(event) => onEndDateChange(event.target.value)}
          disabled={isLoading}
        />
        <SelectField
          label="Filter Pos Dana"
          options={fundOptions}
          value={fundId}
          onChange={(event) => onFundIdChange(event.target.value)}
          disabled={isLoading}
        />
      </FormGrid>

      <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={onRefresh}
          loading={isLoading}
          className="min-h-11 w-full sm:w-auto"
        >
          Tampilkan Laporan
        </Button>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <a href={csvExportUrl} download className="w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              color="primary"
              leftIcon={<FileSpreadsheet className="h-4 w-4" />}
              rightIcon={<Download className="h-3.5 w-3.5" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Export CSV (Excel)
            </Button>
          </a>
          <a href={pdfExportUrl} download className="w-full sm:w-auto">
            <Button
              type="button"
              variant="filled"
              color="primary"
              leftIcon={<FileText className="h-4 w-4" />}
              rightIcon={<Download className="h-3.5 w-3.5" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Export PDF
            </Button>
          </a>
        </div>
      </div>
    </Card>
  );
}
