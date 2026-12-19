import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createFundController } from "../_factory";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  req: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createFundController().getById(req, params),
  );
}

export async function PATCH(
  req: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createFundController().update(req, params),
  );
}
