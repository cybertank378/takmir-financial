"use client";

import { useCallback, useState } from "react";
import type { UploadOutput } from "@/core/base/BaseUploadUseCase";
import type { ApiResponse } from "@/core/types/ApiResponse";

export function useFileApi() {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadReceipt = useCallback(
    async (file: File): Promise<UploadOutput> => {
      setIsUploading(true);
      setError(null);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/files/upload", {
          method: "POST",
          body: formData,
          credentials: "include",
        });

        const payload = (await response.json()) as ApiResponse<UploadOutput>;
        if (!response.ok || !payload.success) {
          throw new Error(
            payload.message || "Gagal mengunggah bukti kwitansi.",
          );
        }

        return payload.data;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Gagal mengunggah bukti kwitansi.";
        setError(message);
        throw new Error(message);
      } finally {
        setIsUploading(false);
      }
    },
    [],
  );

  return {
    isUploading,
    error,
    uploadReceipt,
  };
}
