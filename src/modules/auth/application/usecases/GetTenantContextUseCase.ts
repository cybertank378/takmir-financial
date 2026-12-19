import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { PublicTenantIdentityDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class GetTenantContextUseCase {
  constructor(private readonly repository: IAuthRepository) {}

  public async execute(
    slug: string,
  ): Promise<Result<PublicTenantIdentityDTO | null, AppError>> {
    const cleaned = slug.trim().toLowerCase();
    if (!cleaned) {
      return Result.ok(null);
    }

    if (!this.repository.getPublicTenantIdentity) {
      return Result.fail(
        new AppError("Layanan konteks tenant belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 500,
        }),
      );
    }

    return this.repository.getPublicTenantIdentity(cleaned);
  }
}
