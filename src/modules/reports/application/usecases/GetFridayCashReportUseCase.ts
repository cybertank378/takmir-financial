import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type {
  FridayCashReportDTO,
  ReportPeriodQueryDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import type { IReportRepository } from "@/modules/reports/domain/interfaces/IReportRepository";
import { ReportAuthorizationPolicy } from "@/modules/reports/domain/policies/ReportAuthorizationPolicy";

export interface GetFridayCashReportInput {
  context: AuthorizationContext | null | undefined;
  query: ReportPeriodQueryDTO;
}

export class GetFridayCashReportUseCase extends BaseUseCase<
  GetFridayCashReportInput,
  FridayCashReportDTO
> {
  constructor(private readonly reportRepository: IReportRepository) {
    super();
  }

  public async execute(
    input: GetFridayCashReportInput,
  ): Promise<Result<FridayCashReportDTO, AppError>> {
    const auth = await ReportAuthorizationPolicy.canRead(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    return this.reportRepository.getFridayCashReport(input.query);
  }
}
