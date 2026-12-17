import { prisma } from "@/libs/prisma";
import { getRequestContext } from "@/libs/requestContext";
import { serverLog } from "@/libs/serverLog";

export interface AuditLogInput {
  action: string;
  resource: string;
  tenantId?: string;
  actorId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  persist?: boolean;
}

export async function logSecurityAudit(input: AuditLogInput): Promise<void> {
  const ctx = getRequestContext();
  const tenantId = input.tenantId ?? ctx?.tenantId;
  const actorId = input.actorId ?? ctx?.userId;
  const ipAddress = input.ipAddress ?? ctx?.ipAddress;

  serverLog.info(`AUDIT: ${input.action} on ${input.resource}`, {
    action: input.action,
    resource: input.resource,
    tenantId,
    actorId,
    ipAddress,
    metadata: input.metadata,
  });

  if (input.persist) {
    try {
      await prisma.bffAuditLog.create({
        data: {
          action: input.action,
          resource: input.resource,
          tenantId: tenantId ?? null,
          actorId: actorId ?? null,
          ipAddress: ipAddress ?? null,
          metadata: input.metadata
            ? (input.metadata as Record<string, never>)
            : undefined,
        },
      });
    } catch (error) {
      serverLog.warn("Failed to persist BFF audit log", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
