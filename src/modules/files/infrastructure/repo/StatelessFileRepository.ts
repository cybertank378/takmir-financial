import { FileDocumentEntity } from "@/modules/files/domain/entities/FileDocumentEntity";
import type {
  CreateFileMetadataInput,
  IFileRepository,
} from "@/modules/files/domain/interfaces/IFileRepository";

interface EncodedFilePayload {
  readonly id: string;
  readonly tenantId: string;
  readonly originalName: string;
  readonly storagePath: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly uploadedBy: string;
  readonly createdAt: string;
}

const TOKEN_PREFIX = "doc_v1.";

function encodeDocumentToken(payload: EncodedFilePayload): string {
  const json = JSON.stringify(payload);
  return `${TOKEN_PREFIX}${Buffer.from(json, "utf8").toString("base64url")}`;
}

function decodeDocumentToken(token: string): EncodedFilePayload | null {
  if (!token.startsWith(TOKEN_PREFIX)) {
    return null;
  }
  try {
    const raw = Buffer.from(
      token.slice(TOKEN_PREFIX.length),
      "base64url",
    ).toString("utf8");
    const parsed = JSON.parse(raw) as Partial<EncodedFilePayload>;
    if (
      !parsed.id ||
      !parsed.tenantId ||
      !parsed.originalName ||
      !parsed.storagePath ||
      !parsed.mimeType ||
      typeof parsed.sizeBytes !== "number" ||
      !parsed.uploadedBy
    ) {
      return null;
    }
    return {
      id: parsed.id,
      tenantId: parsed.tenantId,
      originalName: parsed.originalName,
      storagePath: parsed.storagePath,
      mimeType: parsed.mimeType,
      sizeBytes: parsed.sizeBytes,
      uploadedBy: parsed.uploadedBy,
      createdAt: parsed.createdAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export class StatelessFileRepository implements IFileRepository {
  private readonly cache = new Map<string, FileDocumentEntity>();

  public async create(
    input: CreateFileMetadataInput,
  ): Promise<FileDocumentEntity> {
    const now = new Date();
    const tokenId = encodeDocumentToken({
      id: input.id,
      tenantId: input.tenantId,
      originalName: input.originalName,
      storagePath: input.storagePath,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      uploadedBy: input.uploadedBy,
      createdAt: now.toISOString(),
    });

    const entity = FileDocumentEntity.create({
      id: tokenId,
      tenantId: input.tenantId,
      originalName: input.originalName,
      storagePath: input.storagePath,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      uploadedBy: input.uploadedBy,
      createdAt: now,
      updatedAt: now,
    });

    this.cache.set(tokenId, entity);
    this.cache.set(input.id, entity);
    return entity;
  }

  public async findById(
    documentId: string,
  ): Promise<FileDocumentEntity | null> {
    const cached = this.cache.get(documentId);
    if (cached) {
      return cached;
    }

    const decoded = decodeDocumentToken(documentId);
    if (!decoded) {
      return null;
    }

    const createdAt = new Date(decoded.createdAt);
    return FileDocumentEntity.create({
      id: documentId,
      tenantId: decoded.tenantId,
      originalName: decoded.originalName,
      storagePath: decoded.storagePath,
      mimeType: decoded.mimeType,
      sizeBytes: decoded.sizeBytes,
      uploadedBy: decoded.uploadedBy,
      createdAt,
      updatedAt: createdAt,
    });
  }
}
