import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { ValidationError } from "@/core/errors/ValidationError";
import type { PublicDashboardDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import type { IPublicPortalRepository } from "@/modules/public-portal/domain/interfaces/IPublicPortalRepository";

export interface GetPublicDashboardInput {
  slug: string;
}

export class GetPublicDashboardUseCase extends BaseUseCase<
  GetPublicDashboardInput,
  PublicDashboardDTO
> {
  constructor(private readonly repository: IPublicPortalRepository) {
    super();
  }

  public async execute(
    input: GetPublicDashboardInput,
  ): Promise<Result<PublicDashboardDTO, AppError>> {
    const slug = input.slug.trim().toLowerCase();
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      return Result.fail(
        new ValidationError("Slug masjid tidak valid", [
          {
            field: "slug",
            message: "Slug masjid wajib berupa huruf kecil/angka",
          },
        ]),
      );
    }

    return this.repository.getPublicDashboard(slug);
  }
}
