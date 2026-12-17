import { describe, expect, it } from "vitest";
import { ApiError } from "./ApiError";
import { AppError } from "./AppError";
import { DomainError } from "./DomainError";
import { getErrorMessage, isAppError, toAppError } from "./errorUtils";
import { OptimisticLockError } from "./OptimisticLockError";
import { ValidationError } from "./ValidationError";

describe("Core Errors (Triple-A)", () => {
  it("constructs AppError with default and custom options", () => {
    // Arrange
    const rootCause = new Error("DB down");

    // Act
    const defaultErr = new AppError("Gagal", { code: "ERR_DEFAULT" });
    const customErr = new AppError("Gagal total", {
      code: "ERR_CUSTOM",
      statusCode: 503,
      details: { retry: true },
      isOperational: false,
      cause: rootCause,
    });

    // Assert
    expect(defaultErr.statusCode).toBe(500);
    expect(defaultErr.isOperational).toBe(true);
    expect(customErr.statusCode).toBe(503);
    expect(customErr.isOperational).toBe(false);
    expect(customErr.details).toEqual({ retry: true });
    expect(customErr.cause).toBe(rootCause);
  });

  it("constructs ApiError, DomainError, ValidationError, and OptimisticLockError", () => {
    // Arrange & Act
    const apiErr = new ApiError("Bad gateway");
    const customApiErr = new ApiError("Not found", {
      code: "ERR_NOT_FOUND",
      statusCode: 404,
      details: ["id"],
    });
    const domainErr = new DomainError("Saldo kurang");
    const validationErr = new ValidationError();
    const lockErr = new OptimisticLockError();

    // Assert
    expect(apiErr.statusCode).toBe(502);
    expect(apiErr.code).toBe("ERR_API_GATEWAY");
    expect(customApiErr.statusCode).toBe(404);
    expect(domainErr.statusCode).toBe(422);
    expect(validationErr.statusCode).toBe(400);
    expect(validationErr.issues).toEqual([]);
    expect(lockErr.statusCode).toBe(409);
  });

  it("evaluates isAppError, getErrorMessage, and toAppError for positive and negative inputs", () => {
    // Arrange
    const appErr = new DomainError("Aturan dilanggar");
    const nativeErr = new Error("Koneksi putus");
    const emptyErr = new Error("   ");

    // Act & Assert
    expect(isAppError(appErr)).toBe(true);
    expect(isAppError(nativeErr)).toBe(false);

    expect(getErrorMessage(nativeErr)).toBe("Koneksi putus");
    expect(getErrorMessage("Pesan string")).toBe("Pesan string");
    expect(getErrorMessage(emptyErr, "Fallback")).toBe("Fallback");
    expect(getErrorMessage(12345, "Fallback")).toBe("Fallback");

    expect(toAppError(appErr)).toBe(appErr);
    const converted = toAppError(nativeErr);
    expect(converted.statusCode).toBe(500);
    expect(converted.isOperational).toBe(false);
    expect(converted.message).toBe("Koneksi putus");
  });
});
