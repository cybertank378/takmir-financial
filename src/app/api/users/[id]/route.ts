import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createUserController } from "../_factory";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  req: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createUserController().getById(req, params),
  );
}

export async function PATCH(
  req: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createUserController().updateRole(req, params),
  );
}

export async function DELETE(
  req: Request,
  context: RouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createUserController().deactivate(req, params),
  );
}
