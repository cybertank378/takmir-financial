import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { FileStorageInterface } from "@/core/utils/FileStorageInterface";
import type { FileDocumentEntity } from "@/modules/files/domain/entities/FileDocumentEntity";
import type { IFileRepository } from "@/modules/files/domain/interfaces/IFileRepository";
import type { FileAuthorizationPolicy } from "@/modules/files/domain/policies/FileAuthorizationPolicy";

export interface StreamPrivateFileInput {
  readonly documentId: string;
  readonly context: AuthorizationContext;
}

export interface StreamPrivateFileOutput {
  readonly document: FileDocumentEntity;
  readonly bytes: Uint8Array;
}

export class StreamPrivateFileUseCase extends BaseUseCase<
  StreamPrivateFileInput,
  StreamPrivateFileOutput
> {
  constructor(
    private readonly storage: FileStorageInterface,
    private readonly fileRepository: IFileRepository,
    private readonly policy: FileAuthorizationPolicy,
  ) {
    super();
  }

  public async execute(
    input: StreamPrivateFileInput,
  ): Promise<Result<StreamPrivateFileOutput, AppError>> {
    const documentId = input.documentId.trim();
    if (!documentId) {
      return Result.fail(
        new AppError("ID dokumen tidak valid", {
          code: "ERR_INVALID_DOCUMENT_ID",
          statusCode: 400,
        }),
      );
    }

    const document = await this.fileRepository.findById(documentId);
    if (!document) {
      return Result.fail(
        new AppError("Dokumen bukti tidak ditemukan", {
          code: "ERR_FILE_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    const authResult = this.policy.canRead(input.context, document.tenantId);
    if (authResult.isFailure) {
      return Result.fail(authResult.getError());
    }

    try {
      const bytes = await this.storage.read(document.storagePath);
      if (!bytes) {
        return Result.fail(
          new AppError("File fisik bukti tidak ditemukan di penyimpanan", {
            code: "ERR_FILE_MISSING_ON_DISK",
            statusCode: 404,
          }),
        );
      }
      return Result.ok({ document, bytes });
    } catch (error) {
      if (error instanceof AppError) {
        return Result.fail(error);
      }
      return Result.fail(
        new AppError("Gagal membaca file dokumen", {
          code: "ERR_FILE_READ_FAILED",
          statusCode: 500,
          cause: error,
        }),
      );
    }
  }
}
