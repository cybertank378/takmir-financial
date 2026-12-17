import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createAuthController } from "../_factory";

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createAuthController().forgotPassword(req),
  );
}
