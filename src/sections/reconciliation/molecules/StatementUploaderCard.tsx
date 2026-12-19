"use client";

import { Sparkles, UploadCloud } from "lucide-react";
import { useState } from "react";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { FileUploadField } from "@/shared-ui/components/FileUploadField";
import { showErrorToast } from "@/shared-ui/components/Toast";

export interface StatementUploaderCardProps {
  readonly isSubmitting?: boolean;
  readonly isAutoMatching?: boolean;
  readonly onUploadCsv: (fileName: string, csvContent: string) => Promise<void>;
  readonly onAutoMatch: () => Promise<void>;
}

export function StatementUploaderCard({
  isSubmitting = false,
  isAutoMatching = false,
  onUploadCsv,
  onAutoMatch,
}: StatementUploaderCardProps) {
  const { isOnline } = useNetworkStatus();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | undefined>(undefined);

  const handleFileChange = (file: File | null) => {
    setFileError(undefined);
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const isCsv =
      file.name.toLowerCase().endsWith(".csv") ||
      file.type === "text/csv" ||
      file.type === "application/vnd.ms-excel";

    if (!isCsv) {
      setFileError("Format file wajib berupa CSV (.csv) mutasi rekening bank.");
      setSelectedFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileError("Ukuran file CSV maksimal 5MB.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleUploadClick = async () => {
    if (!selectedFile) {
      setFileError("Pilih file CSV mutasi bank terlebih dahulu.");
      return;
    }

    try {
      const content = await selectedFile.text();
      await onUploadCsv(selectedFile.name, content);
      setSelectedFile(null);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal membaca atau mengunggah file CSV mutasi bank.";
      setFileError(message);
      showErrorToast(message);
    }
  };

  return (
    <Card
      title="Unggah Mutasi Bank (CSV)"
      subtitle="Impor rekening koran CSV (kolom: tanggal, deskripsi, nominal, referensi) untuk dicocokkan dengan jurnal POSTED."
    >
      <div className="space-y-4">
        <FileUploadField
          label="File CSV Mutasi Bank"
          accept=".csv,text/csv"
          value={selectedFile}
          onChange={handleFileChange}
          error={fileError}
          disabled={!isOnline || isSubmitting}
          helperText="Mendukung pemisah koma (,) atau titik koma (;), UTF-8 BOM, dan nominal bulat Rupiah."
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="primary"
              loading={isSubmitting}
              disabled={!isOnline || !selectedFile || isSubmitting}
              leftIcon={<UploadCloud className="h-4 w-4" />}
              onClick={() => void handleUploadClick()}
              className="min-h-11"
            >
              Unggah Mutasi CSV
            </Button>

            <Button
              type="button"
              variant="outline"
              loading={isAutoMatching}
              disabled={!isOnline || isAutoMatching}
              leftIcon={<Sparkles className="h-4 w-4" />}
              onClick={() => void onAutoMatch()}
              className="min-h-11"
            >
              Cocokkan Otomatis
            </Button>
          </div>

          {!isOnline && (
            <Badge color="warning" variant="soft">
              Mode Offline — Unggah dinonaktifkan
            </Badge>
          )}
        </div>
      </div>
    </Card>
  );
}
