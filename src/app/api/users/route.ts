import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createUserController } from "./_factory";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () => createUserController().paginate(req));
}

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () => createUserController().invite(req));
}
