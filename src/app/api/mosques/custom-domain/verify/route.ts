import { createMosqueController } from "@/app/api/mosques/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createMosqueController().verifyCustomDomain(req),
  );
}
