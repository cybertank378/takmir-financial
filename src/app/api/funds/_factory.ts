import { GetFundByIdUseCase } from "@/modules/funds/application/usecases/GetFundByIdUseCase";
import { GetFundSummaryUseCase } from "@/modules/funds/application/usecases/GetFundSummaryUseCase";
import { PaginateFundsUseCase } from "@/modules/funds/application/usecases/PaginateFundsUseCase";
import { FundController } from "@/modules/funds/infrastructure/http/FundController";
import { FundRepository } from "@/modules/funds/infrastructure/repo/FundRepository";

export function createFundController(): FundController {
  const fundRepository = new FundRepository();

  return new FundController({
    paginateFundsUseCase: new PaginateFundsUseCase(fundRepository),
    getFundSummaryUseCase: new GetFundSummaryUseCase(fundRepository),
    getFundByIdUseCase: new GetFundByIdUseCase(fundRepository),
  });
}
