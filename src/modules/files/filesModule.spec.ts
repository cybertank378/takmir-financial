// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { FileStorageInterface } from "@/core/utils/FileStorageInterface";
import { StreamPrivateFileUseCase } from "@/modules/files/application/usecases/StreamPrivateFileUseCase";
import {
  RECEIPT_MAX_SIZE_BYTES,
  UploadReceiptUseCase,
} from "@/modules/files/application/usecases/UploadReceiptUseCase";
import { FileDocumentEntity } from "@/modules/files/domain/entities/FileDocumentEntity";
import type { IFileRepository } from "@/modules/files/domain/interfaces/IFileRepository";
import { FileAuthorizationPolicy } from "@/modules/files/domain/policies/FileAuthorizationPolicy";
import { FileController } from "@/modules/files/infrastructure/http/FileController";
import { StatelessFileRepository } from "@/modules/files/infrastructure/repo/StatelessFileRepository";

const { requireAuthContextMock } = vi.hoisted(() => ({
  requireAuthContextMock: vi.fn(),
}));

vi.mock("@/security/AuthContext", () => ({
  requireAuthContext: requireAuthContextMock,
}));

function createMockStorage(): FileStorageInterface {
  return {
    save: vi.fn(async (buffer, extension, options) => ({
      storageKey: `takmir-digital/${options?.folder ?? "default"}/doc-1.${extension}`,
      sizeBytes: buffer.byteLength,
    })),
    read: vi.fn(async () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0])),
    remove: vi.fn(async () => undefined),
  };
}

function createMockRepo(
  existingDoc?: FileDocumentEntity | null,
): IFileRepository {
  return {
    create: vi.fn(async (input) =>
      FileDocumentEntity.create({
        id: input.id,
        tenantId: input.tenantId,
        originalName: input.originalName,
        storagePath: input.storagePath,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        uploadedBy: input.uploadedBy,
      }),
    ),
    findById: vi.fn(async () => existingDoc ?? null),
  };
}

describe("Files Module (Unit Tests — Triple-A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("FileAuthorizationPolicy", () => {
    const policy = new FileAuthorizationPolicy();

    it("returns null when documentId is invalid in StatelessFileRepository and creates/finds doc_v1 token", async () => {
      // Arrange
      const repo = new StatelessFileRepository();

      // Act
      const created = await repo.create({
        id: "raw-id",
        tenantId: "t-1",
        originalName: "kwitansi.pdf",
        storagePath: "t-1/receipts/doc.pdf",
        mimeType: "application/pdf",
        sizeBytes: 256,
        uploadedBy: "u-1",
      });
      const found = await repo.findById(created.id);
      const missing = await repo.findById("non-existent-id");

      // Assert
      expect(created.id.startsWith("doc_v1.")).toBe(true);
      expect(found?.tenantId).toBe("t-1");
      expect(found?.storagePath).toBe("t-1/receipts/doc.pdf");
      expect(missing).toBeNull();
    });

    it("allows OWNER and TREASURER to upload and read own tenant files (positive)", () => {
      // Arrange
      const owner = { userId: "u-1", role: "OWNER", tenantId: "t-1" };
      const treasurer = { userId: "u-2", role: "TREASURER", tenantId: "t-1" };
      const auditor = { userId: "u-3", role: "AUDITOR", tenantId: "t-1" };

      // Act & Assert
      expect(policy.canUpload(owner).isSuccess).toBe(true);
      expect(policy.canUpload(treasurer).isSuccess).toBe(true);
      expect(policy.canRead(auditor, "t-1").isSuccess).toBe(true);
    });

    it("rejects AUDITOR upload, unauthenticated access, and cross-tenant reads (negative)", () => {
      // Arrange
      const auditor = { userId: "u-3", role: "AUDITOR", tenantId: "t-1" };
      const otherTenant = { userId: "u-4", role: "OWNER", tenantId: "t-2" };

      // Act
      const auditorUpload = policy.canUpload(auditor);
      const unauthUpload = policy.canUpload(null);
      const crossTenantRead = policy.canRead(otherTenant, "t-1");

      // Assert
      expect(auditorUpload.isFailure).toBe(true);
      expect(auditorUpload.getError().statusCode).toBe(403);
      expect(unauthUpload.isFailure).toBe(true);
      expect(unauthUpload.getError().statusCode).toBe(401);
      expect(crossTenantRead.isFailure).toBe(true);
      expect(crossTenantRead.getError().code).toBe(
        "ERR_TENANT_SCOPE_VIOLATION",
      );
    });
  });

  describe("UploadReceiptUseCase", () => {
    it("uploads valid JPEG and PDF receipts into tenant-isolated R2 folder (positive)", async () => {
      // Arrange
      const storage = createMockStorage();
      const repo = createMockRepo();
      const useCase = new UploadReceiptUseCase(storage, repo);
      const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

      // Act
      const res = await useCase.execute({
        fileName: "kwitansi-listrik.jpg",
        mimeType: "image/jpeg",
        sizeBytes: bytes.byteLength,
        buffer: bytes.buffer,
        tenantId: "tenant-abc",
        uploadedBy: "user-1",
      });

      // Assert
      expect(res.isSuccess).toBe(true);
      expect(res.getValue().storagePath).toContain("tenant-abc/receipts/");
      expect(res.getValue().mimeType).toBe("image/jpeg");
      expect(storage.save).toHaveBeenCalledWith(expect.any(Uint8Array), "jpg", {
        contentType: "image/jpeg",
        folder: "tenant-abc/receipts",
      });
      expect(repo.create).toHaveBeenCalledTimes(1);
    });

    it("rejects unsupported MIME types, >5MB files, and wraps storage failures (negative)", async () => {
      // Arrange
      const storage = createMockStorage();
      const repo = createMockRepo();
      const useCase = new UploadReceiptUseCase(storage, repo);

      // Act
      const badMime = await useCase.execute({
        fileName: "script.html",
        mimeType: "text/html",
        sizeBytes: 120,
        buffer: new Uint8Array([1, 2]),
        tenantId: "tenant-1",
        uploadedBy: "user-1",
      });

      const tooLarge = await useCase.execute({
        fileName: "huge.pdf",
        mimeType: "application/pdf",
        sizeBytes: RECEIPT_MAX_SIZE_BYTES + 1,
        buffer: new Uint8Array([1]),
        tenantId: "tenant-1",
        uploadedBy: "user-1",
      });

      vi.mocked(storage.save).mockRejectedValueOnce(new Error("R2 timeout"));
      const storageFail = await useCase.execute({
        fileName: "nota.png",
        mimeType: "image/png",
        sizeBytes: 10,
        buffer: new Uint8Array([1, 2]),
        tenantId: "tenant-1",
        uploadedBy: "user-1",
      });

      // Assert
      expect(badMime.isFailure).toBe(true);
      expect(badMime.getError().statusCode).toBe(400);
      expect(tooLarge.isFailure).toBe(true);
      expect(tooLarge.getError().statusCode).toBe(400);
      expect(storageFail.isFailure).toBe(true);
      expect(storageFail.getError().code).toBe("ERR_FILE_UPLOAD_FAILED");
    });
  });

  describe("StreamPrivateFileUseCase", () => {
    it("streams bytes when tenant owns the document (positive)", async () => {
      // Arrange
      const doc = FileDocumentEntity.create({
        id: "doc-1",
        tenantId: "tenant-1",
        originalName: "nota.pdf",
        storagePath: "takmir-digital/tenant-1/receipts/doc-1.pdf",
        mimeType: "application/pdf",
        sizeBytes: 4,
        uploadedBy: "user-1",
      });
      const storage = createMockStorage();
      const repo = createMockRepo(doc);
      const useCase = new StreamPrivateFileUseCase(
        storage,
        repo,
        new FileAuthorizationPolicy(),
      );

      // Act
      const res = await useCase.execute({
        documentId: "doc-1",
        context: { userId: "user-1", role: "TREASURER", tenantId: "tenant-1" },
      });

      // Assert
      expect(res.isSuccess).toBe(true);
      expect(res.getValue().document.id).toBe("doc-1");
      expect(res.getValue().bytes.byteLength).toBe(4);
    });

    it("fails on empty id, missing metadata, cross-tenant access, or missing R2 object (negative)", async () => {
      // Arrange
      const doc = FileDocumentEntity.create({
        id: "doc-1",
        tenantId: "tenant-1",
        originalName: "nota.pdf",
        storagePath: "takmir-digital/tenant-1/receipts/doc-1.pdf",
        mimeType: "application/pdf",
        sizeBytes: 4,
        uploadedBy: "user-1",
      });
      const storage = createMockStorage();
      const repo = createMockRepo(doc);
      const useCase = new StreamPrivateFileUseCase(
        storage,
        repo,
        new FileAuthorizationPolicy(),
      );

      // Act
      const emptyId = await useCase.execute({
        documentId: "   ",
        context: { userId: "u-1", role: "OWNER", tenantId: "tenant-1" },
      });

      const crossTenant = await useCase.execute({
        documentId: "doc-1",
        context: { userId: "u-2", role: "OWNER", tenantId: "tenant-2" },
      });

      vi.mocked(storage.read).mockResolvedValueOnce(null);
      const missingObject = await useCase.execute({
        documentId: "doc-1",
        context: { userId: "u-1", role: "OWNER", tenantId: "tenant-1" },
      });

      vi.mocked(repo.findById).mockResolvedValueOnce(null);
      const missingMeta = await useCase.execute({
        documentId: "doc-404",
        context: { userId: "u-1", role: "OWNER", tenantId: "tenant-1" },
      });

      // Assert
      expect(emptyId.isFailure).toBe(true);
      expect(emptyId.getError().statusCode).toBe(400);
      expect(crossTenant.isFailure).toBe(true);
      expect(crossTenant.getError().statusCode).toBe(403);
      expect(missingObject.isFailure).toBe(true);
      expect(missingObject.getError().statusCode).toBe(404);
      expect(missingMeta.isFailure).toBe(true);
      expect(missingMeta.getError().statusCode).toBe(404);
    });
  });

  describe("FileController", () => {
    it("handles upload (201) and private stream (200 with no-store headers) (positive)", async () => {
      // Arrange
      const doc = FileDocumentEntity.create({
        id: "doc-1",
        tenantId: "tenant-1",
        originalName: "kwitansi.jpg",
        storagePath: "takmir-digital/tenant-1/receipts/doc-1.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 4,
        uploadedBy: "user-1",
      });
      const storage = createMockStorage();
      const repo = createMockRepo(doc);
      const policy = new FileAuthorizationPolicy();
      const controller = new FileController(
        new UploadReceiptUseCase(storage, repo),
        new StreamPrivateFileUseCase(storage, repo, policy),
        policy,
      );

      requireAuthContextMock.mockResolvedValue(
        Result.ok({
          userId: "user-1",
          role: "TREASURER",
          tenantId: "tenant-1",
          accessToken: "tok",
        }),
      );

      const formData = new FormData();
      formData.append(
        "file",
        new File([new Uint8Array([0xff, 0xd8, 0xff])], "kwitansi.jpg", {
          type: "image/jpeg",
        }),
      );
      const uploadReq = new NextRequest("http://localhost/api/files/upload", {
        method: "POST",
        body: formData,
      });

      // Act
      const uploadRes = await controller.upload(uploadReq);
      const streamRes = await controller.stream(
        new NextRequest("http://localhost/api/files/doc-1"),
        "doc-1",
      );

      // Assert
      expect(uploadRes.status).toBe(201);
      expect(streamRes.status).toBe(200);
      expect(streamRes.headers.get("Content-Type")).toBe("image/jpeg");
      expect(streamRes.headers.get("Content-Disposition")).toContain("inline");
      expect(streamRes.headers.get("Cache-Control")).toBe("private, no-store");
      expect(streamRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    });

    it("rejects unauthenticated requests and missing file field (negative)", async () => {
      // Arrange
      const storage = createMockStorage();
      const repo = createMockRepo();
      const policy = new FileAuthorizationPolicy();
      const controller = new FileController(
        new UploadReceiptUseCase(storage, repo),
        new StreamPrivateFileUseCase(storage, repo, policy),
        policy,
      );

      requireAuthContextMock.mockResolvedValueOnce(
        Result.fail(
          new AppError("Unauthorized", {
            code: "ERR_UNAUTHORIZED",
            statusCode: 401,
          }),
        ),
      );

      // Act
      const unauthRes = await controller.stream(
        new NextRequest("http://localhost/api/files/doc-1"),
        "doc-1",
      );

      requireAuthContextMock.mockResolvedValueOnce(
        Result.ok({
          userId: "user-1",
          role: "OWNER",
          tenantId: "tenant-1",
          accessToken: "tok",
        }),
      );
      const emptyForm = new NextRequest("http://localhost/api/files/upload", {
        method: "POST",
        body: new FormData(),
      });
      const missingFileRes = await controller.upload(emptyForm);

      // Assert
      expect(unauthRes.status).toBe(401);
      expect(missingFileRes.status).toBe(400);
    });
  });
});
