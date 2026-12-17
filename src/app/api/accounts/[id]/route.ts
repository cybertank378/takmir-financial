import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createAccountController } from "../_factory";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  req: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createAccountController().getById(req, params),
  );
}

export async function DELETE(
  req: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createAccountController().deactivate(req, params),
  );
}
