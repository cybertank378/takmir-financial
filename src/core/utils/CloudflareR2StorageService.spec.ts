import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";
import { describe, expect, it, vi } from "vitest";
import { CloudflareR2StorageService } from "@/core/utils/CloudflareR2StorageService";
import { createFileStorageService } from "@/core/utils/createFileStorageService";
import { LocalFileStorageService } from "@/core/utils/LocalFileStorageService";

function createMockS3Client(
  sendImpl: (command: unknown) => Promise<unknown>,
): S3Client {
  return {
    send: vi.fn(sendImpl),
  } as unknown as S3Client;
}

describe("CloudflareR2StorageService", () => {
  it("derives the Cloudflare R2 endpoint from accountId when endpoint is omitted", () => {
    const storage = new CloudflareR2StorageService({
      accountId: "abc123def456",
      accessKeyId: "r2-key",
      secretAccessKey: "r2-secret",
      bucket: "takmir-bucket",
      client: createMockS3Client(async () => ({})),
    });

    expect(storage.resolvedEndpoint).toBe(
      "https://abc123def456.r2.cloudflarestorage.com",
    );
  });

  it("resolves public URL when publicBaseUrl is configured and falls back to safe storageKey when omitted", () => {
    const withPublicUrl = new CloudflareR2StorageService({
      accountId: "acc-1",
      accessKeyId: "k",
      secretAccessKey: "s",
      bucket: "takmir-bucket",
      publicBaseUrl: "https://pub-12345.r2.dev/",
      client: createMockS3Client(async () => ({})),
    });

    expect(
      withPublicUrl.resolvePublicUrl("takmir-digital/avatars/u1/photo.webp"),
    ).toBe("https://pub-12345.r2.dev/takmir-digital/avatars/u1/photo.webp");

    const withoutPublicUrl = new CloudflareR2StorageService({
      accountId: "acc-1",
      accessKeyId: "k",
      secretAccessKey: "s",
      bucket: "takmir-bucket",
      client: createMockS3Client(async () => ({})),
    });

    expect(
      withoutPublicUrl.resolvePublicUrl("takmir-digital/avatars/u1/photo.webp"),
    ).toBe("takmir-digital/avatars/u1/photo.webp");

    expect(
      () =>
        new CloudflareR2StorageService({
          accountId: "acc-1",
          accessKeyId: "k",
          secretAccessKey: "s",
          bucket: "takmir-bucket",
          publicBaseUrl: "pub-12345.r2.dev",
          client: createMockS3Client(async () => ({})),
        }),
    ).toThrow(
      "publicBaseUrl for Cloudflare R2 storage must start with http:// or https://",
    );
  });

  it("uploads files using PutObjectCommand with folder prefix and content type", async () => {
    const sendMock = vi.fn(async (_command: unknown) => ({}));
    const client = { send: sendMock } as unknown as S3Client;

    const storage = new CloudflareR2StorageService({
      endpoint: "https://account-id.r2.cloudflarestorage.com",
      accessKeyId: "test-access-key",
      secretAccessKey: "test-secret-key",
      bucket: "takmir-bucket",
      prefix: "mosque-documents",
      client,
    });

    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const saved = await storage.save(bytes, "jpg", {
      contentType: "image/jpeg",
      folder: "foto_utama",
    });

    expect(saved.sizeBytes).toBe(4);
    expect(saved.storageKey).toMatch(
      /^mosque-documents\/foto_utama\/[a-f0-9-]+\.jpg$/,
    );
    expect(sendMock).toHaveBeenCalledTimes(1);

    const command = sendMock.mock.calls[0]?.[0];
    expect(command).toBeInstanceOf(PutObjectCommand);
    const input = (command as PutObjectCommand).input;
    expect(input.Bucket).toBe("takmir-bucket");
    expect(input.Key).toBe(saved.storageKey);
    expect(input.ContentType).toBe("image/jpeg");
    expect(input.Body).toEqual(bytes);
  });

  it("supports nested folder paths and rejects unsafe folder segments", async () => {
    const storage = new CloudflareR2StorageService({
      accountId: "acc-1",
      accessKeyId: "k",
      secretAccessKey: "s",
      bucket: "takmir-bucket",
      prefix: "mosque-documents",
      client: createMockS3Client(async () => ({})),
    });

    const saved = await storage.save(new Uint8Array([0xff, 0xd8]), "jpg", {
      contentType: "image/jpeg",
      folder: "LTMNU-DEV-001/foto_utama",
    });

    expect(saved.storageKey).toMatch(
      /^mosque-documents\/ltmnu-dev-001\/foto_utama\/[a-f0-9-]+\.jpg$/,
    );

    await expect(
      storage.save(new Uint8Array([1]), "jpg", {
        folder: "../secret/foto_utama",
      }),
    ).rejects.toThrow("Invalid folder name");
  });

  it("reads stored bytes via GetObjectCommand and returns null on NoSuchKey", async () => {
    const expected = new Uint8Array([1, 2, 3, 4]);
    const client = createMockS3Client(async (command) => {
      if (command instanceof GetObjectCommand) {
        if (command.input.Key === "mosque-documents/foto_utama/found.png") {
          return {
            Body: {
              transformToByteArray: async () => expected,
            },
          };
        }
        throw Object.assign(new Error("The specified key does not exist."), {
          name: "NoSuchKey",
        });
      }
      return {};
    });

    const storage = new CloudflareR2StorageService({
      accountId: "acc-1",
      accessKeyId: "k",
      secretAccessKey: "s",
      bucket: "b",
      client,
    });

    const found = await storage.read("mosque-documents/foto_utama/found.png");
    expect(found).toEqual(expected);

    const missing = await storage.read(
      "mosque-documents/foto_utama/missing.png",
    );
    expect(missing).toBeNull();
  });

  it("deletes files via DeleteObjectCommand and ignores missing keys", async () => {
    const sendMock = vi.fn(async (command: unknown) => {
      if (
        command instanceof DeleteObjectCommand &&
        command.input.Key?.includes("missing")
      ) {
        throw Object.assign(new Error("Not found"), {
          $metadata: { httpStatusCode: 404 },
        });
      }
      return {};
    });

    const storage = new CloudflareR2StorageService({
      accountId: "acc-1",
      accessKeyId: "k",
      secretAccessKey: "s",
      bucket: "b",
      client: { send: sendMock } as unknown as S3Client,
    });

    await expect(
      storage.remove("mosque-documents/foto_utama/file.webp"),
    ).resolves.toBeUndefined();
    await expect(
      storage.remove("mosque-documents/foto_utama/missing.webp"),
    ).resolves.toBeUndefined();
  });

  it("rejects path traversal keys and invalid extensions", async () => {
    const storage = new CloudflareR2StorageService({
      accountId: "acc-1",
      accessKeyId: "k",
      secretAccessKey: "s",
      bucket: "b",
      client: createMockS3Client(async () => ({})),
    });

    await expect(storage.save(new Uint8Array([1]), "exe!@#")).rejects.toThrow(
      "Invalid file extension",
    );
    await expect(storage.read("../etc/passwd.txt")).rejects.toThrow(
      "Invalid storageKey",
    );
    await expect(storage.remove("/root/secret.png")).rejects.toThrow(
      "Invalid storageKey",
    );
    await expect(() => storage.resolvePublicUrl("../etc/passwd.txt")).toThrow(
      "Invalid storageKey",
    );
  });
});

describe("createFileStorageService", () => {
  it("falls back to LocalFileStorageService when R2_* vars are absent", () => {
    const storage = createFileStorageService({ NODE_ENV: "test" });
    expect(storage).toBeInstanceOf(LocalFileStorageService);
  });

  it("selects CloudflareR2StorageService when STORAGE_DRIVER=r2 or credentials are present", () => {
    const storage = createFileStorageService({
      NODE_ENV: "test",
      STORAGE_DRIVER: "r2",
      R2_ACCOUNT_ID: "acc-123",
      R2_ACCESS_KEY_ID: "access-123",
      R2_SECRET_ACCESS_KEY: "secret-456",
      R2_BUCKET_NAME: "takmir-bucket",
    });
    expect(storage).toBeInstanceOf(CloudflareR2StorageService);

    const autoSelected = createFileStorageService({
      NODE_ENV: "test",
      R2_ENDPOINT: "https://acc-123.r2.cloudflarestorage.com",
      R2_ACCESS_KEY_ID: "access-123",
      R2_SECRET_ACCESS_KEY: "secret-456",
      R2_BUCKET_NAME: "takmir-bucket",
    });
    expect(autoSelected).toBeInstanceOf(CloudflareR2StorageService);
  });

  it("throws a clear error when STORAGE_DRIVER=r2 is missing credentials", () => {
    expect(() =>
      createFileStorageService({
        NODE_ENV: "test",
        STORAGE_DRIVER: "r2",
      }),
    ).toThrow("STORAGE_DRIVER=r2 membutuhkan");
  });
});
