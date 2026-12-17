import { getRequestContext } from "./requestContext";

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogPayload {
  level: LogLevel;
  message: string;
  timestamp: string;
  requestId?: string;
  tenantSlug?: string;
  tenantId?: string;
  userId?: string;
  data?: Record<string, unknown>;
}

function writeLog(
  level: LogLevel,
  message: string,
  data?: Record<string, unknown>,
): void {
  const ctx = getRequestContext();
  const payload: LogPayload = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...(ctx?.requestId ? { requestId: ctx.requestId } : {}),
    ...(ctx?.tenantSlug ? { tenantSlug: ctx.tenantSlug } : {}),
    ...(ctx?.tenantId ? { tenantId: ctx.tenantId } : {}),
    ...(ctx?.userId ? { userId: ctx.userId } : {}),
    ...(data ? { data } : {}),
  };

  const serialized = JSON.stringify(payload);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}

export const serverLog = {
  debug(message: string, data?: Record<string, unknown>): void {
    if (process.env.NODE_ENV !== "production") {
      writeLog("debug", message, data);
    }
  },
  info(message: string, data?: Record<string, unknown>): void {
    writeLog("info", message, data);
  },
  warn(message: string, data?: Record<string, unknown>): void {
    writeLog("warn", message, data);
  },
  error(message: string, data?: Record<string, unknown>): void {
    writeLog("error", message, data);
  },
};
