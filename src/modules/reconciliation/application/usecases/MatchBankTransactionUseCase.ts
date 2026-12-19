import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { MatchBankTransactionRequestDTO } from "@/modules/reconciliation/domain/dto/ReconciliationRequestDTO";
import type { BankTransactionResponseDTO } from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import type { IReconciliationRepository } from "@/modules/reconciliation/domain/interfaces/IReconciliationRepository";
import { BankTransactionMapper } from "@/modules/reconciliation/domain/mappers/BankTransactionMapper";
import { ReconciliationAuthorizationPolicy } from "@/modules/reconciliation/domain/policies/ReconciliationAuthorizationPolicy";

export interface MatchBankTransactionInput {
  readonly context: AuthorizationContext | null;
  readonly transactionId: string;
  readonly dto: MatchBankTransactionRequestDTO;
  readonly idempotencyKey?: string;
}

export class MatchBankTransactionUseCase {
  constructor(private readonly repository: IReconciliationRepository) {}

  public async execute(
    input: MatchBankTransactionInput,
  ): Promise<Result<BankTransactionResponseDTO, AppError>> {
    const auth = ReconciliationAuthorizationPolicy.canMatch(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const res = await this.repository.matchTransaction(
      input.transactionId,
      input.dto,
      input.idempotencyKey,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(BankTransactionMapper.toResponseDTO(res.getValue()));
  }
}
