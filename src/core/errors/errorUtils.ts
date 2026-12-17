import { AppError } from "./AppError";

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function getErrorMessage(
  error: unknown,
  fallback = "Terjadi kesalahan pada sistem.",
): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }
  return fallback;
}

export function toAppError(
  error: unknown,
  fallbackMessage = "Terjadi kesalahan pada sistem.",
): AppError {
  if (isAppError(error)) {
    return error;
  }

  return new AppError(getErrorMessage(error, fallbackMessage), {
    code: "ERR_INTERNAL_SERVER",
    statusCode: 500,
    isOperational: false,
    cause: error,
  });
}
