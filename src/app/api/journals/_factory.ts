import { ApproveJournalUseCase } from "@/modules/journals/application/usecases/ApproveJournalUseCase";
import { CloseFiscalPeriodUseCase } from "@/modules/journals/application/usecases/CloseFiscalPeriodUseCase";
import { CreateJournalUseCase } from "@/modules/journals/application/usecases/CreateJournalUseCase";
import { GetJournalByIdUseCase } from "@/modules/journals/application/usecases/GetJournalByIdUseCase";
import { PaginateJournalsUseCase } from "@/modules/journals/application/usecases/PaginateJournalsUseCase";
import { ReverseJournalUseCase } from "@/modules/journals/application/usecases/ReverseJournalUseCase";
import { JournalController } from "@/modules/journals/infrastructure/http/JournalController";
import { JournalRepository } from "@/modules/journals/infrastructure/repo/JournalRepository";

export function createJournalController(): JournalController {
  const journalRepository = new JournalRepository();

  return new JournalController({
    paginateJournalsUseCase: new PaginateJournalsUseCase(journalRepository),
    getJournalByIdUseCase: new GetJournalByIdUseCase(journalRepository),
    createJournalUseCase: new CreateJournalUseCase(journalRepository),
    approveJournalUseCase: new ApproveJournalUseCase(journalRepository),
    reverseJournalUseCase: new ReverseJournalUseCase(journalRepository),
    closeFiscalPeriodUseCase: new CloseFiscalPeriodUseCase(journalRepository),
  });
}
