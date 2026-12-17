import type { AppError } from "@/core/errors/AppError";
import { toAppError } from "@/core/errors/errorUtils";
import { ValidationError } from "@/core/errors/ValidationError";
import type { ApiResponseMeta } from "@/core/types/ApiResponse";
import { BaseApiResponseDTO } from "./BaseApiResponseDTO";
import type { Result } from "./Result";

export abstract class BaseController {
  protected async parseJsonBody<T = unknown>(req: Request): Promise<T> {
    try {
      return (await req.json()) as T;
    } catch {
      throw new ValidationError("Body JSON tidak valid", [
        { field: "body", message: "Request body harus berupa JSON yang valid" },
      ]);
    }
  }

  protected ok<T>(
    data: T,
    message = "Data berhasil diproses",
    status = 200,
    meta?: ApiResponseMeta,
  ): Response {
    return Response.json(BaseApiResponseDTO.success(data, message, meta), {
      status,
    });
  }

  protected created<T>(
    data: T,
    message = "Data berhasil dibuat",
    meta?: ApiResponseMeta,
  ): Response {
    return this.ok(data, message, 201, meta);
  }

  protected fail(error: unknown, meta?: ApiResponseMeta): Response {
    const appError: AppError = toAppError(error);
    const details = Array.isArray(appError.details)
      ? appError.details
      : undefined;

    return Response.json(
      BaseApiResponseDTO.error(appError.message, appError.code, details, meta),
      { status: appError.statusCode },
    );
  }

  protected handleResult<T>(
    result: Result<T, AppError>,
    options?: {
      message?: string;
      status?: number;
      meta?: ApiResponseMeta;
    },
  ): Response {
    if (result.isFailure) {
      return this.fail(result.getError(), options?.meta);
    }

    return this.ok(
      result.getValue(),
      options?.message,
      options?.status ?? 200,
      options?.meta,
    );
  }

  protected async executeAction(
    handler: () => Promise<Response>,
    meta?: ApiResponseMeta,
  ): Promise<Response> {
    try {
      return await handler();
    } catch (error) {
      return this.fail(error, meta);
    }
  }
}
