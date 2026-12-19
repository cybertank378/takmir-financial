import type { NextRequest } from "next/server";
import { createFileController } from "@/app/api/files/_factory";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export async function GET(
  req: NextRequest,
  context: { readonly params: Promise<{ readonly documentId: string }> },
) {
  return runWithRequestContext(req, async () => {
    const session = await getAuthContext();
    const guard = assertTenantAutonomousAccess(session, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }

    const params = await context.params;
    const paramResult = RouteParamHelper.getRequiredParam(params, "documentId");
    if (paramResult.isFailure) {
      return HttpResultHandler.fromResult(paramResult);
    }

    const controller = createFileController();
    return controller.stream(req, paramResult.getValue());
  });
}
