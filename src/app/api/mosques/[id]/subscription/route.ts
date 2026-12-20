import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createMosqueController } from "../../_factory";

export async function PATCH(
  req: Request,
  context: { readonly params: Promise<{ readonly id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return runWithRequestContext(req, () =>
    createMosqueController().updateTenantSubscription(req, id),
  );
}
