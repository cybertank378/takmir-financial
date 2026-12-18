import { BaseValueObject } from "@/core/base/BaseValueObject";
import { Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/DomainError";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "api",
  "www",
  "takmirdigital",
  "admin",
  "app",
  "auth",
  "mail",
  "cname",
  "static",
  "cdn",
  "status",
  "docs",
  "public",
  "dashboard",
]);

interface MosqueSlugProps {
  value: string;
}

export class MosqueSlug extends BaseValueObject<MosqueSlugProps> {
  public get value(): string {
    return this.props.value;
  }

  public static create(raw: string): Result<MosqueSlug, DomainError> {
    const normalized = raw.trim().toLowerCase();

    if (normalized.length < 3 || normalized.length > 63) {
      return Result.fail(
        new DomainError("Slug masjid harus antara 3 hingga 63 karakter", {
          code: "ERR_INVALID_MOSQUE_SLUG",
        }),
      );
    }

    if (!SLUG_REGEX.test(normalized)) {
      return Result.fail(
        new DomainError(
          "Slug masjid hanya boleh berisi huruf kecil, angka, dan tanda hubung (-)",
          { code: "ERR_INVALID_MOSQUE_SLUG" },
        ),
      );
    }

    if (RESERVED_SLUGS.has(normalized)) {
      return Result.fail(
        new DomainError(`Slug '${normalized}' merupakan slug sistem`, {
          code: "ERR_RESERVED_MOSQUE_SLUG",
        }),
      );
    }

    return Result.ok(new MosqueSlug({ value: normalized }));
  }
}
