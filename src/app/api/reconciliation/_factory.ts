import { AutoMatchBankTransactionsUseCase } from "@/modules/reconciliation/application/usecases/AutoMatchBankTransactionsUseCase";
import { ListBankTransactionsUseCase } from "@/modules/reconciliation/application/usecases/ListBankTransactionsUseCase";
import { MatchBankTransactionUseCase } from "@/modules/reconciliation/application/usecases/MatchBankTransactionUseCase";
import { UploadBankStatementUseCase } from "@/modules/reconciliation/application/usecases/UploadBankStatementUseCase";
import { ReconciliationController } from "@/modules/reconciliation/infrastructure/http/ReconciliationController";
import { ReconciliationRepository } from "@/modules/reconciliation/infrastructure/repo/ReconciliationRepository";

export function makeReconciliationController(): ReconciliationController {
  const repository = new ReconciliationRepository();

  return new ReconciliationController({
    listTransactionsUseCase: new ListBankTransactionsUseCase(repository),
    uploadStatementUseCase: new UploadBankStatementUseCase(repository),
    matchTransactionUseCase: new MatchBankTransactionUseCase(repository),
    autoMatchUseCase: new AutoMatchBankTransactionsUseCase(repository),
  });
}
