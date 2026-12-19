import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createFundController } from "../_factory";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () => createFundController().getSummary());
}
