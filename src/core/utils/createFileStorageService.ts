import { CloudflareR2StorageService } from "@/core/utils/CloudflareR2StorageService";
import type { FileStorageInterface } from "@/core/utils/FileStorageInterface";
import { LocalFileStorageService } from "@/core/utils/LocalFileStorageService";

function hasR2Config(env: NodeJS.ProcessEnv): boolean {
  const hasEndpoint = Boolean(
    env.R2_ACCOUNT_ID?.trim() || env.R2_ENDPOINT?.trim(),
  );
  return Boolean(
    hasEndpoint &&
      env.R2_ACCESS_KEY_ID?.trim() &&
      env.R2_SECRET_ACCESS_KEY?.trim() &&
      env.R2_BUCKET_NAME?.trim(),
  );
}

export function createFileStorageService(
  env: NodeJS.ProcessEnv = process.env,
): FileStorageInterface {
  const driver = env.STORAGE_DRIVER?.trim().toLowerCase();
  const useR2 = driver === "r2" || (!driver && hasR2Config(env));

  if (useR2) {
    const accountId = env.R2_ACCOUNT_ID?.trim() || undefined;
    const endpoint = env.R2_ENDPOINT?.trim() || undefined;
    const accessKeyId = env.R2_ACCESS_KEY_ID?.trim() ?? "";
    const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
    const bucket = env.R2_BUCKET_NAME?.trim() ?? "";
    const publicBaseUrl =
      env.R2_PUBLIC_URL?.trim() ||
      env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim() ||
      undefined;

    if (
      (!accountId && !endpoint) ||
      !accessKeyId ||
      !secretAccessKey ||
      !bucket
    ) {
      throw new Error(
        "STORAGE_DRIVER=r2 membutuhkan R2_ACCOUNT_ID (atau R2_ENDPOINT), R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, dan R2_BUCKET_NAME.",
      );
    }

    return new CloudflareR2StorageService({
      accountId,
      endpoint,
      accessKeyId,
      secretAccessKey,
      bucket,
      prefix: env.R2_PREFIX?.trim() || "takmir-digital",
      publicBaseUrl,
    });
  }

  return new LocalFileStorageService(env.STORAGE_ROOT);
}
