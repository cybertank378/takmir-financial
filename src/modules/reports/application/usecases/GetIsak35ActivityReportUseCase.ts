import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type {
  Isak35ActivityReportDTO,
  ReportPeriodQueryDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import type { IReportRepository } from "@/modules/reports/domain/interfaces/IReportRepository";
import { ReportAuthorizationPolicy } from "@/modules/reports/domain/policies/ReportAuthorizationPolicy";

export interface GetIsak35ActivityReportInput {
  context: AuthorizationContext | null | undefined;
  query: ReportPeriodQueryDTO;
}

export class GetIsak35ActivityReportUseCase extends BaseUseCase<
  GetIsak35ActivityReportInput,
  Isak35ActivityReportDTO
> {
  constructor(private readonly reportRepository: IReportRepository) {
    super();
  }

  public async execute(
    input: GetIsak35ActivityReportInput,
  ): Promise<Result<Isak35ActivityReportDTO, AppError>> {
    const auth = await ReportAuthorizationPolicy.canRead(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    return this.reportRepository.getIsak35ActivityReport(input.query);
  }
}
