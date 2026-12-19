import type { AppError } from "@/core/errors/AppError";
import { ValidationError } from "@/core/errors/ValidationError";
import { BaseUseCase } from "./BaseUseCase";
import { Result } from "./Result";

export interface UploadInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Uint8Array | ArrayBuffer;
  tenantId: string;
  uploadedBy: string;
}

export interface UploadOutput {
  documentId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
}

export interface UploadConstraints {
  allowedMimeTypes: readonly string[];
  maxSizeBytes: number;
}

export abstract class BaseUploadUseCase<
  TInput extends UploadInput = UploadInput,
  TOutput = UploadOutput,
> extends BaseUseCase<TInput, TOutput> {
  protected validateUpload(
    input: UploadInput,
    constraints: UploadConstraints,
  ): Result<void, AppError> {
    if (!input.fileName || input.fileName.trim().length === 0) {
      return Result.fail(
        new ValidationError("Nama file tidak boleh kosong", [
          { field: "fileName", message: "Nama file wajib diisi" },
        ]),
      );
    }

    if (input.sizeBytes <= 0) {
      return Result.fail(
        new ValidationError("File kosong tidak diperbolehkan", [
          { field: "file", message: "Ukuran file harus lebih dari 0 byte" },
        ]),
      );
    }

    if (input.sizeBytes > constraints.maxSizeBytes) {
      return Result.fail(
        new ValidationError("Ukuran file melebihi batas maksimum", [
          {
            field: "file",
            message: `Ukuran file maksimal ${constraints.maxSizeBytes} byte`,
          },
        ]),
      );
    }

    if (!constraints.allowedMimeTypes.includes(input.mimeType)) {
      return Result.fail(
        new ValidationError("Tipe file tidak didukung", [
          {
            field: "mimeType",
            message: `Tipe file harus salah satu dari: ${constraints.allowedMimeTypes.join(", ")}`,
          },
        ]),
      );
    }

    return Result.ok(undefined);
  }
}
