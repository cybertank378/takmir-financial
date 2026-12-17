import { prisma } from "@/libs/prisma";
import { FileDocumentEntity } from "@/modules/files/domain/entities/FileDocumentEntity";
import type {
  CreateFileMetadataInput,
  IFileRepository,
} from "@/modules/files/domain/interfaces/IFileRepository";

export class PrismaFileRepository implements IFileRepository {
  public async create(
    input: CreateFileMetadataInput,
  ): Promise<FileDocumentEntity> {
    const row = await prisma.fileMetadata.create({
      data: {
        id: input.id,
        tenantId: input.tenantId,
        originalName: input.originalName,
        storagePath: input.storagePath,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        uploadedBy: input.uploadedBy,
      },
    });

    return FileDocumentEntity.create({
      id: row.id,
      tenantId: row.tenantId,
      originalName: row.originalName,
      storagePath: row.storagePath,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      uploadedBy: row.uploadedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  public async findById(
    documentId: string,
  ): Promise<FileDocumentEntity | null> {
    const row = await prisma.fileMetadata.findFirst({
      where: {
        id: documentId,
        deletedAt: null,
      },
    });

    if (!row) {
      return null;
    }

    return FileDocumentEntity.create({
      id: row.id,
      tenantId: row.tenantId,
      originalName: row.originalName,
      storagePath: row.storagePath,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      uploadedBy: row.uploadedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
