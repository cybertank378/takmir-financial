import { createMosqueController } from "@/app/api/mosques/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  return runWithRequestContext(req, async () => {
    const params = await context.params;
    return createMosqueController().updateStatusById(req, params);
  });
}
