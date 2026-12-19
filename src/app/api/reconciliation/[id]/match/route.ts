import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { makeReconciliationController } from "../../_factory";

interface MatchRouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  req: Request,
  context: MatchRouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    makeReconciliationController().matchTransaction(req, params),
  );
}
