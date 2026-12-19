// @vitest-environment node
import {
  GetObjectCommand,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { CloudflareR2StorageService } from "@/core/utils/CloudflareR2StorageService";
import { createFileStorageService } from "@/core/utils/createFileStorageService";
import { StreamPrivateFileUseCase } from "@/modules/files/application/usecases/StreamPrivateFileUseCase";
import { UploadReceiptUseCase } from "@/modules/files/application/usecases/UploadReceiptUseCase";
import { FileDocumentEntity } from "@/modules/files/domain/entities/FileDocumentEntity";
import type { IFileRepository } from "@/modules/files/domain/interfaces/IFileRepository";
import { FileAuthorizationPolicy } from "@/modules/files/domain/policies/FileAuthorizationPolicy";
import { FileController } from "@/modules/files/infrastructure/http/FileController";

const { requireAuthContextMock } = vi.hoisted(() => ({
  requireAuthContextMock: vi.fn(),
}));

vi.mock("@/security/AuthContext", () => ({
  requireAuthContext: requireAuthContextMock,
}));

function createInMemoryR2Bucket() {
  const objects = new Map<string, Uint8Array>();

  const client = {
    send: vi.fn(async (command: unknown) => {
      if (command instanceof PutObjectCommand) {
        const key = command.input.Key ?? "";
        const body = command.input.Body as Uint8Array;
        objects.set(key, new Uint8Array(body));
        return {};
      }
      if (command instanceof GetObjectCommand) {
        const key = command.input.Key ?? "";
        const found = objects.get(key);
        if (!found) {
          throw Object.assign(new Error("NoSuchKey"), { name: "NoSuchKey" });
        }
        return {
          Body: {
            transformToByteArray: async () => found,
          },
        };
      }
      return {};
    }),
  } as unknown as S3Client;

  return { objects, client };
}

function createInMemoryFileRepo(): IFileRepository {
  const rows = new Map<string, FileDocumentEntity>();
  return {
    create: async (input) => {
      const entity = FileDocumentEntity.create({
        id: input.id,
        tenantId: input.tenantId,
        originalName: input.originalName,
        storagePath: input.storagePath,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        uploadedBy: input.uploadedBy,
      });
      rows.set(entity.id, entity);
      return entity;
    },
    findById: async (documentId) => rows.get(documentId) ?? null,
  };
}

describe("Blackbox Fase 2 — Cloudflare R2 Private Receipt Upload & Streaming", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uploads a receipt into Cloudflare R2 and streams it back only for the owning tenant (positive)", async () => {
    // Arrange
    const { client, objects } = createInMemoryR2Bucket();
    const r2Storage = new CloudflareR2StorageService({
      accountId: "cf-account-01",
      accessKeyId: "r2-access",
      secretAccessKey: "r2-secret",
      bucket: "takmiramanah-private",
      prefix: "takmir-digital",
      client,
    });
    const repo = createInMemoryFileRepo();
    const policy = new FileAuthorizationPolicy();
    const controller = new FileController(
      new UploadReceiptUseCase(r2Storage, repo),
      new StreamPrivateFileUseCase(r2Storage, repo, policy),
      policy,
    );

    requireAuthContextMock.mockResolvedValue(
      Result.ok({
        userId: "bendahara-1",
        role: "TREASURER",
        tenantId: "masjid-al-ikhlas",
        accessToken: "jwt-valid",
      }),
    );

    const receiptBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    const formData = new FormData();
    formData.append(
      "file",
      new File([receiptBytes], "kwitansi-renovasi.pdf", {
        type: "application/pdf",
      }),
    );

    // Act 1: Upload receipt
    const uploadResponse = await controller.upload(
      new NextRequest("http://localhost/api/files/upload", {
        method: "POST",
        body: formData,
      }),
    );
    const uploadJson = (await uploadResponse.json()) as {
      success: boolean;
      data: { documentId: string; storagePath: string };
    };

    // Act 2: Stream receipt back as same tenant
    const streamResponse = await controller.stream(
      new NextRequest(
        `http://localhost/api/files/${uploadJson.data.documentId}`,
      ),
      uploadJson.data.documentId,
    );
    const streamedBytes = new Uint8Array(await streamResponse.arrayBuffer());

    // Assert
    expect(uploadResponse.status).toBe(201);
    expect(uploadJson.success).toBe(true);
    expect(uploadJson.data.storagePath).toMatch(
      /^takmir-digital\/masjid-al-ikhlas\/receipts\/[a-f0-9-]+\.pdf$/,
    );
    expect(objects.has(uploadJson.data.storagePath)).toBe(true);

    expect(streamResponse.status).toBe(200);
    expect(streamResponse.headers.get("Content-Type")).toBe("application/pdf");
    expect(streamResponse.headers.get("Content-Disposition")).toBe(
      'inline; filename="kwitansi-renovasi.pdf"',
    );
    expect(streamResponse.headers.get("Cache-Control")).toBe(
      "private, no-store",
    );
    expect(streamedBytes).toEqual(receiptBytes);
  });

  it("blocks cross-tenant streaming (403), unauthenticated access (401), and invalid MIME uploads (400) (negative)", async () => {
    // Arrange
    const { client } = createInMemoryR2Bucket();
    const r2Storage = new CloudflareR2StorageService({
      accountId: "cf-account-01",
      accessKeyId: "r2-access",
      secretAccessKey: "r2-secret",
      bucket: "takmiramanah-private",
      prefix: "takmir-digital",
      client,
    });
    const repo = createInMemoryFileRepo();
    const policy = new FileAuthorizationPolicy();
    const controller = new FileController(
      new UploadReceiptUseCase(r2Storage, repo),
      new StreamPrivateFileUseCase(r2Storage, repo, policy),
      policy,
    );

    // Seed 1 valid receipt for tenant A
    requireAuthContextMock.mockResolvedValueOnce(
      Result.ok({
        userId: "owner-a",
        role: "OWNER",
        tenantId: "tenant-a",
        accessToken: "jwt-a",
      }),
    );
    const validForm = new FormData();
    validForm.append(
      "file",
      new File([new Uint8Array([0xff, 0xd8, 0xff])], "nota.jpg", {
        type: "image/jpeg",
      }),
    );
    const created = (await (
      await controller.upload(
        new NextRequest("http://localhost/api/files/upload", {
          method: "POST",
          body: validForm,
        }),
      )
    ).json()) as { data: { documentId: string } };

    // Act 1: Cross-tenant read attempt by tenant B
    requireAuthContextMock.mockResolvedValueOnce(
      Result.ok({
        userId: "owner-b",
        role: "OWNER",
        tenantId: "tenant-b",
        accessToken: "jwt-b",
      }),
    );
    const crossTenantRes = await controller.stream(
      new NextRequest(`http://localhost/api/files/${created.data.documentId}`),
      created.data.documentId,
    );

    // Act 2: Unauthenticated read attempt
    requireAuthContextMock.mockResolvedValueOnce(
      Result.fail(
        new AppError("Sesi tidak valid", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      ),
    );
    const unauthRes = await controller.stream(
      new NextRequest(`http://localhost/api/files/${created.data.documentId}`),
      created.data.documentId,
    );

    // Act 3: Invalid MIME upload attempt
    requireAuthContextMock.mockResolvedValueOnce(
      Result.ok({
        userId: "owner-a",
        role: "OWNER",
        tenantId: "tenant-a",
        accessToken: "jwt-a",
      }),
    );
    const badForm = new FormData();
    badForm.append(
      "file",
      new File(["<script>alert(1)</script>"], "xss.html", {
        type: "text/html",
      }),
    );
    const badMimeRes = await controller.upload(
      new NextRequest("http://localhost/api/files/upload", {
        method: "POST",
        body: badForm,
      }),
    );

    // Assert
    expect(crossTenantRes.status).toBe(403);
    expect(unauthRes.status).toBe(401);
    expect(badMimeRes.status).toBe(400);
  });

  it("selects Cloudflare R2 driver via createFileStorageService when configured (positive & negative)", () => {
    // Arrange & Act
    const r2Instance = createFileStorageService({
      NODE_ENV: "production",
      STORAGE_DRIVER: "r2",
      R2_ACCOUNT_ID: "cf-prod-01",
      R2_ACCESS_KEY_ID: "key-1",
      R2_SECRET_ACCESS_KEY: "secret-1",
      R2_BUCKET_NAME: "takmiramanah-prod",
    });

    // Assert
    expect(r2Instance).toBeInstanceOf(CloudflareR2StorageService);
    expect(() =>
      createFileStorageService({
        NODE_ENV: "production",
        STORAGE_DRIVER: "r2",
      }),
    ).toThrow(/STORAGE_DRIVER=r2 membutuhkan/);
  });
});
