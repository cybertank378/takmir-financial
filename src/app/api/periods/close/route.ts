import { createJournalController } from "@/app/api/journals/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createJournalController().closeFiscalPeriod(req),
  );
}
