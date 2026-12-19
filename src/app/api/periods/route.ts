import { createJournalController } from "@/app/api/journals/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createJournalController().listFiscalPeriods(req),
  );
}
