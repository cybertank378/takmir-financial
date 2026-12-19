import { createMosqueController } from "@/app/api/mosques/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function PUT(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createMosqueController().setCustomDomain(req),
  );
}

export async function DELETE(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createMosqueController().removeCustomDomain(req),
  );
}
