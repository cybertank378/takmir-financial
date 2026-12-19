import type { NextRequest } from "next/server";
import { createFileController } from "@/app/api/files/_factory";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export async function POST(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const session = await getAuthContext();
    const guard = assertTenantAutonomousAccess(session, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }

    const controller = createFileController();
    return controller.upload(req);
  });
}
