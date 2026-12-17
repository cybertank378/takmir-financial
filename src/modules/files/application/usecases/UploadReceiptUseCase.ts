import {
  BaseUploadUseCase,
  type UploadConstraints,
  type UploadInput,
  type UploadOutput,
} from "@/core/base/BaseUploadUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { FileStorageInterface } from "@/core/utils/FileStorageInterface";
import type { IFileRepository } from "@/modules/files/domain/interfaces/IFileRepository";

export const RECEIPT_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const RECEIPT_MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export const RECEIPT_UPLOAD_CONSTRAINTS: UploadConstraints = {
  allowedMimeTypes: RECEIPT_ALLOWED_MIME_TYPES,
  maxSizeBytes: RECEIPT_MAX_SIZE_BYTES,
};

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export class UploadReceiptUseCase extends BaseUploadUseCase<
  UploadInput,
  UploadOutput
> {
  constructor(
    private readonly storage: FileStorageInterface,
    private readonly fileRepository: IFileRepository,
  ) {
    super();
  }

  public async execute(
    input: UploadInput,
  ): Promise<Result<UploadOutput, AppError>> {
    const validation = this.validateUpload(input, RECEIPT_UPLOAD_CONSTRAINTS);
    if (validation.isFailure) {
      return Result.fail(validation.getError());
    }

    const extension = MIME_TO_EXTENSION[input.mimeType] ?? "bin";
    const documentId = crypto.randomUUID();
    const bytes =
      input.buffer instanceof Uint8Array
        ? input.buffer
        : new Uint8Array(input.buffer);
    const safeTenantSegment = input.tenantId
      .trim()
      .replace(/[^a-z0-9_-]/gi, "_");

    try {
      const stored = await this.storage.save(bytes, extension, {
        contentType: input.mimeType,
        folder: `${safeTenantSegment}/receipts`,
      });

      const record = await this.fileRepository.create({
        id: documentId,
        tenantId: input.tenantId,
        originalName: input.fileName,
        storagePath: stored.storageKey,
        mimeType: input.mimeType,
        sizeBytes: stored.sizeBytes,
        uploadedBy: input.uploadedBy,
      });

      return Result.ok({
        documentId: record.id,
        originalName: record.originalName,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
        storagePath: record.storagePath,
      });
    } catch (error) {
      if (error instanceof AppError) {
        return Result.fail(error);
      }
      return Result.fail(
        new AppError("Gagal menyimpan bukti kwitansi", {
          code: "ERR_FILE_UPLOAD_FAILED",
          statusCode: 500,
          cause: error,
        }),
      );
    }
  }
}
