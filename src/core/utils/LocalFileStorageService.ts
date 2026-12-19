import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { AppError } from "@/core/errors/AppError";
import type {
  FileStorageInterface,
  SaveFileOptions,
  StoredFileResult,
} from "./FileStorageInterface";

const SAFE_SEGMENT_REGEX = /^[a-z0-9_-]+$/i;
const SAFE_EXTENSION_REGEX = /^[a-z0-9]+$/i;

function normalizeSegment(segment: string): string {
  return segment.trim().replace(/^\/+|\/+$/g, "");
}

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== "object") {
    return false;
  }
  return (err as { readonly code?: string }).code === "ENOENT";
}

export class LocalFileStorageService implements FileStorageInterface {
  private readonly baseDir: string;

  constructor(baseDir = path.resolve(process.cwd(), "storage")) {
    this.baseDir = path.resolve(baseDir);
  }

  private resolveSafePath(storageKey: string): string {
    const trimmed = storageKey.trim();
    if (
      !trimmed ||
      trimmed.startsWith("/") ||
      trimmed.includes("..") ||
      trimmed.includes("\\")
    ) {
      throw new AppError("Akses path penyimpanan tidak valid", {
        code: "ERR_INVALID_STORAGE_PATH",
        statusCode: 400,
      });
    }

    const resolved = path.resolve(this.baseDir, trimmed);

    if (
      resolved !== this.baseDir &&
      !resolved.startsWith(`${this.baseDir}${path.sep}`)
    ) {
      throw new AppError("Akses path penyimpanan tidak valid", {
        code: "ERR_INVALID_STORAGE_PATH",
        statusCode: 400,
      });
    }

    return resolved;
  }

  public async save(
    buffer: Uint8Array,
    extension: string,
    options?: SaveFileOptions,
  ): Promise<StoredFileResult> {
    const cleanExt = extension.replace(/^\./, "").toLowerCase();
    if (!SAFE_EXTENSION_REGEX.test(cleanExt)) {
      throw new AppError("Ekstensi file tidak valid", {
        code: "ERR_INVALID_EXTENSION",
        statusCode: 400,
      });
    }

    const segments: string[] = [];
    if (options?.folder) {
      const cleanFolder = normalizeSegment(options.folder).toLowerCase();
      if (!cleanFolder) {
        throw new AppError("Nama folder penyimpanan tidak valid", {
          code: "ERR_INVALID_FOLDER",
          statusCode: 400,
        });
      }
      for (const part of cleanFolder.split("/")) {
        if (!part || !SAFE_SEGMENT_REGEX.test(part)) {
          throw new AppError("Nama folder penyimpanan tidak valid", {
            code: "ERR_INVALID_FOLDER",
            statusCode: 400,
          });
        }
        segments.push(part);
      }
    }

    segments.push(`${randomUUID()}.${cleanExt}`);
    const storageKey = segments.join("/");
    const fullPath = this.resolveSafePath(storageKey);

    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, buffer);

    return {
      storageKey,
      sizeBytes: buffer.byteLength,
    };
  }

  public async read(storageKey: string): Promise<Uint8Array | null> {
    const fullPath = this.resolveSafePath(storageKey);
    try {
      const buffer = await readFile(fullPath);
      return new Uint8Array(buffer);
    } catch (err) {
      if (isNotFoundError(err)) {
        return null;
      }
      throw err;
    }
  }

  public async remove(storageKey: string): Promise<void> {
    const fullPath = this.resolveSafePath(storageKey);
    try {
      await unlink(fullPath);
    } catch (err) {
      if (isNotFoundError(err)) {
        return;
      }
      throw err;
    }
  }
}
