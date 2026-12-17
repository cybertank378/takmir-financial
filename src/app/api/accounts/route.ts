import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createAccountController } from "./_factory";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createAccountController().paginate(req),
  );
}

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createAccountController().create(req),
  );
}
