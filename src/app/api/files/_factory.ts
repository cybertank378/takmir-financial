import { createFileStorageService } from "@/core/utils/createFileStorageService";
import { StreamPrivateFileUseCase } from "@/modules/files/application/usecases/StreamPrivateFileUseCase";
import { UploadReceiptUseCase } from "@/modules/files/application/usecases/UploadReceiptUseCase";
import { FileAuthorizationPolicy } from "@/modules/files/domain/policies/FileAuthorizationPolicy";
import { FileController } from "@/modules/files/infrastructure/http/FileController";
import { StatelessFileRepository } from "@/modules/files/infrastructure/repo/StatelessFileRepository";

export function createFileController(): FileController {
  const storage = createFileStorageService();
  const repository = new StatelessFileRepository();
  const policy = new FileAuthorizationPolicy();

  const uploadReceiptUseCase = new UploadReceiptUseCase(storage, repository);
  const streamPrivateFileUseCase = new StreamPrivateFileUseCase(
    storage,
    repository,
    policy,
  );

  return new FileController(
    uploadReceiptUseCase,
    streamPrivateFileUseCase,
    policy,
  );
}
