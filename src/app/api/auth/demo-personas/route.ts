import { createAuthController } from "@/app/api/auth/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createAuthController().demoPersonas(),
  );
}
