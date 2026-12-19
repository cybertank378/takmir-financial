import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import type {
  FileStorageInterface,
  SaveFileOptions,
  StoredFileResult,
} from "@/core/utils/FileStorageInterface";

const SAFE_R2_KEY_REGEX = /^[a-z0-9/_-]+\.[a-z0-9]+$/i;
const SAFE_SEGMENT_REGEX = /^[a-z0-9_-]+$/i;
const SAFE_EXTENSION_REGEX = /^[a-z0-9]+$/i;

export interface CloudflareR2Config {
  readonly accountId?: string;
  readonly endpoint?: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly bucket: string;
  readonly prefix?: string;
  readonly publicBaseUrl?: string;
  readonly client?: S3Client;
}

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== "object") {
    return false;
  }
  const candidate = err as {
    readonly name?: string;
    readonly Code?: string;
    readonly $metadata?: { readonly httpStatusCode?: number };
  };
  return (
    candidate.name === "NoSuchKey" ||
    candidate.Code === "NoSuchKey" ||
    candidate.$metadata?.httpStatusCode === 404
  );
}

function normalizeSegment(segment: string): string {
  return segment.trim().replace(/^\/+|\/+$/g, "");
}

function normalizePublicBaseUrl(raw?: string): string | null {
  const trimmed = raw?.trim().replace(/\/+$/, "");
  if (!trimmed) {
    return null;
  }
  if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
    throw new Error(
      "publicBaseUrl for Cloudflare R2 storage must start with http:// or https://",
    );
  }
  return trimmed;
}

function resolveR2Endpoint(config: CloudflareR2Config): string {
  const explicit = config.endpoint?.trim();
  if (
    explicit &&
    (explicit.startsWith("https://") || explicit.startsWith("http://"))
  ) {
    return explicit;
  }
  const accountId = config.accountId?.trim();
  if (accountId) {
    return `https://${accountId}.r2.cloudflarestorage.com`;
  }
  return "";
}

function assertSafeStorageKey(storageKey: string): string {
  const normalized = storageKey.trim();
  if (
    !normalized ||
    normalized.startsWith("/") ||
    normalized.includes("..") ||
    normalized.includes("\\") ||
    !SAFE_R2_KEY_REGEX.test(normalized)
  ) {
    throw new Error("Invalid storageKey for Cloudflare R2 storage");
  }
  return normalized;
}

/**
 * Cloudflare R2 Object Storage engine using the S3-compatible API (`region: "auto"`).
 */
export class CloudflareR2StorageService implements FileStorageInterface {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly prefix: string;
  private readonly publicBaseUrl: string | null;
  readonly resolvedEndpoint: string;

  constructor(config: CloudflareR2Config) {
    const endpoint = resolveR2Endpoint(config);
    const accessKeyId = config.accessKeyId.trim();
    const secretAccessKey = config.secretAccessKey.trim();
    const bucket = config.bucket.trim();

    if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
      throw new Error(
        "CloudflareR2StorageService requires accountId (or endpoint), accessKeyId, secretAccessKey, and bucket",
      );
    }

    this.resolvedEndpoint = endpoint;
    this.bucket = bucket;
    this.prefix = normalizeSegment(config.prefix ?? "takmir-digital");
    this.publicBaseUrl = normalizePublicBaseUrl(config.publicBaseUrl);
    this.client =
      config.client ??
      new S3Client({
        endpoint,
        region: "auto",
        forcePathStyle: true,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
  }

  resolvePublicUrl(storageKey: string): string {
    const safeKey = assertSafeStorageKey(storageKey);
    if (!this.publicBaseUrl) {
      return safeKey;
    }
    return `${this.publicBaseUrl}/${safeKey}`;
  }

  async save(
    buffer: Uint8Array,
    extension: string,
    options?: SaveFileOptions,
  ): Promise<StoredFileResult> {
    const cleanExt = extension.replace(/^\./, "").toLowerCase();
    if (!SAFE_EXTENSION_REGEX.test(cleanExt)) {
      throw new Error("Invalid file extension");
    }

    const segments: string[] = [];
    if (this.prefix) {
      for (const part of this.prefix.split("/")) {
        if (!SAFE_SEGMENT_REGEX.test(part)) {
          throw new Error("Invalid prefix segment");
        }
        segments.push(part);
      }
    }

    if (options?.folder) {
      const cleanFolder = normalizeSegment(options.folder).toLowerCase();
      if (!cleanFolder) {
        throw new Error("Invalid folder name");
      }
      for (const part of cleanFolder.split("/")) {
        if (!part || !SAFE_SEGMENT_REGEX.test(part)) {
          throw new Error("Invalid folder name");
        }
        segments.push(part);
      }
    }

    segments.push(`${randomUUID()}.${cleanExt}`);
    const storageKey = assertSafeStorageKey(segments.join("/"));

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: buffer,
        ContentType: options?.contentType ?? "application/octet-stream",
      }),
    );

    return {
      storageKey,
      sizeBytes: buffer.byteLength,
    };
  }

  async read(storageKey: string): Promise<Uint8Array | null> {
    const safeKey = assertSafeStorageKey(storageKey);

    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: safeKey,
        }),
      );
      if (!response.Body) {
        return null;
      }
      return await response.Body.transformToByteArray();
    } catch (err) {
      if (isNotFoundError(err)) {
        return null;
      }
      throw err;
    }
  }

  async remove(storageKey: string): Promise<void> {
    const safeKey = assertSafeStorageKey(storageKey);

    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: safeKey,
        }),
      );
    } catch (err) {
      if (isNotFoundError(err)) {
        return;
      }
      throw err;
    }
  }
}
