import { ApproveJournalUseCase } from "@/modules/journals/application/usecases/ApproveJournalUseCase";
import { CloseFiscalPeriodUseCase } from "@/modules/journals/application/usecases/CloseFiscalPeriodUseCase";
import { CreateJournalUseCase } from "@/modules/journals/application/usecases/CreateJournalUseCase";
import { GetJournalByIdUseCase } from "@/modules/journals/application/usecases/GetJournalByIdUseCase";
import { ListFiscalPeriodsUseCase } from "@/modules/journals/application/usecases/ListFiscalPeriodsUseCase";
import { PaginateJournalsUseCase } from "@/modules/journals/application/usecases/PaginateJournalsUseCase";
import { RejectJournalUseCase } from "@/modules/journals/application/usecases/RejectJournalUseCase";
import { ReverseJournalUseCase } from "@/modules/journals/application/usecases/ReverseJournalUseCase";
import { SubmitDraftJournalUseCase } from "@/modules/journals/application/usecases/SubmitDraftJournalUseCase";
import { JournalController } from "@/modules/journals/infrastructure/http/JournalController";
import { JournalRepository } from "@/modules/journals/infrastructure/repo/JournalRepository";

export function createJournalController(): JournalController {
  const journalRepository = new JournalRepository();

  return new JournalController({
    paginateJournalsUseCase: new PaginateJournalsUseCase(journalRepository),
    getJournalByIdUseCase: new GetJournalByIdUseCase(journalRepository),
    createJournalUseCase: new CreateJournalUseCase(journalRepository),
    approveJournalUseCase: new ApproveJournalUseCase(journalRepository),
    submitDraftJournalUseCase: new SubmitDraftJournalUseCase(journalRepository),
    rejectJournalUseCase: new RejectJournalUseCase(journalRepository),
    reverseJournalUseCase: new ReverseJournalUseCase(journalRepository),
    closeFiscalPeriodUseCase: new CloseFiscalPeriodUseCase(journalRepository),
    listFiscalPeriodsUseCase: new ListFiscalPeriodsUseCase(journalRepository),
  });
}
