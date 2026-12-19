import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createPublicPortalController } from "../_factory";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createPublicPortalController().getPrayerTimes(req),
  );
}
