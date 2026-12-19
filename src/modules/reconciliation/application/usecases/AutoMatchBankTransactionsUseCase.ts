import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { AutoMatchResultDTO } from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import type { IReconciliationRepository } from "@/modules/reconciliation/domain/interfaces/IReconciliationRepository";
import { ReconciliationAuthorizationPolicy } from "@/modules/reconciliation/domain/policies/ReconciliationAuthorizationPolicy";

export interface AutoMatchBankTransactionsInput {
  readonly context: AuthorizationContext | null;
  readonly idempotencyKey?: string;
}

export class AutoMatchBankTransactionsUseCase {
  constructor(private readonly repository: IReconciliationRepository) {}

  public async execute(
    input: AutoMatchBankTransactionsInput,
  ): Promise<Result<AutoMatchResultDTO, AppError>> {
    const auth = ReconciliationAuthorizationPolicy.canAutoMatch(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    return this.repository.autoMatch(input.idempotencyKey);
  }
}
