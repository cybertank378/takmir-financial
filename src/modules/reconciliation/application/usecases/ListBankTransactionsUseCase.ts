import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { ListBankTransactionsQueryDTO } from "@/modules/reconciliation/domain/dto/ReconciliationRequestDTO";
import type { BankTransactionResponseDTO } from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import type { IReconciliationRepository } from "@/modules/reconciliation/domain/interfaces/IReconciliationRepository";
import { BankTransactionMapper } from "@/modules/reconciliation/domain/mappers/BankTransactionMapper";
import { ReconciliationAuthorizationPolicy } from "@/modules/reconciliation/domain/policies/ReconciliationAuthorizationPolicy";

export interface ListBankTransactionsInput {
  readonly context: AuthorizationContext | null;
  readonly query: ListBankTransactionsQueryDTO;
}

export class ListBankTransactionsUseCase {
  constructor(private readonly repository: IReconciliationRepository) {}

  public async execute(
    input: ListBankTransactionsInput,
  ): Promise<Result<PaginatedResultDTO<BankTransactionResponseDTO>, AppError>> {
    const auth = ReconciliationAuthorizationPolicy.canList(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const res = await this.repository.listTransactions(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map((item) =>
        BankTransactionMapper.toResponseDTO(item),
      ),
      pagination: paginated.pagination,
    });
  }
}
