import { createAuthController } from "@/app/api/auth/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createAuthController().demoLogin(req),
  );
}
