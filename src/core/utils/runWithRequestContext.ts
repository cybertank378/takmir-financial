import { env } from "@/core/env";
import {
  REQUEST_ID_HEADER,
  TENANT_DOMAIN_HEADER,
  TENANT_ID_HEADER,
  TENANT_SLUG_HEADER,
  USER_ID_HEADER,
  USER_ROLE_HEADER,
} from "@/libs/constants/app";
import { getIpAddress } from "@/libs/network/getIpAddress";
import { type RequestContextData, runWithContext } from "@/libs/requestContext";
import { serverLog } from "@/libs/serverLog";
import { HttpResultHandler } from "./HttpResultHandler";

export async function runWithRequestContext(
  req: Request,
  handler: (context: RequestContextData) => Promise<Response>,
): Promise<Response> {
  const requestId =
    req.headers.get(REQUEST_ID_HEADER)?.trim() || `req_${crypto.randomUUID()}`;
  const tenantDomain =
    req.headers.get(TENANT_DOMAIN_HEADER)?.trim() || undefined;
  const tenantSlug =
    req.headers.get(TENANT_SLUG_HEADER)?.trim() ||
    (tenantDomain ? undefined : env.NEXT_PUBLIC_DEV_TENANT_SLUG);
  const tenantId = req.headers.get(TENANT_ID_HEADER)?.trim() || undefined;
  const userId = req.headers.get(USER_ID_HEADER)?.trim() || undefined;
  const role = req.headers.get(USER_ROLE_HEADER)?.trim() || undefined;
  const ipAddress = getIpAddress(req);

  const context: RequestContextData = {
    requestId,
    tenantSlug,
    tenantDomain,
    tenantId,
    userId,
    role,
    ipAddress,
  };

  return runWithContext(context, async () => {
    try {
      const response = await handler(context);
      response.headers.set(REQUEST_ID_HEADER, requestId);
      return response;
    } catch (error) {
      serverLog.error("Unhandled route handler error", {
        error: error instanceof Error ? error.message : String(error),
      });
      const errorResponse = HttpResultHandler.fromError(error, { requestId });
      errorResponse.headers.set(REQUEST_ID_HEADER, requestId);
      return errorResponse;
    }
  });
}
