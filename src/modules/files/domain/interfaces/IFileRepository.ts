import type { FileDocumentEntity } from "@/modules/files/domain/entities/FileDocumentEntity";

export interface CreateFileMetadataInput {
  readonly id: string;
  readonly tenantId: string;
  readonly originalName: string;
  readonly storagePath: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly uploadedBy: string;
}

export interface IFileRepository {
  create(input: CreateFileMetadataInput): Promise<FileDocumentEntity>;
  findById(documentId: string): Promise<FileDocumentEntity | null>;
}
