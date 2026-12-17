import { constants } from "node:fs";
import { access, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { AppError } from "@/core/errors/AppError";
import type {
  FileStorageInterface,
  SaveFileInput,
  StoredFileResult,
} from "./FileStorageInterface";

export class LocalFileStorageService implements FileStorageInterface {
  private readonly baseDir: string;

  constructor(baseDir = path.resolve(process.cwd(), "storage")) {
    this.baseDir = path.resolve(baseDir);
  }

  private resolveSafePath(relativePath: string): string {
    const normalized = path
      .normalize(relativePath)
      .replace(/^(\.\.(\/|\\|$))+/, "");
    const resolved = path.resolve(this.baseDir, normalized);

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

  public async save(input: SaveFileInput): Promise<StoredFileResult> {
    const safeTenant = input.tenantId.replace(/[^a-zA-Z0-9_-]/g, "_");
    const safeFileName = `${crypto.randomUUID()}-${path.basename(input.fileName).replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const relativePath = path.join(safeTenant, safeFileName);
    const fullPath = this.resolveSafePath(relativePath);

    await mkdir(path.dirname(fullPath), { recursive: true });

    const data =
      input.buffer instanceof Uint8Array
        ? input.buffer
        : new Uint8Array(input.buffer);

    await writeFile(fullPath, data);

    return {
      storagePath: relativePath.replace(/\\/g, "/"),
      sizeBytes: data.byteLength,
    };
  }

  public async read(storagePath: string): Promise<Uint8Array> {
    const fullPath = this.resolveSafePath(storagePath);
    const buffer = await readFile(fullPath);
    return new Uint8Array(buffer);
  }

  public async delete(storagePath: string): Promise<void> {
    const fullPath = this.resolveSafePath(storagePath);
    await unlink(fullPath);
  }

  public async exists(storagePath: string): Promise<boolean> {
    try {
      const fullPath = this.resolveSafePath(storagePath);
      await access(fullPath, constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }
}
