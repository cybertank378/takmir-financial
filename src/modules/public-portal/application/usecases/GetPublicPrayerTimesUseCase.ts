import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { PublicPrayerScheduleResponseDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import type { IPublicPortalRepository } from "@/modules/public-portal/domain/interfaces/IPublicPortalRepository";
import { NextPrayerCalculator } from "@/modules/public-portal/domain/services/NextPrayerCalculator";

export interface GetPublicPrayerTimesInput {
  readonly slug?: string;
  readonly date?: string;
}

export class GetPublicPrayerTimesUseCase extends BaseUseCase<
  GetPublicPrayerTimesInput,
  PublicPrayerScheduleResponseDTO
> {
  constructor(private readonly repository: IPublicPortalRepository) {
    super();
  }

  public async execute(
    input: GetPublicPrayerTimesInput = {},
  ): Promise<Result<PublicPrayerScheduleResponseDTO, AppError>> {
    if (!this.repository.getPrayerTimes) {
      return Result.ok(NextPrayerCalculator.buildFallbackSchedule(input.date));
    }

    const res = await this.repository.getPrayerTimes({
      slug: input.slug,
      date: input.date,
    });
    if (res.isFailure) {
      return Result.ok(NextPrayerCalculator.buildFallbackSchedule(input.date));
    }

    return res;
  }
}
