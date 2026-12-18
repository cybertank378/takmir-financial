import type { NextRequest } from "next/server";
import { createPublicPortalController } from "@/app/api/public/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function GET(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const controller = createPublicPortalController();
    return controller.paginateDirectory(req);
  });
}
