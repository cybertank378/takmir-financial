import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createJournalController } from "./_factory";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createJournalController().paginate(req),
  );
}

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createJournalController().create(req),
  );
}
