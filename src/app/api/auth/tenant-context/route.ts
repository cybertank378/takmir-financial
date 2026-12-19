import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createAuthController } from "../_factory";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createAuthController().getTenantContext(req),
  );
}
