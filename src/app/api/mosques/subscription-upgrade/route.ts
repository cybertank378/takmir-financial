import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createMosqueController } from "../_factory";

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createMosqueController().requestSubscriptionUpgrade(req),
  );
}
