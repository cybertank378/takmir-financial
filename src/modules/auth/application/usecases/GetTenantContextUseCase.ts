import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { PublicTenantIdentityDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export type TenantContextLookupInput =
  | string
  | {
      readonly slug?: string;
      readonly domain?: string;
    };

export class GetTenantContextUseCase {
  constructor(private readonly repository: IAuthRepository) {}

  public async execute(
    input: TenantContextLookupInput,
  ): Promise<Result<PublicTenantIdentityDTO | null, AppError>> {
    const slug = (typeof input === "string" ? input : (input.slug ?? ""))
      .trim()
      .toLowerCase();
    const domain = (typeof input === "string" ? "" : (input.domain ?? ""))
      .trim()
      .toLowerCase();

    if (!slug && !domain) {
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

    return this.repository.getPublicTenantIdentity({
      ...(slug ? { slug } : {}),
      ...(domain ? { domain } : {}),
    });
  }
}
