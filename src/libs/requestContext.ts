import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContextData {
  requestId: string;
  tenantSlug?: string;
  tenantDomain?: string;
  tenantId?: string;
  userId?: string;
  role?: string;
  ipAddress?: string;
}

export const requestContextStorage =
  new AsyncLocalStorage<RequestContextData>();

export function runWithContext<T>(
  context: RequestContextData,
  callback: () => T,
): T {
  return requestContextStorage.run(context, callback);
}

export function getRequestContext(): RequestContextData | undefined {
  return requestContextStorage.getStore();
}

export function getRequestId(): string | undefined {
  return requestContextStorage.getStore()?.requestId;
}

export function getTenantContext(): {
  tenantSlug?: string;
  tenantId?: string;
} {
  const store = requestContextStorage.getStore();
  return {
    tenantSlug: store?.tenantSlug,
    tenantId: store?.tenantId,
  };
}
