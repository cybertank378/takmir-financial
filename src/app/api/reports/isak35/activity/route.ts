import type { NextRequest } from "next/server";
import { createReportController } from "@/app/api/reports/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function GET(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const controller = createReportController();
    return controller.getIsak35ActivityReport(req);
  });
}
