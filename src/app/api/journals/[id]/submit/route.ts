import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createJournalController } from "../../_factory";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  req: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createJournalController().submitDraft(req, params),
  );
}
