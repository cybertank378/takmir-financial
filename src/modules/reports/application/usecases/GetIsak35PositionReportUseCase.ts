import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import { Isak35ReportCalculator } from "@/modules/reports/domain/calculators/Isak35ReportCalculator";
import type {
  Isak35PositionReportDTO,
  ReportPeriodQueryDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import type { IReportRepository } from "@/modules/reports/domain/interfaces/IReportRepository";
import { ReportAuthorizationPolicy } from "@/modules/reports/domain/policies/ReportAuthorizationPolicy";

export interface GetIsak35PositionReportInput {
  context: AuthorizationContext | null | undefined;
  query: ReportPeriodQueryDTO;
}

export class GetIsak35PositionReportUseCase extends BaseUseCase<
  GetIsak35PositionReportInput,
  Isak35PositionReportDTO
> {
  constructor(private readonly reportRepository: IReportRepository) {
    super();
  }

  public async execute(
    input: GetIsak35PositionReportInput,
  ): Promise<Result<Isak35PositionReportDTO, AppError>> {
    const auth = await ReportAuthorizationPolicy.canRead(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const res = await this.reportRepository.getIsak35PositionReport(
      input.query,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const report = res.getValue();
    const balanced =
      Isak35ReportCalculator.validateBalanceSheetEquation(report);

    return Result.ok({
      ...report,
      isBalanced: balanced.isSuccess,
    });
  }
}
