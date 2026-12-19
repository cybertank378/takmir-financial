import { BaseValueObject } from "@/core/base/BaseValueObject";
import { Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/DomainError";

const DEFAULT_PLATFORM_BASE_DOMAIN = "ltmnukotatangerang.com";
const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD_REGEX = /^[a-z]{2,63}$/;

interface CustomDomainProps {
  value: string;
}

export class CustomDomain extends BaseValueObject<CustomDomainProps> {
  public get value(): string {
    return this.props.value;
  }

  public static create(
    raw: string,
    platformBaseDomain = DEFAULT_PLATFORM_BASE_DOMAIN,
  ): Result<CustomDomain, DomainError> {
    const trimmed = raw.trim();
    if (!trimmed) {
      return Result.fail(
        new DomainError("Custom domain wajib diisi", {
          code: "ERR_INVALID_CUSTOM_DOMAIN",
        }),
      );
    }

    if (
      /^https?:\/\//i.test(trimmed) ||
      trimmed.includes("/") ||
      trimmed.includes(":") ||
      trimmed.includes("?") ||
      trimmed.includes("#") ||
      /\s/.test(trimmed)
    ) {
      return Result.fail(
        new DomainError(
          "Masukkan domain FQDN murni tanpa protokol (http/https), port, atau path",
          { code: "ERR_INVALID_CUSTOM_DOMAIN" },
        ),
      );
    }

    const normalized = trimmed.toLowerCase();
    if (normalized.length > 253) {
      return Result.fail(
        new DomainError("Panjang custom domain maksimal 253 karakter", {
          code: "ERR_INVALID_CUSTOM_DOMAIN",
        }),
      );
    }

    if (
      normalized === "localhost" ||
      normalized.endsWith(".localhost") ||
      IPV4_REGEX.test(normalized)
    ) {
      return Result.fail(
        new DomainError(
          "Custom domain tidak boleh berupa localhost atau alamat IP",
          { code: "ERR_INVALID_CUSTOM_DOMAIN" },
        ),
      );
    }

    const baseDomain = platformBaseDomain.trim().toLowerCase();
    if (normalized === baseDomain || normalized.endsWith(`.${baseDomain}`)) {
      return Result.fail(
        new DomainError(
          `Custom domain tidak boleh menggunakan domain platform *.${baseDomain}`,
          { code: "ERR_PLATFORM_DOMAIN_NOT_ALLOWED" },
        ),
      );
    }

    const labels = normalized.split(".");
    if (labels.length < 2) {
      return Result.fail(
        new DomainError("Format FQDN custom domain tidak valid", {
          code: "ERR_INVALID_CUSTOM_DOMAIN",
        }),
      );
    }

    const tld = labels[labels.length - 1] ?? "";
    if (
      !TLD_REGEX.test(tld) ||
      !labels.every((label) => LABEL_REGEX.test(label))
    ) {
      return Result.fail(
        new DomainError("Format FQDN custom domain tidak valid", {
          code: "ERR_INVALID_CUSTOM_DOMAIN",
        }),
      );
    }

    return Result.ok(new CustomDomain({ value: normalized }));
  }
}
