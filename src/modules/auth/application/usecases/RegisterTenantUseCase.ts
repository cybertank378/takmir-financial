import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { RegisterTenantRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

const RESERVED_SLUGS = new Set([
  "takmirdigital",
  "api",
  "www",
  "admin",
  "public",
  "dashboard",
]);

export class RegisterTenantUseCase extends BaseUseCase<
  RegisterTenantRequestDTO,
  AuthSession
> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(
    input: RegisterTenantRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const normalizedSlug = input.tenantSlug.trim().toLowerCase();

    if (RESERVED_SLUGS.has(normalizedSlug)) {
      return this.fail(
        new DomainError(
          `Subdomain '${normalizedSlug}' tidak dapat digunakan karena merupakan slug sistem.`,
          { code: "ERR_RESERVED_TENANT_SLUG" },
        ),
      );
    }

    return this.authRepository.registerTenant({
      ...input,
      mosqueName: input.mosqueName.trim(),
      tenantSlug: normalizedSlug,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() || undefined,
    });
  }
}
